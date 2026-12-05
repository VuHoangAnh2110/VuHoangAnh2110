import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const profile = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'config', 'profile.json'), 'utf8')
);

const HEADERS = {
  'User-Agent': `${profile.username}-profile-sync`,
  Accept: 'application/vnd.github+json',
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

async function fetchJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

function truncate(str, maxLen = 64) {
  const s = String(str || '').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function summarizeEvent(ev) {
  const repo = ev.repo?.name || '';
  const url = `https://github.com/${repo}`;
  const date = (ev.created_at || '').slice(0, 10);
  const p = ev.payload || {};

  switch (ev.type) {
    case 'PushEvent': {
      const count = p.size || p.commits?.length || 1;
      const msg = p.commits?.[0]?.message?.split('\n')[0] || '';
      const detail = msg
        ? `${count} commit${count > 1 ? 's' : ''} — ${truncate(msg, 56)}`
        : `Pushed ${count} commit${count > 1 ? 's' : ''}`;
      return { type: ev.type, repo, url, detail, date };
    }
    case 'PullRequestEvent': {
      const action = p.action || 'updated';
      const title = p.pull_request?.title || `#${p.number || ''}`;
      return {
        type: ev.type,
        repo,
        url: p.pull_request?.html_url || url,
        detail: `${action}: ${truncate(title, 56)}`,
        date,
      };
    }
    case 'CreateEvent': {
      const refType = p.ref_type || 'repository';
      const ref = p.ref ? ` \`${p.ref}\`` : '';
      return {
        type: ev.type,
        repo,
        url,
        detail: `Created ${refType}${ref}`,
        date,
      };
    }
    case 'ReleaseEvent': {
      const tag = p.release?.tag_name || '';
      return {
        type: ev.type,
        repo,
        url: p.release?.html_url || url,
        detail: `Released ${tag}`,
        date,
      };
    }
    case 'IssuesEvent': {
      const action = p.action || 'updated';
      const title = p.issue?.title || '';
      return {
        type: ev.type,
        repo,
        url: p.issue?.html_url || url,
        detail: `${action}: ${truncate(title, 56)}`,
        date,
      };
    }
    case 'ForkEvent': {
      return {
        type: ev.type,
        repo,
        url: p.forkee?.html_url || url,
        detail: 'Forked repository',
        date,
      };
    }
    case 'WatchEvent': {
      return {
        type: ev.type,
        repo,
        url,
        detail: 'Starred repository',
        date,
      };
    }
    default:
      return null;
  }
}

async function main() {
  const username = profile.username;

  const [userEvents, userRepos] = await Promise.all([
    fetchJson(`https://api.github.com/users/${username}/events/public?per_page=30`).catch(() => []),
    fetchJson(`https://api.github.com/users/${username}/repos?sort=pushed&per_page=10`).catch(() => []),
  ]);

  const codingTypes = new Set([
    'PushEvent',
    'PullRequestEvent',
    'CreateEvent',
    'ReleaseEvent',
    'IssuesEvent',
    'ForkEvent',
  ]);

  const combinedEvents = [...userEvents]
    .filter((e) => e && e.repo?.name)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

  const seenRepos = new Set();
  const items = [];

  // 1. Prioritize direct coding events (pushes, PRs, creates, releases)
  for (const ev of combinedEvents) {
    if (!codingTypes.has(ev.type)) continue;
    if (seenRepos.has(ev.repo.name)) continue;
    const summary = summarizeEvent(ev);
    if (summary) {
      items.push(summary);
      seenRepos.add(ev.repo.name);
    }
    if (items.length >= 5) break;
  }

  // 2. Supplement with latest pushed repositories from the user account
  if (items.length < 5) {
    const repos = [...userRepos]
      .filter((r) => r && r.full_name)
      .sort((a, b) => (b.pushed_at || '').localeCompare(a.pushed_at || ''));

    for (const r of repos) {
      if (seenRepos.has(r.full_name)) continue;
      const lang = r.language ? `[${r.language}] ` : '';
      const desc = truncate(r.description || 'Repository activity', 64);
      items.push({
        type: 'RepoUpdate',
        repo: r.full_name,
        url: r.html_url,
        detail: `${lang}${desc}`,
        date: (r.pushed_at || '').slice(0, 10),
      });
      seenRepos.add(r.full_name);
      if (items.length >= 4) break;
    }
  }

  // 3. Include latest starred project if slot remains
  if (items.length < 5) {
    for (const ev of combinedEvents) {
      if (ev.type !== 'WatchEvent') continue;
      if (seenRepos.has(ev.repo.name)) continue;
      const summary = summarizeEvent(ev);
      if (summary) {
        items.push(summary);
        seenRepos.add(ev.repo.name);
      }
      if (items.length >= 5) break;
    }
  }

  // Sort final items by date descending
  items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const outDir = path.join(ROOT, 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'activity.json');

  const payload = {
    updatedAt: new Date().toISOString().slice(0, 10),
    sources: [username],
    items,
  };

  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Synced ${items.length} activity items to data/activity.json`);
}

main().catch((err) => {
  console.error('Failed to fetch activity:', err.message);
  process.exit(1);
});
