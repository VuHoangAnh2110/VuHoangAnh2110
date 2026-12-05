function escXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

const PALETTES = {
  dark: {
    bgStart: '#0B1017',
    bgMid: '#0D1E26',
    bgEnd: '#092429',
    panelBg: '#0D1117',
    chromeBg: '#161B22',
    subPanelBg: '#111923',
    statusBarBg: '#0E2228',
    border: '#1E3A40',
    grid: 'rgba(0, 245, 212, 0.055)',
    cyan: '#00F5D4',
    emerald: '#4ADE80',
    sky: '#38BDF8',
    titleText: '#F0FDFA',
    bodyText: '#E6EDF3',
    mutedText: '#8B949E',
    dimText: '#58A6FF',
    scanColor: '#00F5D4',
    scanOpacity: '0.10',
  },
  light: {
    bgStart: '#F0FDFA',
    bgMid: '#E6F7F4',
    bgEnd: '#ECFEFF',
    panelBg: '#FFFFFF',
    chromeBg: '#F1F5F9',
    subPanelBg: '#F8FAFC',
    statusBarBg: '#CCFBF1',
    border: '#99F6E4',
    grid: 'rgba(13, 148, 136, 0.08)',
    cyan: '#0D9488',
    emerald: '#15803D',
    sky: '#0284C7',
    titleText: '#0F172A',
    bodyText: '#1E293B',
    mutedText: '#64748B',
    dimText: '#0369A1',
    scanColor: '#0D9488',
    scanOpacity: '0.07',
  },
};

