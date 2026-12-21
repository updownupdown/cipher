// The workshop: encipher your own messages with any of the chapters' ciphers, or study a ciphertext.
import { h, A, mod, lettersOnly, groups } from './util.js';
import { shift, atbash, keywordAlphabet, substitute, invertKey, vigenere, playfairSquare, playfairEncrypt, playfairDecrypt, scytaleEncrypt, scytaleDecrypt, makeEnigma, ROTORS, adfgvxFractionate, adfgvxPair, keyOrder, columnar, ADFGVX } from './crypto.js';
import { counts, ioc, chi, EN, bestShift } from './english.js';
import { store } from './store.js';
import { bars, icon, toast, haptic, stepper } from './kit.js';

const CIPHERS = [
  { id: 'caesar', name: 'Caesar' },
  { id: 'atbash', name: 'Atbash' },
  { id: 'keyword', name: 'Keyword' },
  { id: 'vigenere', name: 'Vigenère' },
  { id: 'playfair', name: 'Playfair' },
  { id: 'scytale', name: 'Scytale' },
  { id: 'adfgvx', name: 'ADFGVX' },
  { id: 'enigma', name: 'Enigma' },
];
const DEFAULTS = { text: 'Meet me at the old bridge at midnight. Bring the letters.', cipher: 'caesar', dir: 1, shift: 3, word: 'KASISKI', rod: 5, order: ['I', 'II', 'III'], pos: 'AAA', plugs: '', five: false };

