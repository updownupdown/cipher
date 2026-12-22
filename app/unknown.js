// The unknown cipher: an intercept with no label. Run tests on it, then name it.
import { h, A, lettersOnly, groups, plural } from './util.js';
import { CHAPTERS, byId } from './chapters.js';
import { counts, ioc, chi, bestShift, EN } from './english.js';
import { bars, haptic } from './kit.js';
import { sfx } from './sound.js';
import { EMBLEM } from './art.js';

/** Which grade each cipher is dealt at when it comes without a label. Spaces are always gone. */
export const UNKNOWN_GRADE = { scytale: 1, caesar: 2, kindi: 2, babington: 1, vigenere: 1, greatcipher: 1, playfair: 1, zimmermann: 1, adfgvx: 1, enigma: 0, venona: 0, publickey: 1 };

/** What each chapter's cipher is called when you have to name it. */
const NAMES = { scytale: 'Scytale', caesar: 'Caesar shift', kindi: 'Shuffled alphabet', babington: 'Symbols and nulls', vigenere: 'Vigenère', greatcipher: 'Great Cipher', playfair: 'Playfair', zimmermann: 'Codebook', adfgvx: 'ADFGVX', enigma: 'Enigma', venona: 'One-time pad', publickey: 'Public key' };

/** The intercept as it was heard, with nothing that gives the method away. */
export function intercept(pz) {
  if (pz.tokens && pz.answer) return { form: 'numbers', rows: [pz.tokens.map((t) => t.n)] };
  if (pz.tokens) return { form: 'glyphs', rows: [pz.tokens.flat().map((t) => t.g)] };
  if (pz.nums) return { form: 'numbers', rows: [pz.nums.flat()] };
  if (pz.c1) return { form: 'numbers', pad: 2, rows: [pz.c1, pz.c2] };
  if (pz.book) return { form: 'numbers', rows: [pz.msg.map((w) => pz.book[w])] };
  return { form: 'letters', text: lettersOnly(pz.cols ? pz.cols.join('') : pz.cipher || pz.cipherDisplay) };
}

const colIoc = (t, k) => { let s = 0; for (let i = 0; i < k; i++) s += ioc([...t].filter((_, j) => j % k === i).join('')); return s / k; };
export function features(pz) {
  const x = intercept(pz);
  if (x.form !== 'letters') return { ...x, all: x.rows.flat() };
  const t = x.text;
  const c = counts(t);
  const lens = [2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ k, v: colIoc(t, k) }));
  const slid = (k) => chi([...t].map((l) => A[(l.charCodeAt(0) - 65 - k + 26) % 26]).join('')) / t.length;
  const shift = bestShift(t);
  return {
    ...x, n: t.length, counts: c, ioc: ioc(t), used: [...A].filter((l) => c[l]), lens,
    peak: lens.reduce((a, b) => (b.v > a.v + 0.006 ? b : a)), // the shortest length that stands out
    shift, fit: slid(shift), doubles: (t.match(/../g) || []).filter((p) => p[0] === p[1]).length,
  };
}

/** Deal only textbook specimens, so the tests always point one way. */
export function isClear(id, pz) {
  const f = features(pz);
  if (f.form !== 'letters') return true;
  const flat = f.ioc < 0.05;
  switch (id) {
    case 'scytale': return f.shift === 0 && f.fit < 0.45 && f.ioc > 0.055 && f.doubles > 0;
    case 'caesar': return f.shift !== 0 && f.fit < 0.45 && f.ioc > 0.055 && f.doubles > 0;
    case 'kindi': return f.fit > 0.7 && f.ioc > 0.055 && f.doubles > 0;
    case 'vigenere': return flat && f.peak.v > 0.058 && f.peak.k === pz.key.length && f.doubles > 0;
    case 'playfair': return !f.counts.J && !f.doubles && f.ioc < 0.066 && f.fit > 0.6;
    case 'adfgvx': return f.used.length === 6;
    case 'enigma': return f.ioc < 0.045 && f.lens.every((l) => l.v < 0.054) && f.doubles > 0 && f.used.length > 21;
    default: return true;
  }
}

