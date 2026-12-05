// Builds the terminal card (dark + light) and the ghost avatar.
// Stats come from the GitHub GraphQL API: GITHUB_TOKEN in Actions, `gh auth token` locally.
// node scripts/card.mjs  ->  assets/card-dark.svg, assets/card-light.svg, assets/avatar.svg
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const LOGIN = 'WynautBhav';
const JOINED = new Date('2025-02-05T05:19:24Z');
const out = (f) => new URL(`../assets/${f}`, import.meta.url);

// ---------- stats ----------
async function stats() {
  const token = process.env.GITHUB_TOKEN || execSync('gh auth token').toString().trim();
  const query = `{user(login:"${LOGIN}"){followers{totalCount}
    repositories(ownerAffiliations:OWNER,privacy:PUBLIC){totalCount}
    contributionsCollection{contributionCalendar{totalContributions} totalCommitContributions}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-card' },
    body: JSON.stringify({ query }),
  });
  const u = (await res.json()).data.user;
  return {
    followers: u.followers.totalCount,
    repos: u.repositories.totalCount,
    contribs: u.contributionsCollection.contributionCalendar.totalContributions,
    commits: u.contributionsCollection.totalCommitContributions,
  };
}

function uptime(now = new Date()) {
  let m = (now.getUTCFullYear() - JOINED.getUTCFullYear()) * 12 + now.getUTCMonth() - JOINED.getUTCMonth();
  if (now.getUTCDate() < JOINED.getUTCDate()) m--;
  const y = Math.floor(m / 12); m %= 12;
  const p = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  return [y && p(y, 'year'), m && p(m, 'month')].filter(Boolean).join(', ');
}

// ---------- the ghost (original pixel art, mirrored from its left half) ----------
// K outline  G body  H shine  E eye  W eye glint  B cheek  M mouth
const HALF = [
  '.....KKK',
  '...KKGGG',
  '..KGGGGG',
  '.KGHHGGG',
  '.KGHGGGG',
  'KGGGGGGG',
  'KGGWWGGG',
  'KGGWEGGG',
  'KGGWEGGG',
  'KGBBGGGG',
  'KGGGGGGM',
  'KGGGGGGG',
  'KGGGGGGG',
  'KGGGGGGG',
  'KGGGGGGG',
  'KGGGKGGG',
];
// Two hem frames so the sheet ripples.
const HEM = [['KGGK.KGG', '.KK...KK']];
const mirror = (row) => row + [...row].reverse().join('');
const BODY = HALF.map(mirror);
// Both pupils glance the same way (a mirror would cross the eyes).
for (const r of [6, 7, 8]) BODY[r] = BODY[r].slice(0, 11) + HALF[r].slice(3, 5) + BODY[r].slice(13);
const HEMS = HEM.map((f) => f.map(mirror));

const PAL = {
  dark: {
    bg: '#0d1117', panel: '#010409', border: '#30363d', empty: '#161b22',
    ink: '#e6edf3', dim: '#7d8590', key: '#39d353', accent: '#56d364',
    K: '#0e4429', G: '#39d353', H: '#b4f5bf', E: '#0d1117', W: '#ffffff', B: '#ff7b9c', M: '#0d1117',
    blocks: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353', '#ff7b9c'],
  },
  light: {
    bg: '#ffffff', panel: '#0d1117', border: '#d0d7de', empty: '#ebedf0',
    ink: '#1f2328', dim: '#59636e', key: '#1a7f37', accent: '#1a7f37',
    K: '#0e4429', G: '#2da44e', H: '#9be9a8', E: '#0d1117', W: '#ffffff', B: '#e85d84', M: '#0d1117',
    blocks: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39', '#e85d84'],
  },
};

// Draws the ghost as contribution cells. Returns SVG markup.
function ghost(p, { x, y, pitch, cell, animate }) {
  const r = Math.max(1.5, cell / 6);
  const sq = (c, row, fill, cls = '') =>
    `<rect${cls ? ` class="${cls}"` : ''} x="${x + c * pitch}" y="${y + row * pitch}" width="${cell}" height="${cell}" rx="${r}" fill="${fill}"/>`;
  const draw = (rows, offset, cls) => rows.flatMap((line, i) =>
    [...line].map((ch, c) => (ch === '.' ? '' : sq(c, i + offset, p[ch], ch === 'E' || ch === 'W' ? 'eye' : cls)))).join('');
  const body = draw(BODY, 0, '');
  if (!animate) return `<g>${body}${draw(HEMS[0], BODY.length, '')}</g>`;
  const cx = x + 8 * pitch, cy = y + 7 * pitch;
  return `<g class="bob"><g class="blink" style="transform-origin:${cx}px ${cy}px">${body}</g>` +
    `${draw(HEMS[0], BODY.length, '')}</g>` +
    `<ellipse class="shadow" cx="${cx}" cy="${y + 19.4 * pitch}" rx="${5 * pitch}" ry="${pitch * 0.55}" fill="${p.K}" opacity=".55"/>`;
}

// ---------- the terminal card ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function card(theme, s) {
  const p = PAL[theme];
  const W = 1000, H = 440;
  const row = (k, v) => ({ k, v });
  const lines = [
    { head: 'wynautbhav@github' },
    { rule: true },
    row('OS', 'CachyOS (Arch, btw)'),
    row('Shell', 'fish'),
    row('Editor', 'Claude Code'),
    row('Host', 'Jaipur, IN'),
    row('Uptime', `${uptime()} on GitHub`),
    row('Now', 'shipping Findtern'),
    row('Code', 'TypeScript · JavaScript · Python · Dart'),
    { gap: true },
    row('Commits', `${s.commits.toLocaleString('en-US')} this year`),
    row('Contribs', `${s.contribs.toLocaleString('en-US')} in the last year`),
    row('Repos', `${s.repos} public · ${s.followers} followers`),
    { blocks: true },
  ];
  const X = 392, Y0 = 92, LH = 24, KEYW = 11; // key column width in characters
  let y = Y0, i = 0;
  const text = [];
  for (const l of lines) {
    const d = (0.35 + i * 0.11).toFixed(2);
    const t = (body) => `<g class="ln" style="animation-delay:${d}s">${body}</g>`;
    if (l.gap) { y += LH * 0.6; continue; }
    if (l.head) text.push(t(`<text x="${X}" y="${y}" class="h"><tspan fill="${p.key}">wynautbhav</tspan><tspan fill="${p.dim}">@</tspan><tspan fill="${p.key}">github</tspan></text>`));
    else if (l.rule) text.push(t(`<text x="${X}" y="${y}" fill="${p.dim}">${'─'.repeat(17)}</text>`));
    else if (l.blocks) {
      y += 6;
      text.push(t(p.blocks.map((c, j) => `<rect x="${X + j * 34}" y="${y - 14}" width="28" height="18" rx="3" fill="${c}"/>`).join('')));
    } else {
      const dots = '.'.repeat(Math.max(2, KEYW - l.k.length));
      text.push(t(`<text x="${X}" y="${y}"><tspan fill="${p.key}">${esc(l.k)}</tspan><tspan fill="${p.dim}"> ${dots} </tspan><tspan fill="${p.ink}">${esc(l.v)}</tspan></text>`));
    }
    y += LH; i++;
  }
  const cursorY = y - LH + 4;
  const cursorDelay = (0.35 + i * 0.11).toFixed(2);
  const lights = ['#ff5f57', '#febc2e', '#28c840'].map((c, j) => `<circle cx="${30 + j * 20}" cy="24" r="6" fill="${c}"/>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">wynautbhav@github</title>
<desc id="d">Terminal card: a green pixel ghost beside WynautBhav's stats: ${s.contribs} contributions in the last year, ${s.repos} public repos.</desc>
<style>
text{font:15px ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;white-space:pre}
.h{font-weight:700;font-size:17px}
.ln{animation:in .01s steps(1) backwards}
@keyframes in{from{opacity:0}}
.bob{animation:bob 3.2s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-10px)}}
.shadow{animation:sh 3.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes sh{50%{transform:scaleX(.8);opacity:.3}}
.blink .eye{animation:blink 4.6s infinite;transform-box:fill-box;transform-origin:center}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.cur{animation:cur 1s steps(1) ${cursorDelay}s infinite backwards}
@keyframes cur{0%{opacity:0}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.ln,.bob,.shadow,.blink .eye,.cur{animation:none}.cur{opacity:1}}
</style>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${p.bg}" stroke="${p.border}"/>
<path d="M.5 48h${W - 1}" stroke="${p.border}"/>
${lights}
<text x="${W / 2}" y="29" text-anchor="middle" fill="${p.dim}" style="font-size:13px">wynautbhav — fish — ~</text>
<rect x="28" y="72" width="328" height="340" rx="10" fill="${p.panel}"/>
${ghost(p, { x: 64, y: 92, pitch: 16, cell: 13, animate: true })}
${text.join('\n')}
<rect class="cur" x="${X + 6 * 34}" y="${cursorY - 16}" width="10" height="18" fill="${p.key}"/>
</svg>`;
}

// ---------- the avatar: the ghost on a contribution grid ----------
function avatar() {
  const p = PAL.dark, N = 24, pitch = 20, cell = 16, pad = 2;
  const size = N * pitch + pad * 2;
  const bg = [];
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++)
    bg.push(`<rect x="${pad + c * pitch}" y="${pad + r * pitch}" width="${cell}" height="${cell}" rx="3" fill="${p.empty}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<rect width="${size}" height="${size}" fill="${p.bg}"/>${bg.join('')}
${ghost(p, { x: pad + 4 * pitch, y: pad + 3 * pitch, pitch, cell, animate: false })}
</svg>`;
}

mkdirSync(out(''), { recursive: true });
const s = await stats();
for (const t of ['dark', 'light']) writeFileSync(out(`card-${t}.svg`), card(t, s));
writeFileSync(out('avatar.svg'), avatar());
console.log('card built', s, uptime());