/** An ADFGVX checkerboard from a keyword: keyword letters and digits first, then the rest. */
function boardFrom(word) {
  const seen = new Set();
  let out = '';
  for (const c of (word.toUpperCase().replace(/[^A-Z0-9]/g, '') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')) if (!seen.has(c)) { seen.add(c); out += c; }
  return out;
}

function run(st) {
  const raw = st.text.toUpperCase();
  const word = lettersOnly(st.word) || 'KEY';
  switch (st.cipher) {
    case 'caesar': return shift(raw, st.dir * st.shift);
    case 'atbash': return atbash(raw);
    case 'keyword': { const k = keywordAlphabet(word); return substitute(raw, st.dir > 0 ? k : invertKey(k)); }
    case 'vigenere': return vigenere(raw, word, st.dir);
    case 'playfair': { const sq = playfairSquare(word); if (st.dir > 0) return playfairEncrypt(raw, sq); const l = lettersOnly(raw).replace(/J/g, 'I'); return l.length % 2 ? 'Playfair text has an even number of letters.' : playfairDecrypt(l, sq); }
    case 'scytale': return st.dir > 0 ? scytaleEncrypt(raw, st.rod) : scytaleDecrypt(lettersOnly(raw), st.rod);
    case 'adfgvx': {
      const board = boardFrom(word);
      const order = keyOrder(word);
      if (st.dir > 0) return columnar(adfgvxFractionate(raw, board), order).join('');
      const t = raw.replace(/[^ADFGVX]/g, '');
      const k = order.length;
      const rows = Math.ceil(t.length / k);
      const full = t.length % k || k;
      // Column lengths depend on where each column sat in the rows.
      const lens = Array.from({ length: k }, (_, c) => (c < full ? rows : rows - 1));
      const cols = Array(k);
      let p = 0;
      for (const c of order) { cols[c] = t.slice(p, p + lens[c]); p += lens[c]; }
      let inter = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < k; c++) inter += cols[c][r] || '';
      let out = '';
      for (let i = 0; i + 1 < inter.length; i += 2) out += adfgvxPair(board, inter.slice(i, i + 2));
      return out;
    }
    case 'enigma': {
      const pos = [...(st.pos.toUpperCase().replace(/[^A-Z]/g, '') + 'AAA').slice(0, 3)].map((c) => A.indexOf(c));
      try { return makeEnigma(st.order, st.plugs.toUpperCase().replace(/[^A-Z ]/g, '')).run(lettersOnly(raw), pos).out; } catch (e) { return 'Check the plugboard pairs.'; }
    }
    default: return raw;
  }
}

function verdict(t) {
  const n = t.length;
  if (n < 40) return { title: 'Too short to judge', text: 'Counts start to mean something after about 40 letters.' };
  const ic = ioc(t);
  const c = chi(t) / n;
  if (ic > 0.058 && c < 1.2) return { title: 'Reads like English letters', text: 'English frequencies, so either plaintext or a transposition: the letters are right, only their order is changed.' };
  if (ic > 0.058) return { title: 'One alphabet, disguised', text: 'Counts are as lumpy as English but the wrong letters are common: a shift or a substitution. Frequency analysis will work.' };
  if (ic > 0.047) return { title: 'Partly flattened', text: 'Somewhere between: maybe a short repeating key, or a pair cipher like Playfair.' };
  return { title: 'Flat counts', text: 'Letters appear almost equally often: a polyalphabetic cipher such as Vigenère with a long key, or a machine.' };
}

export function workshop(root) {
  const st = { ...DEFAULTS, ...(store.pref('workshop', {}) || {}) };
  const save = () => store.setPref('workshop', st);

  const area = h('textarea.ws-in', { rows: 4, 'aria-label': 'Your text', spellcheck: 'false', oninput: (e) => { st.text = e.target.value; save(); update(); } });
  area.value = st.text;
  const cipherChips = h('div.chips.ws-ciphers', { role: 'radiogroup', 'aria-label': 'Cipher' });
  const dirSeg = h('div.seg', h('button.seg-btn', { type: 'button', onclick: () => { st.dir = 1; save(); update(); } }, 'Encipher'), h('button.seg-btn', { type: 'button', onclick: () => { st.dir = -1; save(); update(); } }, 'Decipher'));
  const keysEl = h('div.ws-keys');
  const outEl = h('div.ws-out', { 'aria-live': 'polite' });
  const anaEl = h('div.ws-ana');

  root.append(
    h('section.card.pad.stack-sm', h('div.head-row', h('h2.eyebrow', 'Your text'), h('button.link-btn', { type: 'button', onclick: () => { area.value = ''; st.text = ''; save(); update(); area.focus(); } }, 'Clear')), area),
    h('section.card.pad.stack-sm', h('h2.eyebrow', 'Cipher'), cipherChips, dirSeg, keysEl),
    h('section.card.pad.stack-sm', h('div.head-row', h('h2.eyebrow', 'Result'),
      h('div.ws-acts',
        h('button.link-btn', { type: 'button', onclick: () => { st.five = !st.five; save(); update(); } }, 'Fives'),
        h('button.link-btn', { type: 'button', onclick: copy }, 'Copy'),
        h('button.link-btn', { type: 'button', onclick: () => { area.value = outEl.dataset.raw || ''; st.text = area.value; st.dir = -st.dir; save(); update(); haptic(); } }, 'Swap'))), outEl),
    h('section.card.pad.stack-sm', h('div.head-row', h('h2.eyebrow', 'Study your text'), h('span.small.mute', 'Counts of the text above')), anaEl),
  );

  async function copy() {
    try { await navigator.clipboard.writeText(outEl.dataset.raw || ''); toast('Copied.'); } catch (e) { toast('Couldn’t copy here. Select the text instead.'); }
  }

  function renderKeys() {
    keysEl.replaceChildren();
    const wordInput = (label) => h('label.ws-field', h('span.small.mute', label), h('input.ws-word', { type: 'text', value: st.word, autocapitalize: 'characters', spellcheck: 'false', autocomplete: 'off', oninput: (e) => { st.word = e.target.value; save(); update(false); } }));
    if (st.cipher === 'caesar') keysEl.append(h('div.ctrl-row', h('span.small.mute', `Shift (A → ${A[st.shift]})`), stepper({ value: st.shift, min: 1, max: 25, label: 'Shift', onChange: (v) => { st.shift = v; save(); update(false); } }).el));
    if (st.cipher === 'atbash') keysEl.append(h('p.small.mute', 'A ↔ Z, B ↔ Y and so on. Its own inverse: no key.'));
    if (['keyword', 'vigenere', 'playfair', 'adfgvx'].includes(st.cipher)) keysEl.append(wordInput(st.cipher === 'adfgvx' ? 'Keyword (sets the checkerboard and the columns)' : 'Keyword'));
    if (st.cipher === 'scytale') keysEl.append(h('div.ctrl-row', h('span.small.mute', 'Letters per turn'), stepper({ value: st.rod, min: 2, max: 20, label: 'Rod', onChange: (v) => { st.rod = v; save(); update(false); } }).el));
    if (st.cipher === 'enigma') {
      const sel = (i) => h('select.ws-sel', { 'aria-label': `${['Left', 'Middle', 'Right'][i]} rotor`, onchange: (e) => { st.order = st.order.slice(); st.order[i] = e.target.value; save(); update(false); } }, ...Object.keys(ROTORS).map((r) => h('option', { value: r, selected: st.order[i] === r || null }, r)));
      keysEl.append(
        h('div.ws-enigma', h('span.small.mute', 'Rotors'), sel(0), sel(1), sel(2)),
        h('label.ws-field', h('span.small.mute', 'Start position'), h('input.ws-word', { type: 'text', value: st.pos, maxlength: 3, autocapitalize: 'characters', oninput: (e) => { st.pos = e.target.value; save(); update(false); } })),
        h('label.ws-field', h('span.small.mute', 'Plugboard pairs, like AB CD'), h('input.ws-word', { type: 'text', value: st.plugs, autocapitalize: 'characters', oninput: (e) => { st.plugs = e.target.value; save(); update(false); } })),
        h('p.small.mute', 'Reflector B, rings at A. Enigma is its own inverse: decipher with the same settings.'));
    }
  }

  function renderAnalysis() {
    const t = lettersOnly(st.text);
    const c = counts(t);
    const n = t.length || 1;
    const v = verdict(t);
    const ic = ioc(t);
    const kids = [
      h('div.ws-verdict', h('span.ws-v-t', v.title), h('span.small.mute', v.text)),
      h('div.ws-stats', h('span', h('b', t.length), ' letters'), h('span', h('b', ic ? ic.toFixed(3) : '–'), ' coincidence'), h('span.mute', 'English .067')),
      h('div.legend', h('span.lg.bar-sw', 'Your text'), h('span.lg.ref-sw', 'English')),
      bars([...A].map((l) => ({ label: l, value: c[l] / n, tone: 'plain' })), { height: 52, ref: [...A].map((l) => ({ value: EN[l] / 100 })) }),
    ];
    const s = t.length >= 30 ? bestShift(t) : 0;
    if (s) {
      kids.push(h('div.ws-guess', h('span.small', 'If it’s a shift, the best fit is ', h('b', `${s} (A → ${A[s]})`), ': ', h('span.mono', shift(t.slice(0, 24), -s).toLowerCase())),
        h('button.btn.sm', { type: 'button', onclick: () => { st.cipher = 'caesar'; st.shift = s || 1; st.dir = -1; save(); update(); } }, 'Use it')));
    }
    if (t.length >= 60) {
      let bestL = 1, bestI = 0;
      const avg = {};
      for (let L = 1; L <= 12; L++) { let sum = 0; for (let k = 0; k < L; k++) sum += ioc([...t].filter((_, i) => i % L === k).join('')); avg[L] = sum / L; }
      for (let L = 2; L <= 12; L++) if (avg[L] > bestI + 0.004) { bestI = avg[L]; bestL = L; }
      if (bestI > 0.055 && avg[1] < 0.055) {
        const key = Array.from({ length: bestL }, (_, k) => A[bestShift([...t].filter((_, i) => i % bestL === k).join(''))]).join('');
        kids.push(h('div.ws-guess', h('span.small', 'If it’s a Vigenère, the key looks ', h('b', bestL), ' letters long, perhaps ', h('b.mono', key), '.'),
          h('button.btn.sm', { type: 'button', onclick: () => { st.cipher = 'vigenere'; st.word = key; st.dir = -1; save(); update(); } }, 'Try it')));
      }
    }
    anaEl.replaceChildren(...kids);
  }

  function update(all = true) {
    cipherChips.replaceChildren(...CIPHERS.map((c) => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': st.cipher === c.id ? 'true' : 'false', class: st.cipher === c.id ? 'on' : '', onclick: () => { st.cipher = c.id; save(); haptic(); update(); } }, c.name)));
    dirSeg.children[0].setAttribute('aria-selected', st.dir > 0); dirSeg.children[1].setAttribute('aria-selected', st.dir < 0);
    if (all) renderKeys();
    const out = run(st);
    const shown = st.five ? groups(out.replace(/[^A-Z0-9]/g, ''), 5) : out;
    outEl.dataset.raw = shown;
    outEl.textContent = shown || '—';
    renderAnalysis();
  }
  update();
}

export { icon, mod, run as _run };