/** Why a wrong name doesn't fit what was heard. */
function whyNot(guess, actual, f) {
  if (f.form === 'glyphs') return 'Every one of these is a drawn symbol. Which cipher used symbols instead of letters or numbers?';
  const numbers = ['greatcipher', 'zimmermann', 'venona', 'publickey'];
  if (guess === 'babington') return 'Mary’s letters were written in symbols, and there isn’t one here.';
  if (f.form === 'letters') {
    if (numbers.includes(guess)) return `That one is sent as numbers. This intercept is all letters.`;
    if (actual === 'adfgvx') return `Only ${f.used.length} different letters appear in the whole message. That cipher would use most of the alphabet.`;
    const pct = (f.ioc * 100).toFixed(1);
    switch (guess) {
      case 'adfgvx': return `ADFGVX uses six letters and no others. This one uses ${f.used.length}.`;
      case 'scytale': return actual === 'enigma' || actual === 'vigenere' ? 'A scytale only moves letters about, so E and T would still tower over the rest. These counts are nearly flat.' : 'A scytale only moves letters about, so E, T and A would still be the commonest. Look at which bars are tall.';
      case 'caesar': return actual === 'scytale' ? 'Nothing has slid: the tall bars already sit under E, T, A and O. The right letters are in the wrong order.' : f.ioc < 0.05 ? 'A Caesar shift keeps English’s hills and valleys and slides them along. These counts are nearly flat.' : 'Slide the bars along as far as you like and they never line up with English.';
      case 'kindi': return actual === 'scytale' ? 'The tall bars are already under the right letters, so nothing was swapped. The order has changed instead.' : actual === 'caesar' ? 'Close: the letters are swapped. But the bars keep English’s order, slid along together, so it’s the simpler kind.' : actual === 'playfair' ? 'Split it into pairs: no pair ever holds the same letter twice. A swapped alphabet would do that by accident now and then.' : `One swapped alphabet keeps the counts uneven, near 6.7%. This one scores ${pct}%.`;
      case 'vigenere': return actual === 'enigma' ? 'The counts are flat, but no key length stands out. A repeating keyword would leave a peak.' : actual === 'playfair' ? 'Look at the pairs: no pair has the same letter twice, and J never appears. A keyword wouldn’t cause that.' : 'A repeating keyword flattens the counts. These still have English’s hills and valleys.';
      case 'playfair': return f.counts.J ? 'A Playfair square has no J, and there is one here.' : `Playfair never sends a pair with the same letter twice. Here it happens ${f.doubles === 1 ? 'once' : `${f.doubles} times`}.`;
      case 'enigma': return actual === 'vigenere' ? 'The counts are flat, as Enigma’s would be. But one key length stands out, and Enigma’s wheels don’t repeat like that.' : actual === 'playfair' ? 'Enigma would use J, and would repeat a letter inside a pair now and then. This never does.' : 'Enigma’s counts come out almost flat. These have clear peaks.';
      default: return 'That doesn’t match what the tests show.';
    }
  }
  if (!numbers.includes(guess)) return 'That one is sent as letters. This intercept is all numbers.';
  const max = Math.max(...f.all), kinds = new Set(f.all).size;
  switch (guess) {
    case 'zimmermann': return `A codebook needs thousands of numbers, one for each word. The highest here is ${max}.`;
    case 'venona': return actual === 'zimmermann' ? 'A pad gives numbers from 00 to 26 here, one for each letter. These are five figures long.' : `The pad numbers run from 00 to 26. The highest here is ${max}.`;
    case 'greatcipher': return actual === 'publickey' ? `Only ${kinds} different numbers in the message, few enough to be single letters. Syllables would need more.` : actual === 'venona' ? 'Syllables need hundreds of numbers. These never go above 26.' : `The Great Cipher stopped at 587. The highest here is ${max}.`;
    default: return actual === 'venona' ? 'There are two rows here, the same length, and nothing goes above 26. A public key gives bigger numbers.' : actual === 'greatcipher' ? 'Look at the repeats: a run of four numbers comes up more than once, and there are too many different numbers for single letters.' : 'These all have five figures, which looks like entries in a book.';
  }
}

