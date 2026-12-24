import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHeaderSvg, renderWhoamiSvg } from './svg-templates.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function encodeTypingLines(lines) {
  return lines
    .map((line) => encodeURIComponent(line).replaceAll('%20', '+'))
    .join(';');
}

function encodeShieldSegment(str) {
  return encodeURIComponent(str.replaceAll('-', '--').replaceAll('_', '__'));
}

function buildSocialBadge(social) {
  const logoParam = social.customLogo
    ? `logo=${social.customLogo}`
    : `logo=${social.logo}&logoColor=${social.logoColor}`;
  const src = `https://img.shields.io/badge/${social.label}-${social.value}-0D1117?style=for-the-badge&${logoParam}&labelColor=161B22`;
  const targetAttr = social.url.startsWith('mailto:')
    ? ''
    : ' target="_blank" rel="noopener noreferrer"';
  return `  <a href="${social.url}"${targetAttr}>
    <img src="${src}" alt="${social.alt}" />
  </a>`;
}

function buildLanguageSwitcher(languages, activeCode) {
  return languages
    .map((lang) => {
      const isActive = lang.code === activeCode;
      const prefix = isActive ? '%E2%97%8F%20' : '';
      const color = isActive ? '00F5D4' : '161B22';
      const altSuffix = isActive ? ' (Active)' : '';
      return `  <a href="${lang.url}"><img src="https://img.shields.io/badge/${prefix}${lang.badgeCode}-${lang.badgeName}-${color}?style=flat-square&labelColor=0D1117" alt="${lang.nativeName}${altSuffix}" /></a>`;
    })
    .join('\n');
}

function buildTechStackRows(profile, locale) {
  return profile.techStack
    .map((group) => {
      const domainLabel = locale.techTable.domains[group.id];
      const icons = group.items
        .map((item) => {
          const tooltip = locale.techTable.tooltips[item.id] || item.alt;
          return `<img src="${item.src}" height="${item.height}" alt="${item.alt}" title="${tooltip}" />`;
        })
        .join(' ');
      return `| **${domainLabel}** | ${icons} |`;
    })
    .join('\n');
}

function buildActivityTable(activity, locale) {
  const [hEvent, hRepo, hDetail, hDate] = locale.telemetry.activityHeaders;
  const rows = (activity.items || []).map((item) => {
    const label = locale.telemetry.eventLabels[item.type] || item.type;
    const safeDetail = String(item.detail || '').replaceAll('|', '\\|');
    return `| \`${label}\` | [${item.repo}](${item.url}) | ${safeDetail} | \`${item.date}\` |`;
  });

  if (rows.length === 0) {
    return `| \`INFO\` | [VuHoangAnh2110](https://github.com/VuHoangAnh2110) | Syncing latest GitHub events... | \`${activity.updatedAt || ''}\` |`;
  }

  return [
    `| ${hEvent} | ${hRepo} | ${hDetail} | ${hDate} |`,
    '| :--- | :--- | :--- | :---: |',
    ...rows,
  ].join('\n');
}

