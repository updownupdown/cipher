// Playfair: rebuild a smudged 5 × 5 square until the pairs read.
import { h, lettersOnly, shuffle, pick } from '../util.js';
import { playfairSquare, playfairDigraphs, playfairPair, playfairRule, playfairEncrypt } from '../crypto.js';
import { plaintextFor } from '../corpus.js';
import { haptic } from '../kit.js';
import { sfx } from '../sound.js';

const KEYWORDS = ['WHEATSTONE', 'PALMERSTON', 'MONARCHY', 'FIELD MARSHAL', 'TRAFALGAR', 'CHARGER', 'BLACKBIRD', 'KINGSTON', 'HARLEQUIN', 'WATERLOO', 'LIGHTHOUSE', 'MARMALADE', 'GUNPOWDER', 'PORTSMOUTH', 'TELEGRAPH', 'SANDHURST', 'NIGHTINGALE', 'WINDSOR CASTLE', 'BUCKINGHAM', 'DREADNOUGHT', 'GIBRALTAR', 'FLANDERS', 'COLDSTREAM', 'PICCADILLY'];
const GRADE = [{ hide: 4, min: 30, max: 70 }, { hide: 7, min: 40, max: 80 }, { hide: 10, min: 45, max: 90 }];

function build(rng, source, keyword, hide, grade) {
  const sq = playfairSquare(keyword);
  const digraphs = playfairDigraphs(source.text);
  const cipher = playfairEncrypt(source.text, sq);
  const inMsg = new Set(lettersOnly(cipher + digraphs.join('')));
  const candidates = shuffle(rng, [...Array(25).keys()].filter((i) => inMsg.has(sq[i])));
  const rest = shuffle(rng, [...Array(25).keys()].filter((i) => !inMsg.has(sq[i])));
  const hidden = [...candidates, ...rest].slice(0, hide).sort((a, b) => a - b);
  return { source, keyword, sq, cipher, plain: digraphs.join(''), hidden, grade };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'field', used, minLetters: g.min, maxLetters: g.max, realShare: 0.3 });
  return build(rng, source, pick(rng, KEYWORDS), g.hide, grade);
}
export function makeCase(rng) {
  return build(rng, { id: 'pt109', text: 'PT boat one owe nine lost in action in Blackett Strait two miles SW Meresu Cove X crew of twelve X request any information', work: 'The PT-109 message of August 1943, as it is usually quoted', year: 1943 }, 'ROYAL NEW ZEALAND NAVY', 4, 0);
}

/** For stories that supply their own text and key. */
export { build as custom };

export const coachSteps = [
  { text: 'Tap a pair in the message to see how it decodes. Corners of a rectangle swap; a shared row moves left; a shared column moves up.', until: 'pair' },
  { text: 'Pairs that touch a smudged cell show “··”. Tap an empty cell, then a loose letter to try it there.', until: 'place' },
  { text: 'The square is the key ROYALNEWZEALANDNAVY with repeats removed, then the rest of the alphabet in order (no J). That order tells you where the missing letters belong.' },
];

export const keyLine = (pz) => `Keyword: ${pz.keyword}`;