export function renderHeaderSvg({ profile, locale, theme = 'dark' }) {
  const c = PALETTES[theme];
  const langTag = locale.code.toUpperCase();
  const displayName = escXml(profile.displayName);
  const subtitle = escXml(`@${profile.username}  •  ${locale.header.subtitle}`);
  const locationTag = escXml(`${locale.header.locationTag} [${profile.locationCoords}]`);
  const nodeTag = escXml(locale.header.nodeTag);

  const sansFont =
    "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Noto Sans JP', 'Microsoft YaHei', Roboto, Helvetica, Arial, sans-serif";
  const monoFont =
    "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 206" width="1100" height="206" role="img" aria-label="${escXml(locale.header.alt)}">
  <defs>
    <linearGradient id="hudBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c.bgStart}" />
      <stop offset="52%" stop-color="${c.bgMid}" />
      <stop offset="100%" stop-color="${c.bgEnd}" />
    </linearGradient>
    <linearGradient id="accentLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${c.cyan}" stop-opacity="0" />
      <stop offset="20%" stop-color="${c.cyan}" />
      <stop offset="80%" stop-color="${c.emerald}" />
      <stop offset="100%" stop-color="${c.emerald}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="scanBeam" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${c.scanColor}" stop-opacity="0" />
      <stop offset="50%" stop-color="${c.scanColor}" stop-opacity="${c.scanOpacity}" />
      <stop offset="100%" stop-color="${c.scanColor}" stop-opacity="0" />
    </linearGradient>
    <pattern id="hudGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${c.grid}" stroke-width="1" />
    </pattern>
    <clipPath id="hudClip">
      <polygon points="24,4 1076,4 1096,24 1096,182 1076,202 24,202 4,182 4,24" />
    </clipPath>
  </defs>

  <style>
    .mono { font-family: ${monoFont}; }
    .sans { font-family: ${sansFont}; }
    .pulse { animation: ledPulse 2.4s ease-in-out infinite; }
    .scan { animation: hudScan 6.5s linear infinite; }
    @keyframes ledPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    @keyframes hudScan {
      0% { transform: translateY(-40px); }
      100% { transform: translateY(220px); }
    }
  </style>

  <!-- Main beveled Cyberpunk HUD frame -->
  <g clip-path="url(#hudClip)">
    <rect x="4" y="4" width="1092" height="198" fill="url(#hudBg)" />
    <rect x="4" y="4" width="1092" height="198" fill="url(#hudGrid)" />

    <!-- Ambient cyber geometry -->
    <circle cx="140" cy="103" r="140" fill="${c.cyan}" opacity="${theme === 'dark' ? '0.05' : '0.06'}" />
    <circle cx="960" cy="103" r="140" fill="${c.emerald}" opacity="${theme === 'dark' ? '0.05' : '0.06'}" />

    <!-- Subtle animated scanline -->
    <rect class="scan" x="4" y="0" width="1092" height="36" fill="url(#scanBeam)" />
  </g>

  <!-- Outer beveled border -->
  <polygon points="24,4 1076,4 1096,24 1096,182 1076,202 24,202 4,182 4,24" fill="none" stroke="${c.border}" stroke-width="1.5" />

  <!-- Corner HUD precision brackets -->
  <path d="M 14 36 L 14 22 L 26 10 L 54 10" fill="none" stroke="${c.cyan}" stroke-width="2.2" stroke-linecap="round" />
  <path d="M 1046 10 L 1074 10 L 1086 22 L 1086 36" fill="none" stroke="${c.cyan}" stroke-width="2.2" stroke-linecap="round" />
  <path d="M 14 170 L 14 184 L 26 196 L 54 196" fill="none" stroke="${c.emerald}" stroke-width="2.2" stroke-linecap="round" />
  <path d="M 1046 196 L 1074 196 L 1086 184 L 1086 170" fill="none" stroke="${c.emerald}" stroke-width="2.2" stroke-linecap="round" />

  <!-- Top telemetry micro-bar -->
  <circle class="pulse" cx="42" cy="30" r="4.5" fill="${c.emerald}" />
  <text x="56" y="34" class="mono" font-size="11.5" font-weight="600" fill="${c.cyan}" letter-spacing="1.2">SYS // VHA-2110</text>
  <text x="1058" y="34" text-anchor="end" class="mono" font-size="11" fill="${c.mutedText}" letter-spacing="0.8">LOC // ${locationTag}</text>

  <!-- Centerpiece identity -->
  <text x="550" y="96" text-anchor="middle" class="sans" font-size="44" font-weight="800" fill="${c.titleText}" letter-spacing="1.2">${displayName}</text>
  <rect x="290" y="114" width="520" height="2" rx="1" fill="url(#accentLine)" />
  <text x="550" y="143" text-anchor="middle" class="sans" font-size="16" font-weight="600" fill="${c.emerald}" letter-spacing="0.4">${subtitle}</text>

  <!-- Bottom telemetry micro-bar -->
  <text x="42" y="182" class="mono" font-size="11" fill="${c.mutedText}" letter-spacing="0.9">NODE // ${nodeTag}</text>
  <text x="1058" y="182" text-anchor="end" class="mono" font-size="11" font-weight="600" fill="${c.cyan}" letter-spacing="1.1">LANG // ${langTag}</text>
</svg>
`;
}

export function renderWhoamiSvg({ profile, locale, theme = 'dark' }) {
  const c = PALETTES[theme];
  const monoFont =
    "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const uiFont =
    "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Noto Sans JP', 'Microsoft YaHei', Roboto, Helvetica, Arial, sans-serif";

  const rows = locale.whoami.rows;
  const cmd = escXml(
    `vuhoanganh@${profile.terminalHost}: ~/whoami.sh --neofetch --lang=${locale.code}`
  );
  const onlineLabel = escXml(locale.whoami.onlineLabel);
  const statusText = escXml(locale.status.terminalText);

  const rowMarkup = rows
    .map((row, idx) => {
      const y = 114 + idx * 25;
      return `  <text x="286" y="${y}" class="mono" font-size="12.5" font-weight="700" fill="${c.cyan}">${escXml(row.key)}</text>
  <text x="404" y="${y}" class="mono" font-size="12.5" fill="${c.mutedText}">:</text>
  <text x="420" y="${y}" class="ui" font-size="13" fill="${c.bodyText}">${escXml(row.value)}</text>`;
    })
    .join('\n');

  const swatches = [
    theme === 'dark' ? '#161B22' : '#CBD5E1',
    theme === 'dark' ? '#21262D' : '#94A3B8',
    '#00F5D4',
    '#4ADE80',
    '#38BDF8',
    '#A78BFA',
    '#F59E0B',
    theme === 'dark' ? '#E6EDF3' : '#0F172A',
  ];

  const swatchMarkup = swatches
    .map(
      (hex, i) =>
        `    <rect x="${44 + i * 24}" y="274" width="18" height="10" rx="2.5" fill="${hex}" />`
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 364" width="1100" height="364" role="img" aria-label="${escXml(locale.whoami.alt)}">
  <defs>
    <linearGradient id="termDiv" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${c.cyan}" />
      <stop offset="55%" stop-color="${c.emerald}" />
      <stop offset="100%" stop-color="${c.emerald}" stop-opacity="0.1" />
    </linearGradient>
    <linearGradient id="emblemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c.cyan}" />
      <stop offset="100%" stop-color="${c.emerald}" />
    </linearGradient>
    <clipPath id="termClip">
      <rect x="2" y="2" width="1096" height="360" rx="12" />
    </clipPath>
  </defs>

  <style>
    .mono { font-family: ${monoFont}; }
    .ui { font-family: ${uiFont}; }
    .pulse { animation: statusPulse 2.2s ease-in-out infinite; }
    .blink { animation: cursorBlink 1.1s steps(1) infinite; }
    @keyframes statusPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }
    @keyframes cursorBlink {
      0%, 50% { opacity: 1; }
      50.01%, 100% { opacity: 0; }
    }
  </style>

  <!-- Terminal window body -->
  <g clip-path="url(#termClip)">
    <rect x="2" y="2" width="1096" height="360" fill="${c.panelBg}" />
    <!-- Titlebar chrome -->
    <rect x="2" y="2" width="1096" height="36" fill="${c.chromeBg}" />
    <line x1="2" y1="38" x2="1098" y2="38" stroke="${c.border}" stroke-width="1" />
  </g>
  <rect x="2" y="2" width="1096" height="360" rx="12" fill="none" stroke="${c.border}" stroke-width="1.5" />

  <!-- Traffic light controls -->
  <circle cx="24" cy="20" r="5.5" fill="#FF5F56" />
  <circle cx="44" cy="20" r="5.5" fill="#FFBD2E" />
  <circle cx="64" cy="20" r="5.5" fill="#27C93F" />

  <!-- Centered terminal path -->
  <text x="550" y="24" text-anchor="middle" class="mono" font-size="12" fill="${c.mutedText}">${cmd}</text>

  <!-- Top-right ONLINE pill -->
  <rect x="998" y="10" width="84" height="20" rx="10" fill="${c.statusBarBg}" stroke="${c.border}" stroke-width="1" />
  <circle class="pulse" cx="1014" cy="20" r="4" fill="${c.emerald}" />
  <text x="1025" y="24" class="mono" font-size="10.5" font-weight="700" fill="${c.emerald}">${onlineLabel}</text>

  <!-- Left HUD Emblem Panel -->
  <rect x="24" y="56" width="234" height="288" rx="10" fill="${c.subPanelBg}" stroke="${c.border}" stroke-width="1" />

  <!-- Geometric VHA // 2110 Vector Crest -->
  <polygon points="141,76 205,112 205,184 141,220 77,184 77,112" fill="none" stroke="url(#emblemGrad)" stroke-width="2" />
  <polygon points="141,85 197,117 197,179 141,211 85,179 85,117" fill="none" stroke="${c.border}" stroke-width="1" stroke-dasharray="4 3" />
  <!-- Monogram VHA -->
  <text x="141" y="148" text-anchor="middle" class="mono" font-size="30" font-weight="800" fill="${c.cyan}" letter-spacing="3">VHA</text>
  <line x1="101" y1="158" x2="181" y2="158" stroke="url(#emblemGrad)" stroke-width="1.8" />
  <text x="141" y="177" text-anchor="middle" class="mono" font-size="13.5" font-weight="700" fill="${c.emerald}" letter-spacing="4">2110</text>
  <text x="141" y="196" text-anchor="middle" class="mono" font-size="9.5" fill="${c.mutedText}" letter-spacing="1.6">SYS.OPS // FSPA</text>

  <!-- Metadata + Neofetch Palette Swatches -->
  <text x="141" y="246" text-anchor="middle" class="mono" font-size="11" font-weight="600" fill="${c.bodyText}">CYBER-HUD // v3.0</text>
  <text x="141" y="263" text-anchor="middle" class="mono" font-size="10" fill="${c.mutedText}">VI · EN · JA · ZH-CN</text>
  <g>
${swatchMarkup}
  </g>
  <text x="141" y="314" text-anchor="middle" class="mono" font-size="10" fill="${c.cyan}">@VuHoangAnh2110</text>
  <text x="141" y="330" text-anchor="middle" class="mono" font-size="9.5" fill="${c.mutedText}">hoanganh-dev.vercel.app</text>

  <!-- Right Telemetry Readout -->
  <text x="286" y="75" class="mono" font-size="15.5" font-weight="700">
    <tspan fill="${c.cyan}">${escXml(profile.username)}</tspan><tspan fill="${c.mutedText}">@</tspan><tspan fill="${c.emerald}">${escXml(profile.terminalHost)}</tspan>
  </text>
  <rect x="286" y="85" width="786" height="2" rx="1" fill="url(#termDiv)" />

${rowMarkup}

  <!-- Bottom Live Status / Currently Building bar (#6) -->
  <rect x="286" y="308" width="786" height="36" rx="7" fill="${c.statusBarBg}" stroke="${c.border}" stroke-width="1" />
  <text x="302" y="330" class="mono" font-size="12" font-weight="700" fill="${c.emerald}">$ status --now ▸</text>
  <text x="430" y="330" class="ui" font-size="12.5" font-weight="600" fill="${c.bodyText}">${statusText}</text>
  <rect class="blink" x="1052" y="319" width="8" height="14" rx="1.5" fill="${c.cyan}" />
</svg>
`;
}