function buildReadme({ profile, langMeta, locale, activity }) {
  const code = langMeta.code;
  const user = profile.username;
  const repo = profile.repo;

  const typingUrl = `https://readme-typing-svg.demolab.com?font=${langMeta.typingFont}&weight=600&size=18&duration=3200&pause=1100&color=00F5D4&center=true&vCenter=true&multiline=false&repeat=true&width=780&height=44&lines=${encodeTypingLines(locale.typingLines)}`;

  const statusLabel = encodeShieldSegment(locale.status.badgeLabel);
  const statusValue = encodeShieldSegment(locale.status.badgeValue);
  const statusBadgeUrl = `https://img.shields.io/badge/${statusLabel}-${statusValue}-0D1117?style=flat-square&logo=statuspage&logoColor=4ADE80&labelColor=161B22`;

  const statsLocaleParam = langMeta.statsLocale ? `&locale=${langMeta.statsLocale}` : '';
  const streakLocaleParam = langMeta.streakLocale ? `&locale=${langMeta.streakLocale}` : '';

  const statsDark = `https://github-stats-extended.vercel.app/api?username=${user}${statsLocaleParam}&show_icons=true&theme=tokyonight&hide_border=true&include_all_commits=true&bg_color=0D1117&title_color=00F5D4&icon_color=4ADE80&text_color=C9D1D9`;
  const statsLight = `https://github-stats-extended.vercel.app/api?username=${user}${statsLocaleParam}&show_icons=true&theme=default&hide_border=true&include_all_commits=true&title_color=0F766E&icon_color=16A34A`;

  const langsDark = `https://github-stats-extended.vercel.app/api/top-langs/?username=${user}${statsLocaleParam}&layout=compact&theme=tokyonight&hide_border=true&langs_count=8&bg_color=0D1117&title_color=00F5D4&text_color=C9D1D9`;
  const langsLight = `https://github-stats-extended.vercel.app/api/top-langs/?username=${user}${statsLocaleParam}&layout=compact&theme=default&hide_border=true&langs_count=8&title_color=0F766E`;

  const streakDark = `https://streak-stats.demolab.com?user=${user}${streakLocaleParam}&theme=tokyonight&hide_border=true&background=0D1117&ring=00F5D4&fire=4ADE80&currStreakLabel=00F5D4&sideLabels=C9D1D9&currStreakNum=E6EDF3&sideNums=E6EDF3&dates=8B949E`;
  const streakLight = `https://streak-stats.demolab.com?user=${user}${streakLocaleParam}&theme=default&hide_border=true&ring=0F766E&fire=16A34A&currStreakLabel=0F766E`;

  return `<!-- AUTO-GENERATED FILE: Edit config/profile.json or i18n/${code}.json and run: node scripts/build-profile.mjs -->

<div align="center">

<!-- ======================== 1. CUSTOM CYBERPUNK HUD HEADER & INTRO ======================== -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/header-${code}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/header-${code}-light.svg" />
  <img src="./assets/header-${code}-dark.svg" width="100%" alt="${locale.header.alt}" />
</picture>

<!-- Language Switcher HUD -->
<p align="center">
${buildLanguageSwitcher(profile.languages, code)}
</p>

<a href="${profile.portfolioUrl}" target="_blank" rel="noopener noreferrer">
  <img src="${typingUrl}" alt="${locale.typingAlt}" />
</a>

<p align="center">
${profile.socials.map(buildSocialBadge).join('\n')}
</p>

<!-- Currently Building / Live Status Pill -->
<p align="center">
  <a href="${profile.currentlyBuilding.url}" target="_blank" rel="noopener noreferrer">
    <img src="${statusBadgeUrl}" alt="${locale.status.alt}" />
  </a>
</p>

</div>

---

<!-- ======================== 2. CUSTOM NEOFETCH TERMINAL CARD ======================== -->

## \`>_\` ${locale.sections.whoami}

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/whoami-${code}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/whoami-${code}-light.svg" />
    <img src="./assets/whoami-${code}-dark.svg" width="100%" alt="${locale.whoami.alt}" />
  </picture>
</div>

---

<!-- ======================== 3. TECH STACK & TOOLING MATRIX ======================== -->

## \`01 //\` ${locale.sections.techStack}

| ${locale.techTable.colDomain} | ${locale.techTable.colStack} |
| :--- | :--- |
${buildTechStackRows(profile, locale)}

<p align="right"><sub>💡 <em>${locale.techTable.hoverHint} <a href="${profile.org.url}">${profile.org.name}</a></em></sub></p>

---

<!-- ======================== 4. ACCOUNT-WIDE GITHUB ANALYTICS ======================== -->

## \`02 //\` ${locale.sections.analytics}

<div align="center">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${statsDark}" />
    <source media="(prefers-color-scheme: light)" srcset="${statsLight}" />
    <img height="172" alt="${locale.analytics.statsAlt}" src="${statsDark}" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${langsDark}" />
    <source media="(prefers-color-scheme: light)" srcset="${langsLight}" />
    <img height="172" alt="${locale.analytics.langsAlt}" src="${langsDark}" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${streakDark}" />
    <source media="(prefers-color-scheme: light)" srcset="${streakLight}" />
    <img alt="${locale.analytics.streakAlt}" src="${streakDark}" />
  </picture>
</p>

</div>

---

<!-- ======================== 5. CONTRIBUTION & LIVE TELEMETRY ======================== -->

## \`03 //\` ${locale.sections.telemetry}

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${repo}/output/github-contribution-grid-snake-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${repo}/output/github-contribution-grid-snake.svg" />
  <img alt="${locale.telemetry.snakeAlt}" src="https://raw.githubusercontent.com/${repo}/output/github-contribution-grid-snake-dark.svg" width="100%" />
</picture>

</div>

<details>
  <summary><strong>🧊 ${locale.telemetry.contrib3dSummary}</strong></summary>
  <br />
  <div align="center">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${repo}/output/profile-night-green.svg" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${repo}/output/profile-green-animate.svg" />
      <img alt="${locale.telemetry.contrib3dAlt}" src="https://raw.githubusercontent.com/${repo}/output/profile-night-green.svg" width="100%" />
    </picture>
  </div>
</details>

<details>
  <summary><strong>⚡ ${locale.telemetry.activitySummary}</strong></summary>
  <br />

${buildActivityTable(activity, locale)}

<sub>🔄 ${locale.telemetry.activitySynced} · <code>${activity.updatedAt || 'live'}</code></sub>

</details>

---

<div align="center">
  <sub><code>${locale.footer.signoff}</code></sub><br />
  <sub><em>${locale.footer.generatedNote}</em></sub>
</div>

<!-- Hidden aggregate view counter; GitHub image caching can make counts approximate. -->
<img src="https://komarev.com/ghpvc/?username=${user}" width="1" height="1" alt="" />
`;
}

