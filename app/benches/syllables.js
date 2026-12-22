// The Great Cipher: numbers stand for syllables, and some are traps. Rebuild the table from a repeated phrase.
import { h, seeded, randInt, pick, shuffle } from '../util.js';
import { haptic, icon } from '../kit.js';
import { sfx } from '../sound.js';

const STRIKE = '✕'; // the trap: "ignore the group before this one"
const SLOTS = {
  who: ['the king', 'the mar-shal', 'the gov-er-nor', 'Cat-i-nat', 'the duke of Sa-voy', 'the min-is-ter'],
  place: ['Pig-ne-rol', 'the riv-er', 'the for-tress', 'the moun-tain pass', 'Cu-ne-o', 'Ca-sa-le', 'the bridge at Tu-rin'],
  when: ['be-fore win-ter', 'to-mor-row', 'at dawn', 'with-in ten days', 'in se-cret', 'af-ter the har-vest'],
  act: ['ar-rest the gen-er-al', 'send pow-der and shot', 'burn the let-ter', 'keep the gates shut', 'pay the gar-ri-son', 'hold the for-tress', 'guard the pris-on-er'],
};
const ENEMY = ['the en-e-my is near {place}', 'the en-e-my will at-tack {place} {when}', 'do not let the en-e-my reach {place}', '{who} says the en-e-my is weak', 'spies tell us the en-e-my has left {place}', 'the en-e-my waits at {place}'];
const OTHER = ['{who} com-mands you to {act} {when}', '{act} {when}', '{who} will re-ward you if you {act}', 'you must {act} {when}', 'tell {who} to {act}'];
const DECOYS = 'ment tion per res con pro der ing ly dis ad mer lar tes por gal van sor pre im tal ber den'.split(' ').map((s) => s.toUpperCase());
const GRADE = [
  { forms: 'EOE', hide: 0.3, traps: 0, twins: 0 },
  { forms: 'EOEO', hide: 0.42, traps: 1, twins: 2 },
  { forms: 'EOEOE', hide: 0.55, traps: 2, twins: 4 },
];
const CRIB = ['THE', 'EN', 'E', 'MY'];

const plainOf = (marked) => marked.replace(/-/g, '');

function build(rng, marked, source, grade) {
  const g = GRADE[grade];
  const words = marked.replace(/[.,;]/g, '').split(/\s+/).map((w) => w.toUpperCase().split('-'));
  const flat = words.flatMap((w, wi) => w.map((s) => ({ s, w: wi })));
  const nums = shuffle(rng, Array.from({ length: 586 }, (_, i) => i + 2));
  const table = {};
  for (const { s } of flat) table[s] ||= [nums.pop()];
  const inCrib = new Set();
  flat.forEach((_, i) => { if (CRIB.every((c, k) => flat[i + k]?.s === c)) CRIB.forEach((_, k) => inCrib.add(i + k)); });
  // The commonest syllables get a second number, as the Rossignols gave theirs.
  const often = Object.keys(table).map((s) => [s, flat.filter((x, i) => x.s === s && !inCrib.has(i)).length]).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]);
  for (const [s] of often.slice(0, g.twins)) table[s].push(nums.pop());
  const turn = {};
  const tokens = flat.map(({ s, w }, i) => ({ n: inCrib.has(i) ? table[s][0] : table[s][(turn[s] = (turn[s] ?? -1) + 1) % table[s].length], w }));
  const answer = {};
  for (const s in table) for (const n of table[s]) answer[n] = s;
  if (g.traps) {
    const strays = tokens.map((t) => t.n);
    const trap = nums.pop();
    answer[trap] = STRIKE;
    // Each trap cancels a stray syllable, slipped in between two words.
    const spots = shuffle(rng, tokens.map((t, i) => i).filter((i) => i > 3 && tokens[i - 1].w !== tokens[i].w && !inCrib.has(i) && !inCrib.has(i - 1))).slice(0, g.traps).sort((a, b) => b - a);
    for (const i of spots) tokens.splice(i, 0, { n: pick(rng, strays), w: -1 }, { n: trap, w: -1 });
  }
  const crib = [...new Set(CRIB.map((s) => table[s][0]))];
  const used = [...new Set(tokens.map((t) => t.n))];
  const others = shuffle(rng, used.filter((n) => !crib.includes(n) && answer[n] !== STRIKE));
  const hidden = [...crib, ...others.slice(0, Math.round(others.length * g.hide)), ...used.filter((n) => answer[n] === STRIKE)];
  const right = [...new Set(hidden.map((n) => answer[n]))];
  const tray = [...right.filter((s) => s !== STRIKE), ...shuffle(rng, DECOYS.filter((d) => !table[d])).slice(0, 4 + grade)].sort();
  return { source, tokens, words, answer, hidden, tray, traps: g.traps, grade, cipherDisplay: tokens.map((t) => t.n).join(' ') };
}