const pc = (v) => `${(v * 100).toFixed(1)}%`;
const finding = (say, rule, chart) => h('div.un-find', h('p', say), chart || null, h('p.small.mute', rule));
function tests(f) {
  if (f.form === 'glyphs') {
    const kinds = new Set(f.all).size;
    return [['The symbols', () => finding(`${kinds} different drawn symbols, and not one letter or number.`, 'More than 26 means some of them are not plain letters.')]];
  }
  if (f.form === 'numbers') {
    const c = {}; for (const n of f.all) c[n] = (c[n] || 0) + 1;
    const kinds = Object.keys(c).length;
    const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const run = (() => { for (let L = 6; L > 1; L--) { const seen = {}; for (const r of f.rows) for (let i = 0; i + L <= r.length; i++) { const k = r.slice(i, i + L).join(' '); if (seen[k]) return [L, k]; seen[k] = 1; } } return null; })();
    return [
      ['The numbers', () => finding(`${f.rows.length > 1 ? `Two rows of ${f.rows[0].length}. ` : ''}${f.all.length} numbers, ${kinds} of them different, from ${Math.min(...f.all)} to ${Math.max(...f.all)}.`, 'Around 26 different numbers suggests letters. Hundreds suggests syllables, and thousands suggests words.')],
      ['The commonest', () => finding(`The commonest is ${top[0][0].padStart(f.pad || 1, '0')}, ${plural(top[0][1], 'time')}.`, 'If one number stands for E, it will tower over the rest.', bars(top.map(([k, v]) => ({ label: k.padStart(f.pad || 1, '0'), value: v, n: v })), { height: 60 }))],
      ['Repeated runs', () => finding(run ? `The longest run that comes up twice is ${run[1]}.` : 'No run of two or more numbers comes up twice.', 'A run that repeats is a phrase that repeats, so the same number always means the same thing.')],
    ];
  }
  const t = f.text;
  const reps = {}; for (let i = 0; i + 3 <= t.length; i++) (reps[t.slice(i, i + 3)] ||= []).push(i);
  const rep = Object.entries(reps).filter(([, p]) => p.length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  const pairs = t.match(/../g) || [];
  const missing = [...A].filter((l) => !f.counts[l]);
  return [
    ['Letters used', () => finding(`${plural(f.n, 'letter')}, ${f.used.length} of them different.${f.used.length < 10 ? ` Only ${f.used.join(', ')}.` : missing.length ? ` Missing: ${missing.join(', ')}.` : ''}`, 'A few letters over and over is a clue in itself. So is one letter that never turns up.')],
    ['Letter counts', () => finding(`Unevenness ${pc(f.ioc)}. English scores 6.7%, and pure chance 3.8%.`, 'The outline is English. Do the bars match it, match it after sliding along, match it in no order at all, or lie flat?', bars([...A].map((l) => ({ label: l, value: f.counts[l] / f.n })), { height: 70, ref: [...A].map((l) => ({ value: EN[l] / 100 })) }))],
    ['Key lengths', () => finding(`Highest at ${f.peak.k}, with ${pc(f.peak.v)}.`, 'Split the message into that many columns. If a keyword repeats at that length, each column is as uneven as English, about 6.7%. A peak only means something when the plain counts are flat.', bars(f.lens.map((l) => ({ label: l.k, value: l.v, n: (l.v * 100).toFixed(1), tone: l === f.peak ? 'on' : '' })), { height: 60 }))],
    ['Pairs', () => finding(`${f.n % 2 ? 'An odd number of letters. ' : ''}${pairs.length} pairs. The same letter twice in a pair: ${f.doubles ? plural(f.doubles, 'time') : 'never'}.`, 'By chance it would happen once in every 15 to 26 pairs.')],
    ['Repeats', () => finding(rep.length ? `Three letters that come up again: ${rep.map(([k, p]) => `${k} (${p.slice(1).map((x, i) => x - p[i]).join(', ')} apart)`).join('; ')}.` : 'No three letters come up twice in a row.', 'If the gaps share a factor, that may be the length of a key.')],
  ];
}

/**
 * The naming desk. Calls onNamed(misses) once the right cipher is picked.
 * tried and run are kept by the caller so a half-finished look survives a reload.
 */
export function namingDesk({ id, pz, pool, glyphSvg, state, save, onNamed }) {
  const f = features(pz);
  const rows = f.form === 'letters' ? [groups(f.text, 5)] : f.form === 'numbers' ? f.rows.map((r) => r.map((n) => String(n).padStart(f.pad || 1, '0')).join(' ')) : null;
  const out = h('div.un-out', { 'aria-live': 'polite' }, h('p.small.mute', 'Run a test. Each one rules something in or out.'));
  const list = tests(f);
  const testBtns = list.map(([name, run]) => h('button.chip', { type: 'button', onclick: (e) => {
    for (const b of testBtns) b.classList.toggle('on', b === e.currentTarget);
    haptic(); sfx('paper'); out.replaceChildren(run());
  } }, name));
  const why = h('p.un-why', { 'aria-live': 'polite' });
  const tried = new Set(state.tried);
  const names = pool.map((c) => h('button.un-name', { type: 'button', class: tried.has(c.id) ? 'miss' : '', disabled: tried.has(c.id) || null, onclick: (e) => {
    if (c.id === id) {
      for (const b of names) b.disabled = true;
      e.currentTarget.classList.add('right'); sfx('right'); haptic(20);
      why.textContent = `Yes: ${NAMES[id]}, from chapter ${byId[id].n}.`; why.className = 'un-why good';
      setTimeout(() => onNamed(tried.size), 900);
      return;
    }
    tried.add(c.id); save({ tried: [...tried] });
    e.currentTarget.classList.add('miss'); e.currentTarget.disabled = true; sfx('wrong'); haptic(25);
    why.textContent = whyNot(c.id, id, f);
  } }, h('span.un-emb', { html: EMBLEM[c.id] }), h('span', NAMES[c.id])));
  return h('div.stack',
    h('section.intercept.un-msg', h('div.ic-top', h('span', 'Intercept'), h('span', 'Origin unknown')), f.form === 'glyphs' ? h('div.ic-glyphs', { html: f.all.map(glyphSvg).join('') }) : h('div.ic-text', ...rows.map((r) => h('div', r)))),
    h('section.card.pad.stack-sm', h('h2.eyebrow', 'Test it'), h('div.chips', ...testBtns), out),
    h('section.card.pad.stack-sm', h('h2.eyebrow', 'Name it'), h('div.un-names', ...names), why));
}
export const poolOf = (broken) => CHAPTERS.filter((c) => broken(c.id));