function main() {
  const profile = loadJson('config/profile.json');
  const activityPath = path.join(ROOT, 'data', 'activity.json');
  const activity = fs.existsSync(activityPath)
    ? JSON.parse(fs.readFileSync(activityPath, 'utf8'))
    : { updatedAt: new Date().toISOString().slice(0, 10), items: [] };

  const hybridPortraitPath = path.join(ROOT, 'data', 'portrait-hybrid.json');
  const asciiPortraitPath = path.join(ROOT, 'data', 'portrait-ascii.json');
  const portrait = fs.existsSync(hybridPortraitPath)
    ? JSON.parse(fs.readFileSync(hybridPortraitPath, 'utf8'))
    : fs.existsSync(asciiPortraitPath)
      ? JSON.parse(fs.readFileSync(asciiPortraitPath, 'utf8'))
      : null;

  const assetsDir = path.join(ROOT, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  for (const langMeta of profile.languages) {
    const locale = loadJson(`i18n/${langMeta.code}.json`);

    // 1. Generate Custom Header & Whoami SVGs (dark + light)
    for (const theme of ['dark', 'light']) {
      const headerSvg = renderHeaderSvg({ profile, locale, theme });
      const whoamiSvg = renderWhoamiSvg({ profile, locale, theme, portrait });
      fs.writeFileSync(
        path.join(assetsDir, `header-${langMeta.code}-${theme}.svg`),
        headerSvg,
        'utf8'
      );
      fs.writeFileSync(
        path.join(assetsDir, `whoami-${langMeta.code}-${theme}.svg`),
        whoamiSvg,
        'utf8'
      );
    }

    // 2. Generate localized README file
    const md = buildReadme({ profile, langMeta, locale, activity });
    fs.writeFileSync(path.join(ROOT, langMeta.file), md, 'utf8');
  }

  console.log(
    `Built ${profile.languages.length * 4} custom SVGs in assets/ and ${profile.languages.length} localized READMEs.`
  );
}

main();
