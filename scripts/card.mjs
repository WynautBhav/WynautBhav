// Builds the terminal card (dark + light) and the Gengar avatar.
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

// ---------- Gengar (original pixel art, 20x20) ----------
// K outline  X body  L shine  E eye  O eye glint  W fang  B blush  M mouth
const BASE = [
  '....X..........X....',
  '...XXX........XXX...',
  '...XXXX......XXXX...',
  '..XXXXX......XXXXX..',
  '..XXXXXXXXXXXXXXXX..',
  '.XXXXXXXXXXXXXXXXXX.',
  '.XXXXXXXXXXXXXXXXXX.',
  'XXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXX',
  '.XXXXXXXXXXXXXXXXXX.',
  '.XXXXXXXXXXXXXXXXXX.',
  '..XXXXXXXXXXXXXXXX..',
  '..XXXXXXXXXXXXXXXX..',
  '...XXXXXXXXXXXXXX...',
  '...XXXXXX..XXXXXX...',
  '...XXXXX....XXXXX...',
  '....XXXX....XXXX....',
];

const G = BASE.map((r) => [...r]);
const put = (x, y, ch) => { if (G[y] && G[y][x] !== undefined) G[y][x] = ch; };
const flip = (x) => 19 - x;

// shine on the lit side
for (const [x, y] of [[4, 4], [5, 4], [4, 5], [5, 5], [6, 5]]) put(x, y, 'L');
// eyes, with the glint in the same corner on both sides
for (const x of [4, 5]) for (const y of [7, 8]) { put(x, y, 'E'); put(flip(x), y, 'E'); }
put(4, 7, 'O'); put(flip(4), 7, 'O');
// grin
for (let x = 6; x <= 13; x++) put(x, 10, 'M');
for (let x = 5; x <= 14; x++) put(x, 11, 'M');
for (let x = 6; x <= 13; x++) put(x, 12, 'M');
for (const x of [7, 10, 13]) put(x, 10, 'W');
for (const x of [8, 11]) put(x, 12, 'W');
// cheeks
for (const x of [1, 2]) { put(x, 9, 'B'); put(flip(x), 9, 'B'); }
// outline: any filled cell that touches empty space
for (let y = 0; y < G.length; y++) {
  for (let x = 0; x < G[y].length; x++) {
    if (G[y][x] === '.') continue;
    const empty = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return !G[ny] || G[ny][nx] === undefined || G[ny][nx] === '.';
    });
    if (empty) G[y][x] = 'K';
  }
}
const BODY = G.map((r) => r.join(''));

// Gengar's palette — same art on both themes, it sits on the dark panel
const SPRITE = {
  K: '#3d1a66', X: '#8b4be0', L: '#c9a5ff', E: '#ff3b5c',
  O: '#ffffff', W: '#ffffff', B: '#ff5c9e', M: '#180a24',
};

const PAL = {
  dark: {
    bg: '#0d1117', panel: '#010409', border: '#30363d', empty: '#161b22',
    ink: '#e6edf3', dim: '#7d8590', key: '#39d353', accent: '#56d364',
    blocks: ['#161b22', '#3d1a66', '#6a2fb5', '#8b4be0', '#c9a5ff', '#ff7b9c'],
  },
  light: {
    bg: '#ffffff', panel: '#0d1117', border: '#d0d7de', empty: '#ebedf0',
    ink: '#1f2328', dim: '#59636e', key: '#1a7f37', accent: '#1a7f37',
    blocks: ['#ebedf0', '#d9c2ff', '#c9a5ff', '#8b4be0', '#6a2fb5', '#e85d84'],
  },
};

// Draws Gengar as contribution cells. Returns SVG markup.
function gengar(p, { x, y, pitch, cell, animate }) {
  const r = Math.max(1.5, cell / 6);
  const sq = (c, row, fill, cls = '') =>
    `<rect${cls ? ` class="${cls}"` : ''} x="${x + c * pitch}" y="${y + row * pitch}" width="${cell}" height="${cell}" rx="${r}" fill="${fill}"/>`;
  const body = BODY.flatMap((line, row) =>
    [...line].map((ch, c) => (ch === '.' ? '' : sq(c, row, SPRITE[ch], ch === 'E' || ch === 'O' ? 'eye' : '')))).join('');
  if (!animate) return `<g>${body}</g>`;
  const cx = x + (BODY[0].length / 2) * pitch, cy = y + 8 * pitch;
  return `<g class="bob"><g class="blink" style="transform-origin:${cx}px ${cy}px">${body}</g></g>` +
    `<ellipse class="shadow" cx="${cx}" cy="${y + 19.6 * pitch}" rx="${6 * pitch}" ry="${pitch * 0.5}" fill="${SPRITE.K}" opacity=".55"/>`;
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
<desc id="d">Terminal card: a purple pixel Gengar beside WynautBhav's stats: ${s.contribs} contributions in the last year, ${s.repos} public repos.</desc>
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
${gengar(p, { x: 42, y: 90, pitch: 15, cell: 12.5, animate: true })}
${text.join('\n')}
<rect class="cur" x="${X + 6 * 34}" y="${cursorY - 16}" width="10" height="18" fill="${p.key}"/>
</svg>`;
}

// ---------- the avatar: Gengar on a contribution grid ----------
function avatar() {
  const p = PAL.dark, N = 24, pitch = 20, cell = 16, pad = 2;
  const size = N * pitch + pad * 2;
  const bg = [];
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++)
    bg.push(`<rect x="${pad + c * pitch}" y="${pad + r * pitch}" width="${cell}" height="${cell}" rx="3" fill="${p.empty}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<rect width="${size}" height="${size}" fill="${p.bg}"/>${bg.join('')}
${gengar(p, { x: pad + 2 * pitch, y: pad + 2 * pitch, pitch, cell, animate: false })}
</svg>`;
}

mkdirSync(out(''), { recursive: true });
const s = await stats();
for (const t of ['dark', 'light']) writeFileSync(out(`card-${t}.svg`), card(t, s));
writeFileSync(out('avatar.svg'), avatar());
console.log('card built', s, uptime());
