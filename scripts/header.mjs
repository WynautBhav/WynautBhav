// Generates the profile header: "VAIBHAV / SHARMA" lit out of a contribution grid.
// node scripts/header.mjs  ->  assets/header-dark.svg, assets/header-light.svg
import { writeFileSync, mkdirSync } from 'node:fs';

const FONT = {
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
};

const THEMES = {
  dark: { bg: '#0d1117', levels: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'], text: '#7d8590' },
  light: { bg: '#ffffff', levels: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'], text: '#57606a' },
};

const COLS = 60, ROWS = 17, CELL = 12, GAP = 4, PAD = 20;
const P = CELL + GAP;
const W = COLS * P - GAP + PAD * 2;
const H = ROWS * P - GAP + PAD * 2;

// Deterministic noise so both themes and every rebuild match.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const name = new Map(); // "c,r" -> level
function stamp(word, col, row) {
  for (const ch of word) {
    FONT[ch].forEach((line, r) =>
      [...line].forEach((bit, c) => { if (bit === '1') name.set(`${col + c},${row + r}`, rnd() < 0.85 ? 4 : 3); }));
    col += 6;
  }
}
stamp('VAIBHAV', 2, 1);
stamp('SHARMA', 2, 9);
const CURSOR = `${2 + 6 * 6},15`; // one cell after SHARMA, on its baseline

const noise = new Map();
for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  const k = `${c},${r}`;
  if (name.has(k) || k === CURSOR) continue;
  // Keep a one-cell moat round the letters so the name reads; the graph lives on the right.
  const nearName = [-1, 0, 1].some(dc => [-1, 0, 1].some(dr => name.has(`${c + dc},${r + dr}`)));
  const right = c >= 45;
  const p = nearName ? 0 : right ? 0.2 + ((c - 45) / 15) * 0.45 : 0.04;
  const x = rnd();
  const lv = !right ? (x < p ? 1 : 0) : x < p * 0.15 ? 4 : x < p * 0.35 ? 3 : x < p * 0.6 ? 2 : x < p ? 1 : 0;
  noise.set(k, lv);
}

function svg(t) {
  const L = t.levels;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t">`);
  out.push(`<title id="t">Vaibhav Sharma</title>`);
  out.push(`<style>
.n{animation:lit .5s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes lit{from{fill:${L[0]}}}
.c{animation:blink 1.1s steps(1) 2.6s infinite backwards}
@keyframes blink{0%{fill:${L[4]}}50%{fill:${L[0]}}}
@media (prefers-reduced-motion:reduce){.n,.c{animation:none}}
</style>`);
  out.push(`<rect width="${W}" height="${H}" rx="12" fill="${t.bg}"/>`);
  const rect = (k, fill, extra = '') => {
    const [c, r] = k.split(',').map(Number);
    return `<rect x="${PAD + c * P}" y="${PAD + r * P}" width="${CELL}" height="${CELL}" rx="2" fill="${fill}"${extra}/>`;
  };
  for (const [k, lv] of noise) out.push(rect(k, L[lv]));
  for (const [k, lv] of name) {
    const [c, r] = k.split(',').map(Number);
    // Sweep left to right like weeks filling in; second line follows the first.
    const d = (c * 32 + r * 9 + (r > 8 ? 260 : 0));
    out.push(rect(k, L[lv], ` class="n" style="animation-delay:${d}ms"`));
  }
  out.push(rect(CURSOR, L[4], ' class="c"'));
  out.push('</svg>');
  return out.join('\n');
}

mkdirSync(new URL('../assets/', import.meta.url), { recursive: true });
for (const [k, t] of Object.entries(THEMES)) {
  writeFileSync(new URL(`../assets/header-${k}.svg`, import.meta.url), svg(t));
}
console.log(`header ${W}x${H}, ${name.size} name cells`);