export function mount(root, pz, api, saved) {
  const user = [...pz.sq].map((c, i) => (pz.hidden.includes(i) ? null : c));
  if (saved?.user) saved.user.forEach((c, i) => { if (pz.hidden.includes(i)) user[i] = c; });
  const pool = pz.hidden.map((i) => pz.sq[i]).sort();
  let selCell = pz.hidden.find((i) => !user[i]) ?? null;
  let selPair = 0;
  let done = false;

  const grid = h('div.pf-grid', { role: 'grid', 'aria-label': 'Playfair square' });
  const loose = h('div.pf-pool', { role: 'group', 'aria-label': 'Loose letters' });
  const pairs = h('div.pf-pairs');
  const ruleLine = h('p.pf-rule');
  const status = h('div.status-line', { 'aria-live': 'polite' });
  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The intercept, in pairs'), status), pairs),
    h('section.panel.pf-panel', h('div.pf-wrap', grid, h('div.pf-side', h('span.eyebrow', 'Loose letters'), loose, ruleLine))),
  );

  const sqStr = () => user.map((c) => c || '?').join('');

  function place(letter) {
    if (selCell == null || done) return;
    const was = user.indexOf(letter);
    if (was >= 0 && pz.hidden.includes(was)) user[was] = null;
    user[selCell] = letter;
    haptic(); sfx('wood'); api.event('place');
    api.save({ user });
    selCell = pz.hidden.find((i) => !user[i]) ?? selCell;
    render(); check();
  }

  function check() {
    const sq = sqStr();
    const out = [];
    for (let i = 0; i < pz.cipher.length; i += 2) out.push(playfairPair(sq, pz.cipher.slice(i, i + 2), -1));
    const read = out.join('');
    const filled = user.every(Boolean);
    const known = out.filter((p) => !p.includes('?')).length;
    if (filled && read === pz.plain && !done) { done = true; pairs.classList.add('solved-pulse'); setTimeout(() => api.solved(), 600); return; }
    status.textContent = filled ? 'Every cell is filled, but some pairs don’t read.' : `${known} of ${out.length} pairs readable`;
  }

  function render() {
    const sq = sqStr();
    const cp = pz.cipher.slice(selPair * 2, selPair * 2 + 2);
    const pp = playfairPair(sq, cp, -1);
    const rule = playfairRule(sq, cp);
    grid.replaceChildren(...user.map((c, i) => {
      const hidden = pz.hidden.includes(i);
      const tone = [hidden ? (c ? 'user' : 'blank') : '', i === selCell ? 'sel' : '', c && cp.includes(c) ? 'from' : '', c && !pp.includes('?') && pp.includes(c) ? 'to' : ''].join(' ').trim();
      return h(hidden ? 'button.pf-cell' : 'span.pf-cell', { class: tone, role: 'gridcell', type: hidden ? 'button' : null, 'aria-label': `Row ${Math.floor(i / 5) + 1}, column ${(i % 5) + 1}: ${c || 'empty'}`, onclick: hidden ? () => { selCell = i; render(); } : null }, c || '');
    }));
    loose.replaceChildren(...pool.map((l) => h('button.pool-l', { type: 'button', class: user.includes(l) ? 'placed' : '', onclick: () => place(l), 'aria-label': `Place ${l}` }, l)),
      h('button.pool-l.clear', { type: 'button', 'aria-label': 'Empty the selected cell', onclick: () => { if (selCell != null && pz.hidden.includes(selCell)) { user[selCell] = null; api.save({ user }); render(); check(); } } }, '×'));
    ruleLine.textContent = pp.includes('?') ? `${cp} touches a smudged cell.` : rule === 'row' ? `${cp} share a row: each takes the letter to its left → ${pp}.` : rule === 'col' ? `${cp} share a column: each takes the letter above → ${pp}.` : `${cp} make a rectangle: each takes the corner in its own row → ${pp}.`;
    const list = h('div.pairs.pf-list');
    for (let i = 0; i < pz.cipher.length; i += 2) {
      const c = pz.cipher.slice(i, i + 2);
      const p = playfairPair(sq, c, -1);
      const k = i / 2;
      list.append(h('button.pf-pair', { type: 'button', class: [k === selPair ? 'sel' : '', p.includes('?') ? 'blank' : 'set'].join(' '), onclick: () => { selPair = k; api.event('pair'); render(); }, 'aria-label': `${c} reads ${p.includes('?') ? 'unknown' : p}` }, h('span.pp', p.includes('?') ? '··' : p), h('span.pc', c)));
    }
    pairs.replaceChildren(list);
  }
  render(); check();

  function nudge() {
    const wrong = pz.hidden.filter((i) => user[i] && user[i] !== pz.sq[i]);
    if (wrong.length) return `${wrong.length === 1 ? 'One letter is' : `${wrong.length} letters are`} in the wrong cell. Check the order of the alphabet after the keyword.`;
    const tail = new Set(lettersOnly(pz.keyword).replace(/J/g, 'I')).size; // cells the keyword fills
    const cell = pz.hidden.filter((i) => !user[i]).sort((a, b) => b - a)[0];
    if (cell == null) return 'Every cell is filled.';
    selCell = cell; render();
    const where = `row ${Math.floor(cell / 5) + 1}, column ${(cell % 5) + 1}`;
    if (cell < tail) return `The cell at ${where} is part of the keyword. Read the letters around it and guess the word.`;
    let lo = cell - 1; while (lo >= tail && !user[lo]) lo--;
    let hi = cell + 1; while (hi < 25 && !user[hi]) hi++;
    return `The cell at ${where} comes after the keyword, where the alphabet runs in order. Its letter falls ${lo >= tail ? `after ${user[lo]}` : 'near the start of the alphabet'}${hi < 25 ? ` and before ${user[hi]}` : ''}.`;
  }

  return {
    nudge,
    hint() {
      const wrong = pz.hidden.find((i) => user[i] && user[i] !== pz.sq[i]);
      const target = wrong ?? pz.hidden.find((i) => !user[i]);
      if (target == null) return 'Nothing left to hint.';
      selCell = target;
      place(pz.sq[target]);
      return `${pz.sq[target]} goes in row ${Math.floor(target / 5) + 1}, column ${(target % 5) + 1}.`;
    },
    reveal() { pz.hidden.forEach((i) => { user[i] = pz.sq[i]; }); render(); },
  };
}
