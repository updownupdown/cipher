// ADFGVX: the checkerboard is captured; restore the transposition's column order.
import { h, lettersOnly, shuffle, pick } from '../util.js';
import { ADFGVX, randomCheckerboard, adfgvxFractionate, adfgvxPair, keyOrder, columnar } from '../crypto.js';
import { plaintextFor } from '../corpus.js';
import { haptic } from '../kit.js';
import { sfx } from '../sound.js';

const KEYS = {
  4: ['GOLD', 'WIND', 'MARS', 'FROG', 'HELM', 'CODE'],
  6: ['MOSAIC', 'GARDEN', 'BRIDGE', 'CANDLE', 'FOREST', 'PLANET', 'MARBLE'],
  8: ['WARHORSE', 'CHAMPION', 'LONGBOWS', 'MIDNIGHT', 'PAINTERS', 'THUNDERS'],
};
const GRADE = [{ k: 4, min: 20, max: 34 }, { k: 6, min: 26, max: 40 }, { k: 8, min: 30, max: 46 }];

function build(rng, source, keyword, plainText) {
  const k = keyword.length;
  let plain = lettersOnly(plainText);
  // Pad so the pairs fill a full rectangle.
  while ((plain.length * 2) % k) plain += 'X';
  const board = randomCheckerboard(rng);
  const frac = adfgvxFractionate(plain, board);
  const order = keyOrder(keyword);
  const cols = columnar(frac, order);
  return { source, keyword, board, plain, cols, order, k, rows: frac.length / k };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'field', used, minLetters: g.min, maxLetters: g.max, realShare: 0.15 });
  return { ...build(rng, source, pick(rng, KEYS[g.k]), source.text), grade };
}
export function makeCase(rng) {
  const text = 'Hurry ammunition supply. Even by day if not seen.';
  return { ...build(rng, { id: 'radiogram', text, by: 'German army radio message, broken by Georges Painvin', work: 'The Radiogram of Victory, in English', year: 1918 }, 'GOLD', text), grade: 0 };
}

/** For stories that supply their own text and key. */
export { build as custom };

export const coachSteps = [
  { text: 'The columns arrived in keyword order, not the order they were written. Tap one column, then another, to swap them.', until: 'swap' },
  { text: 'Read across the rows: every two letters make one plain letter through the checkerboard. Look for a pair order that gives English.', until: 'swap2' },
  { text: 'A run of good letters across one boundary means those two columns belong side by side. Build outward from there.' },
];

export const keyLine = (pz) => `Keyword: ${pz.keyword}`;

export function mount(root, pz, api, saved) {
  // view[i] = which transmitted column sits in place i. Starts as sent.
  let view = saved?.view || pz.cols.map((_, i) => i);
  let sel = null;
  let swaps = 0;
  let swapped = [];
  let done = false;

  const status = h('div.status-line', { 'aria-live': 'polite' });
  const strips = h('div.ad-strips', { role: 'group', 'aria-label': 'Columns' });
  const reading = h('div.ad-read');
  const boardEl = h('div.ad-board', { 'aria-label': 'Captured checkerboard' });
  root.append(
    h('section.panel', h('div.panel-head', h('span.eyebrow', 'Columns'), status), strips),
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'Reading across')), reading),
    h('details.panel.ad-details', h('summary', h('span.eyebrow', 'Captured checkerboard')), boardEl),
  );
  boardEl.append(h('span.ad-c.h', ''), ...[...ADFGVX].map((c) => h('span.ad-c.h', c)));
  for (let r = 0; r < 6; r++) { boardEl.append(h('span.ad-c.h', ADFGVX[r])); for (let c = 0; c < 6; c++) boardEl.append(h('span.ad-c', pz.board[r * 6 + c])); }

  const text = () => { let s = ''; for (let r = 0; r < pz.rows; r++) for (const i of view) s += pz.cols[i][r]; return s; };

  function tap(i) {
    if (done) return;
    if (sel == null) { sel = i; haptic(); sfx('tick'); render(); return; }
    if (sel !== i) { [view[sel], view[i]] = [view[i], view[sel]]; swapped = [sel, i]; swaps++; api.event(swaps > 1 ? 'swap2' : 'swap'); api.save({ view }); haptic(10); sfx('wood'); }
    sel = null;
    render(); check();
  }

  function check() {
    const t = text();
    let out = '';
    for (let i = 0; i < t.length; i += 2) out += adfgvxPair(pz.board, t.slice(i, i + 2));
    if (out === pz.plain && !done) { done = true; strips.classList.add('solved-pulse'); setTimeout(() => api.solved(), 650); return; }
    status.textContent = sel == null ? 'Tap two columns to swap them' : 'Now tap where it goes';
  }

  function render() {
    strips.style.setProperty('--k', pz.k);
    strips.replaceChildren(...view.map((ci, i) => h('button.ad-strip', { type: 'button', class: [sel === i ? 'sel' : '', swapped.includes(i) ? 'swapped' : ''].join(' '), onclick: () => tap(i), 'aria-label': `Column ${i + 1}, sent ${ci + 1}${sel === i ? ', selected' : ''}` },
      h('span.ad-head', ci + 1), ...[...pz.cols[ci]].map((c) => h('span.ad-l', c)))));
    swapped = [];
    const t = text();
    const pairs = h('div.ad-pairs');
    for (let i = 0; i < t.length; i += 2) {
      const pr = t.slice(i, i + 2);
      const p = adfgvxPair(pz.board, pr);
      pairs.append(h('span.ad-pair', h('span.pp', p), h('span.pc', pr)));
    }
    reading.replaceChildren(pairs);
  }
  render(); check();

  function nudge() {
    const right = pz.cols.map((_, pos) => pz.order.indexOf(pos)); // the column that belongs in each place
    for (let p = 0; p < pz.k; p += 2) {
      const [a, b] = [right[p], right[p + 1]];
      const at = view.indexOf(a);
      if (at % 2 === 0 && view[at + 1] === b) continue;
      return `Columns ${a + 1} and ${b + 1} belong side by side. Try them in both orders, and see which way round gives everyday letters instead of digits and rare ones.`;
    }
    return view.every((c, i) => c === right[i]) ? 'The order is right.' : 'Every pair of columns is right. Now move whole pairs around until the letters spell words.';
  }

  return {
    nudge,
    hint() {
      const i = view.findIndex((ci, pos) => ci !== pz.order.indexOf(pos));
      if (i < 0) return 'The order is right.';
      const want = pz.order.indexOf(i);
      const j = view.indexOf(want);
      [view[i], view[j]] = [view[j], view[i]]; sel = null; api.save({ view }); render(); check();
      return `Column ${want + 1} belongs in place ${i + 1}.`;
    },
    reveal() { view = pz.cols.map((_, pos) => pz.order.indexOf(pos)); render(); },
  };
}
