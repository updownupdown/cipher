// Kasiski's bench: find the key length from repeats, then solve each column as a Caesar shift.
import { h, A, mod, lettersOnly, normalize, groups, randInt, pick } from '../util.js';
import { vigenere } from '../crypto.js';
import { plaintextFor, passageById, PASSAGES } from '../corpus.js';
import { counts, ioc, chi, EN, bestShift } from '../english.js';
import { bars, haptic, icon } from '../kit.js';
import { sfx } from '../sound.js';

const KEYWORDS = {
  3: ['SUN', 'OAK', 'ARC', 'INK', 'FOX', 'RAY', 'ODE', 'KEY'],
  4: ['LAMP', 'WOLF', 'ROSE', 'IRON', 'GOLD', 'MASK', 'TIDE', 'DUSK', 'FERN'],
  5: ['LEMON', 'RAVEN', 'CROWN', 'SWORD', 'TOWER', 'EMBER', 'MAPLE', 'STORM'],
  6: ['BLAISE', 'CASTLE', 'SILVER', 'FOREST', 'BRIDGE', 'MIRROR', 'ANCHOR', 'ORACLE'],
  7: ['KASISKI', 'BELLASO', 'LANTERN', 'COMPASS', 'HARVEST', 'VOYAGER', 'PILGRIM'],
  8: ['MONARCHY', 'NIGHTJAR', 'TREASURE', 'MIDNIGHT', 'SAPPHIRE', 'DAYBREAK'],
  9: ['ALGORITHM', 'MOUNTAINS', 'SYMPHONIC', 'LABYRINTH', 'CHRONICLE'],
};
const GRADE = [
  { keys: [3, 4], min: 150 },
  { keys: [5, 6], min: 170 },
  { keys: [7, 9], min: 220 },
];

function build(source, key, grade) {
  const text = normalize(source.text);
  const spaced = grade === 0;
  const plainDisplay = spaced ? text : groups(lettersOnly(text), 5);
  const cipherDisplay = vigenere(plainDisplay, key);
  return { source, key, plainDisplay, cipherDisplay, cipher: lettersOnly(cipherDisplay), plain: lettersOnly(plainDisplay), grade };
}

/** Two or three passages joined, so the text is long enough for repeats. */
function longText(rng, used, min) {
  const parts = [];
  let n = 0;
  let guard = 0;
  while (n < min && guard++ < 10) {
    const p = parts.length ? pick(rng, PASSAGES) : plaintextFor(rng, { used, minLetters: 60, maxLetters: 600, realShare: 1 });
    if (parts.includes(p)) continue;
    parts.push(p); n += lettersOnly(p.text).length;
  }
  if (parts.length === 1) return parts[0];
  return { id: parts[0].id, text: parts.map((p) => p.text).join(' '), by: null, work: parts.map((p) => `${p.by}, ${p.work}`).join(' · '), multi: parts, year: null };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const len = g.keys[0] + randInt(rng, g.keys[1] - g.keys[0] + 1);
  const key = pick(rng, KEYWORDS[len]);
  return build(longText(rng, used, g.min), key, grade);
}
export function makeCase() { return build(passageById['dickens-two-cities'], 'BLAISE', 0); }

/** For stories that supply their own text and key. */
export { build as custom };

export const coachSteps = [
  { text: 'Step one: the key length. The table lists fragments that appear more than once, and how far apart they sit.', until: 'length' },
  { text: 'Now each column was shifted by one letter of the key. Pick a column, then turn it until its bars line up with English: tall E, T, A, O.', until: 'shift' },
  { text: 'Watch the message above as you go. When a column is right, every few letters start to read.' },
];

/** Repeated fragments (length 3+) and the gaps between their appearances. */
export function kasiski(c) {
  const seen = {};
  for (let len = 5; len >= 3; len--) {
    for (let i = 0; i + len <= c.length; i++) {
      const f = c.slice(i, i + len);
      (seen[f] ||= []).push(i);
    }
  }
  const out = [];
  for (const [f, pos] of Object.entries(seen)) {
    if (pos.length < 2) continue;
    if (f.length < 5 && out.some((x) => x.f.includes(f) && x.pos.length >= pos.length)) continue;
    const gaps = pos.slice(1).map((p, i) => p - pos[i]);
    out.push({ f, pos, gaps });
  }
  return out.sort((a, b) => b.f.length - a.f.length || b.pos.length - a.pos.length).slice(0, 12);
}

export const keyLine = (pz) => `Keyword: ${pz.key}`;

