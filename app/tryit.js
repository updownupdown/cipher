// "Your turn": hide something with each era's tool, then read one, before the story begins.
import { h, A, mod, lettersOnly, seeded, randInt } from './util.js';
import { shift, scytaleEncrypt, scytaleGrid, substitute, vigenere, playfairSquare, playfairPair, playfairRule, adfgvxPair, keyOrder, columnar, adfgvxFractionate, ADFGVX, makeEnigma } from './crypto.js';
import { stepper, question, haptic } from './kit.js';
import { sfx } from './sound.js';

const field = (value, max, onInput, label = 'Your word') => h('label.try-field', h('span.small.mute', label), h('input.ws-word', { type: 'text', value, maxlength: max, autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', oninput: (e) => { e.target.value = lettersOnly(e.target.value); onInput(e.target.value); } }));
const tiles = (s, cls = '') => h('span.try-tiles', { class: cls }, ...[...s].map((c) => h('span', c === ' ' ? '␣' : c)));
const row = (label, node) => h('div.try-row', h('span.small.mute', label), node);
const live = (draw) => { const el = h('div.try-out'); const go = () => el.replaceChildren(...[draw()].flat().filter(Boolean)); go(); return [el, go]; };
const control = (label, opts) => h('div.ctrl-row', h('span.small.mute', label), stepper({ label, ...opts }).el);

// A tiny worked alphabet for al-Kindi, and small boards for the later chapters.
const MIX = 'QWJMZXKRTPOVLDAYBNUGIECSHF';
const BOARD = 'KZ3A7TQ0EMW5B9SX1HRI6DN4OL8PC2UYFGVJ';

export const TRY = {
  scytale(glyph) {
    let word = 'COMEHOMEATONCE', rod = 3;
    const [out, go] = live(() => {
      const c = scytaleEncrypt(word || 'A', rod);
      return [row('On the rod', h('div.try-rod', ...scytaleGrid(c, rod).map((r) => tiles(r)))), row('Unwound', tiles(c, 'cipher'))];
    });
    return {
      lead: 'Write along the rod, then unwind the strip.',
      el: h('div.stack-sm', field(word, 18, (v) => { word = v; go(); }, 'Your message'), control('Letters round the rod', { value: rod, min: 2, max: 5, onChange: (v) => { rod = v; go(); } }), out),
      show: tiles(scytaleEncrypt('ATTACKATDAWN', 3), 'cipher'),
      q: { q: 'This strip came off a rod 3 letters round. Read every third letter from the first, then from the second, then from the third.', o: ['ATTACK AT DAWN', 'ATTACK AT DUSK', 'RETREAT AT DAWN'], why: 'Every letter was there all along. Only the order had changed.' },
    };
  },
  caesar() {
    let word = 'LEGION', k = 3;
    const [out, go] = live(() => [row('You write', tiles(word)), row('You send', tiles(shift(word, k), 'cipher'))]);
    return {
      lead: 'Slide every letter along the alphabet by the same amount.',
      el: h('div.stack-sm', field(word, 10, (v) => { word = v; go(); }), control('Shift', { value: k, min: 1, max: 25, onChange: (v) => { k = v; go(); } }), out),
      show: tiles(shift('DOG', 3), 'cipher'),
      q: { q: 'This was sent with a shift of 3. Count back three from each letter.', o: ['DOG', 'CAT', 'JUG'], why: 'G back three is D, R is O and J is G. The key is one small number.' },
    };
  },
  kindi() {
    let word = 'BAGHDAD';
    const [out, go] = live(() => [row('You write', tiles(word)), row('You send', tiles(substitute(word, MIX), 'cipher'))]);
    return {
      lead: 'Swap each letter for another from a shuffled alphabet.',
      el: h('div.stack-sm', h('div.try-alpha', ...[...A].map((c, i) => h('span', h('b', c), h('i', MIX[i])))), field(word, 10, (v) => { word = v; go(); }), out),
      show: h('div.try-words', ...'THE BEE AND THE TREE'.split(' ').map((w) => tiles(substitute(w, MIX), 'cipher'))),
      q: { q: `Same alphabet, but pretend you can’t see it. ${substitute('E', MIX)} appears six times here. What is it?`, o: ['E', 'T', 'A'], why: 'E is the commonest letter in English, and it is often doubled or last in a word. You just did frequency analysis.' },
    };
  },
  babington(glyph) {
    const G = [...A].map((_, i) => (i * 7 + 3) % 44);
    const NULL = 45, THE = 46;
    let word = 'TRUSTTHEBREWER', nulls = false, code = false;
    const draw = (toks) => h('span.try-glyphs', ...toks.map((t) => h('span', { html: glyph(t.g), class: t.k || '' })));
    const toks = (w, n) => {
      const parts = code ? w.split(/(THE)/) : [w];
      const list = parts.flatMap((x) => (code && x === 'THE' ? [{ g: THE, k: 'code' }] : [...x].map((c) => ({ g: G[c.charCodeAt(0) - 65] }))));
      return n ? list.flatMap((t, i) => (i % 4 === 2 ? [t, { g: NULL, k: 'null' }] : [t])) : list;
    };
    const [out, go] = live(() => row('You send', draw(toks(word, nulls))));
    const flip = (label, get, set) => h('button.chip', { type: 'button', 'aria-pressed': 'false', onclick: (e) => { set(!get()); e.currentTarget.classList.toggle('on', get()); e.currentTarget.setAttribute('aria-pressed', get()); haptic(); sfx('key'); go(); } }, label);
    const key = [...'BEGNQRSTU'];
    return {
      lead: 'Write in symbols, then muddy the trail.',
      el: h('div.stack-sm', field(word, 16, (v) => { word = v; go(); }, 'Your message'), h('div.chips', flip('One symbol for THE', () => code, (v) => { code = v; }), flip('Scatter nulls', () => nulls, (v) => { nulls = v; })), out),
      show: h('div.stack-sm', h('div.try-key', ...key.map((c) => h('span', { html: glyph(G[c.charCodeAt(0) - 65]) }, h('b', c)))), draw([...'QUEEN'].flatMap((c, i) => [{ g: G[c.charCodeAt(0) - 65] }, ...(i === 1 || i === 3 ? [{ g: NULL }] : [])]))),
      q: { q: 'Use the small key to read the word below it. One symbol isn’t in the key: it’s a null.', o: ['QUEEN', 'GREEN', 'QUEST'], why: 'Skip the null and the word appears. In a real letter nobody hands you the key, so finding the nulls comes first.' },
    };
  },
  vigenere() {
    let word = 'TOPSECRET', key = 'RAY';
    const [out, go] = live(() => { const k = key || 'A'; return [row('You write', tiles(word)), row('Key', tiles([...word].map((_, i) => k[i % k.length]).join(''), 'keyrow')), row('You send', tiles(vigenere(word, k), 'cipher'))]; });
    return {
      lead: 'A keyword gives each letter its own shift.',
      el: h('div.stack-sm', field(word, 12, (v) => { word = v; go(); }), field(key, 6, (v) => { key = v; go(); }, 'Keyword'), out),
      show: tiles(vigenere('EEEEEEEEE', 'CAT'), 'cipher'),
      q: { q: 'Someone sent the letter E nine times. How long is their keyword?', o: ['3 letters', '2 letters', '9 letters'], why: 'The pattern comes round every three letters, because the key does. That repeat is what Kasiski looked for.' },
    };
  },
  greatcipher() {
    const T = { the: 124, king: 310, en: 22, e: 125, my: 46, be: 88, trays: 402, us: 17, fears: 251 };
    let msg = ['the', 'king', 'fears', 'the', 'en', 'e', 'my'];
    const [out, go] = live(() => [row('You write', h('p.try-lead', msg.join(' · ') || '…')), row('You send', h('span.try-groups', ...msg.map((s) => h('span', T[s]))))]);
    return {
      lead: 'Break the words into syllables and send a number for each.',
      el: h('div.stack-sm', h('div.chips', ...Object.keys(T).map((s) => h('button.chip.sm', { type: 'button', onclick: () => { msg = [...msg, s].slice(-10); haptic(); sfx('key'); go(); } }, s))), out, h('button.link-btn', { type: 'button', onclick: () => { msg = []; go(); } }, 'Start again')),
      show: h('span.try-groups', ...[71, 124, 22, 125, 46, 208, 93, 124, 22, 125, 46].map((n, i) => h('span', { class: (i > 0 && i < 5) || i > 6 ? 'hot' : '' }, n))),
      q: { q: 'Forget the table. In a general’s letter, the same four numbers keep coming up. Which phrase of four syllables is the likeliest?', o: ['the enemy', 'the king', 'tomorrow'], why: 'The-en-e-my has four syllables, and generals write about little else. That guess opened the whole cipher.' },
    };
  },
  playfair() {
    const sq = playfairSquare('ROYAL NEW ZEALAND NAVY');
    let sel = ['R', 'D'];
    const [out, go] = live(() => {
      const [a, b] = sel;
      const res = b && a !== b ? playfairPair(sq, a + b) : null;
      const rule = res && { row: 'Same row: each moves one to the right.', col: 'Same column: each moves one down.', box: 'A rectangle: each takes the corner in its own row.' }[playfairRule(sq, a + b)];
      return [h('div.try-sq', ...[...sq].map((c) => h('button', { type: 'button', class: sel.includes(c) ? 'from' : res?.includes(c) ? 'to' : '', 'aria-label': `Letter ${c}`, onclick: () => { sel = sel.length === 2 ? [c] : sel[0] === c ? [c] : [...sel, c]; haptic(); sfx('wood'); go(); } }, c))),
        h('p.small', { 'aria-live': 'polite' }, res ? `${a}${b} becomes ${res}. ${rule}` : `${a} and… tap a second letter.`)];
    });
    const enc = playfairPair(sq, 'NO');
    return {
      lead: 'Letters travel in pairs. Tap any two in the square.',
      el: out,
      show: h('div.stack-sm', h('div.try-sq.plain', ...[...sq].map((c) => h('span', c))), tiles(enc, 'cipher')),
      q: { q: `What was ${enc} before it was enciphered? Undo the rectangle: each letter takes the corner in its own row.`, o: ['NO', 'WE', 'GO'], why: 'A rectangle undoes itself: the same swap takes you there and back.' },
    };
  },
  zimmermann() {
    const BOOK = [['ALLIANCE', 10412], ['MEXICO', 12875], ['OFFER', 13260], ['PEACE', 13518], ['SECRET', 14120], ['SUBMARINE', 14307], ['TO', 14756], ['WAR', 15077]];
    let msg = ['OFFER', 'ALLIANCE'];
    const [out, go] = live(() => row('You send', msg.length ? h('span.try-groups', ...msg.map((w) => h('span', BOOK.find((x) => x[0] === w)[1]))) : h('span.small.mute', 'Tap a word')));
    return {
      lead: 'Look each word up in the book and send its number.',
      el: h('div.stack-sm', h('div.chips', ...BOOK.map(([w]) => h('button.chip.sm', { type: 'button', onclick: () => { msg = [...msg, w].slice(-5); haptic(); sfx('key'); go(); } }, w.toLowerCase()))), out, h('button.link-btn', { type: 'button', onclick: () => { msg = []; go(); } }, 'Start again')),
      show: h('div.try-book', ...[['14307', 'submarine'], ['14581', '?'], ['14756', 'to']].map(([n, w]) => h('span', { class: w === '?' ? 'gap' : '' }, h('b.mono', n), w))),
      q: { q: 'The book runs in alphabetical order. Which word could 14581 be?', o: ['territory', 'neutral', 'warfare'], why: 'It has to fall between “submarine” and “to”. The numbers gave away part of the dictionary.' },
    };
  },
  adfgvx() {
    const KEY = 'GOLD';
    const order = keyOrder(KEY);
    let word = 'ATTACK';
    const board = (cls = '') => h('div.try-board', { class: cls }, h('i'), ...[...ADFGVX].map((c) => h('i', c)), ...[...ADFGVX].flatMap((r, ri) => [h('i', r), ...[...ADFGVX].map((_, ci) => h('span', BOARD[ri * 6 + ci]))]));
    const [out, go] = live(() => {
      const w = word || 'A';
      const f = adfgvxFractionate(w, BOARD);
      return [row('As pairs', h('span.try-groups', ...f.match(/../g).map((x) => h('span', x)))), row('Columns shuffled', h('span.try-groups', ...columnar(f, order).map((x) => h('span', x))))];
    });
    const dig = [...'MARNE'].map((c) => adfgvxFractionate(c, BOARD));
    return {
      lead: 'Turn each letter into its row and column, then shuffle under the key GOLD.',
      el: h('div.stack-sm', board(), field(word, 8, (v) => { word = v; go(); }), out),
      show: h('div.stack-sm', board('small'), h('span.try-groups', ...dig.map((x) => h('span', x)))),
      q: { q: 'These pairs haven’t been shuffled yet. Row first, then column: which river is it?', o: [dig.map((x) => adfgvxPair(BOARD, x)).join(''), 'RHINE', 'SOMME'], why: 'Before the shuffle it’s only a substitution. Splitting those pairs up is what made ADFGVX hard.' },
    };
  },
  enigma() {
    const m = makeEnigma(['I', 'II', 'III']);
    const start = [1, 5, 10];
    let tape = '';
    const [out, go] = live(() => { const r = m.run(tape, start); return [h('div.try-wheels', ...r.pos.map((v) => h('span', A[v]))), row('You press', tiles(tape || '·')), row('Lamps light', tiles(r.out || '·', 'cipher'))]; });
    const good = m.run('WETTER', start).out;
    const bad = (i) => good.slice(0, i) + 'WETTER'[i] + good.slice(i + 1);
    return {
      lead: 'Press the same key again and again, and watch the lamps.',
      el: h('div.stack-sm', h('div.btn-row', ...['A', 'E', 'N'].map((c) => h('button.btn.mono', { type: 'button', 'aria-label': `Press ${c}`, onclick: () => { tape = (tape.length >= 12 ? '' : tape) + c; haptic(6); sfx('rotor'); go(); } }, c))), out),
      show: row('Plain word', tiles('WETTER')),
      q: { q: 'Enigma never turns a letter into itself. Which of these could be WETTER, enciphered?', o: [good, bad(1), bad(5)].map((x) => [...x].join(' ')), why: 'The other two have a letter sitting under itself, which Enigma can’t do. One flaw rules out most guesses.' },
    };
  },
  venona() {
    let word = 'MEET', page = 1;
    const enc = (w, seed) => { const r = seeded(seed); return [...w].map((c) => String(mod(c.charCodeAt(0) - 65 + randInt(r, 26), 26)).padStart(2, '0')); };
    const groups = (g) => h('span.try-groups', ...g.map((x) => h('span', x)));
    const [out, go] = live(() => row(`Pad page ${page}`, groups(enc(word, page * 7919))));
    return {
      lead: 'Add a page of random numbers, then tear it off.',
      el: h('div.stack-sm', field(word, 8, (v) => { word = v; go(); }), out, h('button.btn.wide', { type: 'button', onclick: () => { page++; haptic(); sfx('paper'); go(); } }, 'Tear off a new page')),
      show: h('div.stack-sm', row('Cable A', groups(enc('MEET', 4242))), row('Cable B', groups(enc('MEAT', 4242)))),
      q: { q: 'A clerk used one page for both of these. You know cable A says MEET. What could cable B say?', o: ['MEAT', 'MOON', 'STOP'], why: 'Where the numbers match, the letters match: places 1, 2 and 4. Neither message is safe any more.' },
    };
  },
  publickey() {
    const p = 11, q = 13, n = p * q;
    let a = 7, b = 5;
    const list = [2, 3, 5, 7, 11, 13, 17, 19, 23];
    const pickRow = (get, set) => h('div.chips', ...list.map((x) => h('button.chip.sm', { type: 'button', class: get() === x ? 'on' : '', onclick: (e) => { set(x); for (const c of e.currentTarget.parentElement.children) c.classList.toggle('on', c === e.currentTarget); haptic(); sfx('key'); go(); } }, x)));
    const [out, go] = live(() => row('You publish', h('span.try-big', a * b)));
    return {
      lead: 'Pick two primes and multiply them. That was the easy direction.',
      el: h('div.stack-sm', pickRow(() => a, (v) => { a = v; }), pickRow(() => b, (v) => { b = v; }), out),
      show: h('span.try-big', n),
      q: { q: `Now the hard direction. Which two primes make ${n}?`, o: [`${p} × ${q}`, '7 × 19', '7 × 23'], why: `7 × 19 is 133 and 7 × 23 is 161. Multiplying took you a moment and undoing it took a search. With numbers hundreds of digits long, the search never ends.` },
    };
  },
};

export function tryIt(id, glyph) {
  const t = TRY[id]?.(glyph);
  if (!t) return null;
  const second = h('div.try-break', { hidden: true }, h('span.eyebrow.accent', '2 · Now read one'), h('div.try-show', t.show), question(t.q, () => {}));
  const next = h('button.btn.wide', { type: 'button', onclick: () => { second.hidden = false; next.remove(); sfx('paper'); second.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 'Now read one');
  return h('section.card.pad.stack-sm.try', h('span.eyebrow.accent', '1 · Your turn to hide something'), h('p.try-lead', t.lead), t.el, next, second);
}