const fill = (rng, f) => f.replace(/\{(\w+)\}/g, (_, k) => pick(rng, SLOTS[k]));
export function make(rng, grade) {
  const forms = { E: shuffle(rng, ENEMY), O: shuffle(rng, OTHER) };
  const text = [...GRADE[grade].forms].map((k) => { const s = fill(rng, forms[k].pop()); return `${s[0].toUpperCase()}${s.slice(1)}.`; }).join(' ');
  return build(rng, text, { id: `louis-${randInt(rng, 1e9)}`, text: plainOf(text), work: 'An invented dispatch from the wars of Louis XIV', invented: true }, grade);
}
export function makeCase() {
  const text = 'Gen-er-al Bu-londe fled from the en-e-my at Cu-ne-o and left his wound-ed be-hind. He lost the siege for fear of the en-e-my. The king com-mands you to ar-rest him at once and take him to Pig-ne-rol. Lock him in a cell at night. By day he may walk on the walls.';
  return build(seeded(1691), text, { id: 'bulonde', text: plainOf(text), work: 'The order to arrest General de Bulonde, 1691, shortened and reworded in English' }, 0);
}

export const coachSteps = [
  { text: 'Each number is a syllable. One run of four numbers comes up twice: it is underlined. Bazeries guessed that a general writes about one thing again and again.', until: 'one' },
  { text: 'He guessed “the enemy”. Put THE, EN, E and MY under the four numbers, in order. A number means the same syllable wherever it appears.', until: 'crib' },
  { text: 'Now read around the gaps. When every syllable of a longer word is right, the word clicks together.' },
];

export const keyLine = (pz) => `${new Set(pz.tokens.map((t) => t.n)).size} numbers, ${pz.hidden.length} of them recovered by you`;

/** Positions inside a run of four or more numbers that appears more than once. */
export function repeats(tokens) {
  const on = new Set();
  const seen = {};
  for (let i = 0; i + 4 <= tokens.length; i++) (seen[tokens.slice(i, i + 4).map((t) => t.n).join()] ||= []).push(i);
  for (const at of Object.values(seen)) if (at.length > 1) for (const i of at) for (let k = 0; k < 4; k++) on.add(i + k);
  return on;
}