export function mount(root, pz, api, saved) {
  let step = saved?.len ? 2 : 1;
  let len = saved?.len || 0;
  let shifts = saved?.shifts || [];
  let col = 0;
  let done = false;
  const rep = kasiski(pz.cipher);

  const preview = h('div.msg-scroll.vig-preview');
  const body = h('div.vig-body');
  const status = h('div.status-line', { 'aria-live': 'polite' });
  const tabs = h('div.seg', { role: 'tablist' },
    h('button.seg-btn', { type: 'button', role: 'tab', onclick: () => { step = 1; render(); } }, '1 · Key length'),
    h('button.seg-btn', { type: 'button', role: 'tab', onclick: () => { if (len) { step = 2; render(); } } }, '2 · Key letters'));
  root.append(h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The intercept'), status), preview), tabs, body);

  function plainNow() {
    let j = 0;
    return [...pz.cipherDisplay].map((c) => {
      if (!/[A-Z]/.test(c)) return { c, p: c, k: -1 };
      const k = len ? j % len : -1;
      j++;
      if (!len || shifts[k] == null) return { c, p: '', k };
      return { c, p: A[mod(c.charCodeAt(0) - 65 - shifts[k], 26)], k };
    });
  }

  function renderPreview() {
    const cells = plainNow();
    const wrap = h('div.pairs');
    let word = h('span.pword');
    for (const x of cells) {
      if (x.c === ' ') { wrap.append(word); word = h('span.pword'); continue; }
      const cell = h('span.pcell', { class: [x.k === col && step === 2 ? 'colhi' : '', x.p ? 'set' : 'blank', /[A-Z]/.test(x.c) ? '' : 'punct'].join(' ') }, h('span.pp', x.p || '·'), h('span.pc', x.c));
      word.append(cell);
    }
    wrap.append(word);
    preview.replaceChildren(wrap);
  }

  function renderLength() {
    const factors = {};
    for (let f = 2; f <= 12; f++) factors[f] = 0;
    for (const r of rep) for (const g of r.gaps) for (let f = 2; f <= 12; f++) if (g % f === 0) factors[f]++;
    const avgIoc = {};
    for (let L = 1; L <= 12; L++) {
      let s = 0;
      for (let k = 0; k < L; k++) s += ioc([...pz.cipher].filter((_, i) => i % L === k).join(''));
      avgIoc[L] = s / L;
    }
    const table = h('div.kas-table', { role: 'table', 'aria-label': 'Repeated fragments' },
      h('div.kas-row.head', { role: 'row' }, h('span', 'Repeat'), h('span', 'Times'), h('span', 'Gaps')),
      ...rep.slice(0, 7).map((r) => h('div.kas-row', { role: 'row' }, h('span.mono', r.f), h('span', r.pos.length), h('span.mono.small', r.gaps.join(', ')))));
    const fBars = bars(Object.entries(factors).map(([f, n]) => ({ label: f, value: n, n, tone: +f === len ? 'on' : '' })), { height: 48, onPick: (x) => choose(+x.label) });
    const iBars = bars(Object.entries(avgIoc).filter(([L]) => L > 1).map(([L, v]) => ({ label: L, value: Math.max(0, v - 0.035), n: v.toFixed(3).slice(1), tone: +L === len ? 'on' : v > 0.058 ? 'set' : '' })), { height: 40, onPick: (x) => choose(+x.label) });
    body.replaceChildren(
      h('section.panel', h('div.panel-head', h('span.eyebrow', 'Repeats'), h('span.small.mute', rep.length ? `${rep.length} found` : 'none found')), rep.length ? table : h('p.small.mute', 'No repeats long enough. Use the coincidence test below.')),
      h('section.panel', h('div.panel-head', h('span.eyebrow', 'Gaps divisible by'), h('span.small.mute', 'Tap a length')), fBars),
      h('section.panel', h('div.panel-head', h('span.eyebrow', 'Coincidence test'), h('span.small.mute', 'English ≈ .067, random ≈ .038')), iBars,
        h('p.small.mute', 'Split the text into that many columns: if each column is one Caesar shift, its letters repeat as often as English.')),
    );
  }

  function choose(L) {
    haptic(); sfx('key');
    if (L !== len) { len = L; shifts = Array(L).fill(null); col = 0; }
    step = 2;
    api.event('length');
    api.save({ len, shifts });
    render();
  }

  function renderShifts() {
    const column = [...pz.cipher].filter((_, i) => i % len === col).join('');
    const s = shifts[col] ?? 0;
    const dec = [...column].map((c) => A[mod(c.charCodeAt(0) - 65 - s, 26)]).join('');
    const cc = counts(dec);
    const n = dec.length || 1;
    const fit = chi(dec);
    const fitWord = fit < 40 ? 'Looks like English' : fit < 90 ? 'Maybe' : 'Not English';
    const keyRow = h('div.key-boxes', ...Array.from({ length: len }, (_, i) => h('button.key-box', { type: 'button', class: [i === col ? 'on' : '', shifts[i] != null ? 'set' : ''].join(' '), 'aria-label': `Column ${i + 1}: ${shifts[i] != null ? A[shifts[i]] : 'not set'}`, onclick: () => { col = i; render(); } }, h('span.kb-l', shifts[i] != null ? A[shifts[i]] : '?'), h('span.kb-n', i + 1))));
    const turn = (d) => { shifts[col] = mod((shifts[col] ?? 0) + d, 26); haptic(5); sfx('tick'); api.event('shift'); api.save({ len, shifts }); render(); check(); };
    body.replaceChildren(
      h('section.panel', h('div.panel-head', h('span.eyebrow', `Key: ${len} letters`), h('button.link-btn', { type: 'button', onclick: () => { step = 1; render(); } }, 'Change length')), keyRow),
      h('section.panel',
        h('div.panel-head', h('span.eyebrow', `Column ${col + 1} · ${column.length} letters`), h('span.small', { class: fit < 40 ? 'good' : 'mute' }, fitWord)),
        h('div.legend', h('span.lg.bar-sw', 'This column'), h('span.lg.ref-sw', 'English')),
        bars([...A].map((l) => ({ label: l, value: cc[l] / n, tone: 'plain' })), { height: 56, ref: [...A].map((l) => ({ value: EN[l] / 100 })) }),
        h('div.shift-ctrl',
          h('button.round-btn', { type: 'button', 'aria-label': 'Shift back', onclick: () => turn(-1) }, icon('left')),
          h('div.shift-mid', h('span.small.mute', 'Key letter'), h('span.big-letter', A[s]), h('span.small.mute', `A → ${A[s]}`)),
          h('button.round-btn', { type: 'button', 'aria-label': 'Shift forward', onclick: () => turn(1) }, icon('right'))),
      ),
    );
  }

  function check() {
    if (!len || shifts.some((x) => x == null)) { status.textContent = len ? `${shifts.filter((x) => x != null).length} of ${len} key letters set` : 'Find the key length'; return; }
    const plain = [...pz.cipher].map((c, i) => A[mod(c.charCodeAt(0) - 65 - shifts[i % len], 26)]).join('');
    if (plain === pz.plain && !done) { done = true; status.textContent = `Key: ${shifts.map((x) => A[x]).join('')}`; preview.classList.add('solved-pulse'); setTimeout(() => api.solved(), 600); }
    else status.textContent = `Key so far: ${shifts.map((x) => A[x]).join('')}`;
  }

  function render() {
    tabs.children[0].setAttribute('aria-selected', step === 1); tabs.children[1].setAttribute('aria-selected', step === 2);
    tabs.children[1].disabled = !len;
    renderPreview();
    if (step === 1) renderLength(); else renderShifts();
    check();
  }
  render();

  function nudge() {
    const L = pz.key.length;
    if (!len) return rep.length ? `Look at ${rep[0].f}: its appearances are ${rep[0].gaps.join(' and ')} letters apart. The key length should divide ${rep[0].gaps.length > 1 ? 'both' : 'that'}, and most of the other gaps too.` : 'There are no long repeats, so use the coincidence test. Look for the first length whose bar stands up near .067.';
    if (len % L !== 0) return `With ${len} columns the bars never settle into the shape of English. Go back and try another length.`;
    const i = shifts.findIndex((x, k) => x !== (pz.key.charCodeAt(k % L) - 65));
    if (i < 0) return 'Every column is right.';
    col = i; render();
    const column = [...pz.cipher].filter((_, j) => j % len === i).join('');
    const top = Object.entries(counts(column)).sort((a, b) => b[1] - a[1])[0][0];
    return `Column ${i + 1} isn’t right yet. Its commonest letter is ${top}. If that were E, the key letter would be ${A[mod(top.charCodeAt(0) - 69, 26)]}. If T, ${A[mod(top.charCodeAt(0) - 84, 26)]}.`;
  }

  return {
    nudge,
    hint() {
      const L = pz.key.length;
      if (!len || len % L !== 0) { choose(L); return `The key is ${L} letters long.`; }
      const i = shifts.findIndex((x, k) => x !== (pz.key.charCodeAt(k % L) - 65));
      if (i < 0) return 'Every column is right.';
      col = i; shifts[i] = pz.key.charCodeAt(i % L) - 65; api.save({ len, shifts }); render();
      return `Column ${i + 1} is ${A[shifts[i]]}.`;
    },
    reveal() { len = pz.key.length; shifts = [...pz.key].map((c) => c.charCodeAt(0) - 65); step = 2; render(); },
    /** For the auto-solver in tests. */
    _best: () => Array.from({ length: pz.key.length }, (_, k) => bestShift([...pz.cipher].filter((_, i) => i % pz.key.length === k).join(''))),
  };
}