export function mount(root, pz, api, saved) {
  const guess = { ...(saved?.guess || {}) };
  const hidden = new Set(pz.hidden);
  const rep = repeats(pz.tokens);
  const first = pz.tokens.findIndex((t, i) => rep.has(i) && !guess[t.n]);
  let sel = saved?.sel ?? pz.tokens[first >= 0 ? first : 0].n;
  if (!hidden.has(sel)) sel = pz.hidden[0];
  let done = false;
  let joined = new Set();

  const msg = h('div.msg-scroll.tall.syl');
  const status = h('div.status-line', { 'aria-live': 'polite' });
  const prompt = h('div.prompt');
  const tray = h('div.syl-tray', { role: 'group', 'aria-label': 'Syllables' });
  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The dispatch'), status), msg),
    h('section.kb-wrap', prompt, tray));

  const say = (n) => (hidden.has(n) ? guess[n] : pz.answer[n]);
  const okay = (t) => say(t.n) === pz.answer[t.n];

  function put(s) {
    if (done) return;
    if (s == null) delete guess[sel]; else guess[sel] = s;
    haptic(); sfx('key'); api.event('one');
    if (CRIB.every((c) => pz.hidden.some((n) => pz.answer[n] === c && guess[n] === c))) api.event('crib');
    const before = joined.size;
    joined = whole();
    if (joined.size > before) { sfx('right'); haptic(18); }
    // Move on to the next number still without a syllable.
    if (s != null) {
      const at = pz.tokens.findIndex((t) => t.n === sel);
      const next = [...pz.tokens.slice(at + 1), ...pz.tokens].find((t) => hidden.has(t.n) && !guess[t.n]);
      if (next) sel = next.n;
    }
    api.save({ guess, sel }); render(); check();
  }
  /** Words of two syllables or more that are completely right, with some of your own work in them. */
  function whole() {
    const out = new Set();
    pz.words.forEach((w, wi) => {
      const mine = pz.tokens.filter((t) => t.w === wi);
      if (w.length > 1 && mine.some((t) => hidden.has(t.n)) && mine.every(okay)) out.add(wi);
    });
    return out;
  }
  function check() {
    const filled = pz.hidden.filter((n) => guess[n]).length;
    const wrong = pz.hidden.filter((n) => guess[n] && guess[n] !== pz.answer[n]).length;
    status.textContent = filled < pz.hidden.length ? `${filled} of ${pz.hidden.length} numbers` : wrong ? `${wrong} ${wrong === 1 ? 'number doesn’t' : 'numbers don’t'} fit yet` : 'It reads.';
    if (filled === pz.hidden.length && !wrong && !done) { done = true; msg.classList.add('solved-pulse'); setTimeout(() => api.solved(), 700); }
  }

  function render() {
    const top = msg.scrollTop;
    msg.replaceChildren(...pz.tokens.map((t, i) => {
      const hid = hidden.has(t.n);
      const s = say(t.n);
      const struck = pz.tokens[i + 1] && say(pz.tokens[i + 1].n) === STRIKE;
      return h(`${hid ? 'button' : 'span'}.sy`, {
        type: hid ? 'button' : null, onclick: hid ? () => { sel = t.n; haptic(4); render(); } : null, 'aria-label': `Number ${t.n}: ${s === STRIKE ? 'strike the one before' : s ? s.toLowerCase() : 'unknown'}`,
        class: [hid ? 'mine' : '', t.n === sel ? 'sel' : '', s ? '' : 'blank', rep.has(i) ? 'rep' : '', struck ? 'struck' : '', joined.has(t.w) ? 'joined' : ''].join(' '),
      }, h('b', s ? s.toLowerCase() : '?'), h('i', t.n));
    }));
    msg.scrollTop = top;
    const times = pz.tokens.filter((t) => t.n === sel).length;
    prompt.replaceChildren(h('b.mono', sel), h('span', ` ${times === 1 ? 'appears once' : `appears ${times} times`}. `), h('span.mute', 'Which syllable?'));
    const taken = new Set(Object.values(guess));
    tray.replaceChildren(
      ...pz.tray.map((s) => h('button.syl-key', { type: 'button', class: guess[sel] === s ? 'on' : taken.has(s) ? 'used' : '', onclick: () => put(s) }, s.toLowerCase())),
      ...(pz.traps ? [h('button.syl-key.trap', { type: 'button', class: guess[sel] === STRIKE ? 'on' : '', 'aria-label': 'Trap: strike out the number before', onclick: () => put(STRIKE) }, 'strike the last')] : []),
      h('button.syl-key', { type: 'button', 'aria-label': 'Clear this number', onclick: () => put(null) }, icon('eraser')));
    msg.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }
  joined = whole();
  render(); check();

  const missing = () => pz.hidden.filter((n) => guess[n] !== pz.answer[n]);
  return {
    nudge() {
      const wrong = pz.hidden.filter((n) => guess[n] && guess[n] !== pz.answer[n]);
      if (missing().some((n) => CRIB.includes(pz.answer[n]) && pz.tokens.some((t, i) => t.n === n && rep.has(i)))) return 'The underlined run of four numbers repeats. In a dispatch from a war, try “the enemy”: the, en, e, my.';
      if (wrong.length) return `${wrong.length === 1 ? 'One number is' : `${wrong.length} numbers are`} wrong. Read it aloud and listen for the syllable that jars.`;
      const word = pz.words.map((w, wi) => ({ wi, w, gaps: pz.tokens.filter((t) => t.w === wi && !guess[t.n] && hidden.has(t.n)).length })).filter((x) => x.gaps && x.w.length > 1).sort((a, b) => a.gaps / a.w.length - b.gaps / b.w.length)[0];
      if (word) return `Look for the word that reads “${pz.tokens.filter((t) => t.w === word.wi).map((t) => (say(t.n) || '__').toLowerCase()).join('-')}”. What could complete it?`;
      if (missing().some((n) => pz.answer[n] === STRIKE)) return 'One number never makes sense as a syllable, and there is always a stray syllable just before it. That is a trap: it strikes out the number before.';
      return 'The gaps left are short words. Read the sentence around each one and let the grammar decide.';
    },
    hint() {
      const n = missing()[0];
      if (n == null) return 'Every number is right.';
      sel = n; put(pz.answer[n]);
      return pz.answer[n] === STRIKE ? `${n} is a trap: ignore the number before it.` : `${n} is “${pz.answer[n].toLowerCase()}”.`;
    },
    reveal() { for (const n of pz.hidden) guess[n] = pz.answer[n]; joined = whole(); render(); },
  };
}
export const layout = 'fill';
