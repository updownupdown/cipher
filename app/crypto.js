// The ciphers themselves. Pure functions, no DOM, so they can be tested in Node.
import { A, mod, shuffle, randInt, lettersOnly } from './util.js';

const idx = (c) => c.charCodeAt(0) - 65;
const isL = (c) => c >= 'A' && c <= 'Z';

// ---------- Scytale (a rod of n letters per turn) ----------
// The message is written along the rod in rows of `turns`; unwinding reads it down the columns.
// We use the common teaching form: rows = letters per turn of the rod (the key), read column by column.
export function scytaleEncrypt(plain, perTurn) {
  const p = lettersOnly(plain);
  const cols = Math.ceil(p.length / perTurn);
  const padded = p.padEnd(cols * perTurn, 'X');
  let out = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < perTurn; r++) out += padded[r * cols + c];
  return out;
}
export function scytaleDecrypt(cipher, perTurn) {
  const n = cipher.length;
  const cols = Math.ceil(n / perTurn);
  const grid = Array.from({ length: perTurn }, () => Array(cols).fill(''));
  let k = 0;
  for (let c = 0; c < cols; c++) for (let r = 0; r < perTurn; r++) if (k < n) grid[r][c] = cipher[k++];
  return grid.map((row) => row.join('')).join('');
}
/** The grid a reader sees around a rod: perTurn rows, each a line of the message. */
export function scytaleGrid(cipher, perTurn) {
  const cols = Math.ceil(cipher.length / perTurn);
  const rows = Array.from({ length: perTurn }, () => []);
  let k = 0;
  for (let c = 0; c < cols; c++) for (let r = 0; r < perTurn; r++) rows[r][c] = cipher[k++] || ' ';
  return rows.map((r) => r.join(''));
}

// ---------- Shift (Caesar) ----------
export const shiftChar = (c, k) => (isL(c) ? A[mod(idx(c) + k, 26)] : c);
export const shift = (text, k) => [...text].map((c) => shiftChar(c, k)).join('');
export const atbash = (text) => [...text].map((c) => (isL(c) ? A[25 - idx(c)] : c)).join('');

// ---------- Simple substitution ----------
/** A random cipher alphabet where no letter stands for itself. */
export function randomKey(rng) {
  for (;;) {
    const k = shuffle(rng, [...A]);
    if (k.every((c, i) => c !== A[i])) return k.join('');
  }
}
/** A keyword alphabet: KEYWORD with repeats removed, then the rest of the alphabet from the last key letter. */
export function keywordAlphabet(word, fromLast = true) {
  const seen = new Set();
  const out = [];
  for (const c of lettersOnly(word)) if (!seen.has(c)) { seen.add(c); out.push(c); }
  const start = fromLast && out.length ? idx(out[out.length - 1]) : 0;
  for (let i = 0; i < 26; i++) { const c = A[(start + i) % 26]; if (!seen.has(c)) { seen.add(c); out.push(c); } }
  return out.join('');
}
export const substitute = (text, key) => [...text].map((c) => (isL(c) ? key[idx(c)] : c)).join('');
export function invertKey(key) { const inv = Array(26); [...key].forEach((c, i) => { inv[idx(c)] = A[i]; }); return inv.join(''); }

// ---------- Vigenère ----------
export function vigenere(text, key, dir = 1) {
  const k = lettersOnly(key);
  let j = 0;
  return [...text].map((c) => {
    if (!isL(c)) return c;
    const out = A[mod(idx(c) + dir * idx(k[j % k.length]), 26)];
    j++;
    return out;
  }).join('');
}

// ---------- Playfair ----------
export function playfairSquare(keyword) {
  const seen = new Set();
  const out = [];
  for (const c of lettersOnly(keyword).replace(/J/g, 'I') + 'ABCDEFGHIKLMNOPQRSTUVWXYZ') if (!seen.has(c)) { seen.add(c); out.push(c); }
  return out.join(''); // 25 letters, row by row
}
/** Split into digraphs the Playfair way: I for J, X between doubled letters, X to finish. */
export function playfairDigraphs(plain) {
  const p = lettersOnly(plain).replace(/J/g, 'I');
  const out = [];
  let i = 0;
  while (i < p.length) {
    const a = p[i];
    let b = p[i + 1];
    if (!b) { out.push(a + (a === 'X' ? 'Q' : 'X')); i++; }
    else if (a === b) { out.push(a + (a === 'X' ? 'Q' : 'X')); i++; }
    else { out.push(a + b); i += 2; }
  }
  return out;
}
/** One digraph through the square. sq may contain '?' for unknown cells; returns '??' when it can't tell. */
export function playfairPair(sq, pair, dir = 1) {
  const pa = sq.indexOf(pair[0]), pb = sq.indexOf(pair[1]);
  if (pa < 0 || pb < 0) return '??';
  const ra = Math.floor(pa / 5), ca = pa % 5, rb = Math.floor(pb / 5), cb = pb % 5;
  let x, y;
  if (ra === rb) { x = ra * 5 + mod(ca + dir, 5); y = rb * 5 + mod(cb + dir, 5); }
  else if (ca === cb) { x = mod(ra + dir, 5) * 5 + ca; y = mod(rb + dir, 5) * 5 + cb; }
  else { x = ra * 5 + cb; y = rb * 5 + ca; }
  return sq[x] + sq[y];
}
export function playfairEncrypt(plain, sq) { return playfairDigraphs(plain).map((d) => playfairPair(sq, d, 1)).join(''); }
export function playfairDecrypt(cipher, sq) {
  const out = [];
  for (let i = 0; i < cipher.length; i += 2) out.push(playfairPair(sq, cipher.slice(i, i + 2), -1));
  return out.join('');
}
/** Which rule a pair uses: 'row', 'col' or 'box'. */
export function playfairRule(sq, pair) {
  const pa = sq.indexOf(pair[0]), pb = sq.indexOf(pair[1]);
  if (pa < 0 || pb < 0) return null;
  if (Math.floor(pa / 5) === Math.floor(pb / 5)) return 'row';
  if (pa % 5 === pb % 5) return 'col';
  return 'box';
}

// ---------- ADFGVX ----------
export const ADFGVX = 'ADFGVX';
export function randomCheckerboard(rng) { return shuffle(rng, [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']).join(''); }
export function adfgvxFractionate(plain, board) {
  return [...plain.toUpperCase().replace(/[^A-Z0-9]/g, '')].map((c) => { const i = board.indexOf(c); return ADFGVX[Math.floor(i / 6)] + ADFGVX[i % 6]; }).join('');
}
export function adfgvxPair(board, pair) {
  const r = ADFGVX.indexOf(pair[0]), c = ADFGVX.indexOf(pair[1]);
  if (r < 0 || c < 0) return '?';
  return board[r * 6 + c];
}
/** Column order from a keyword: the position each column takes when sorted. Ties keep reading order. */
export function keyOrder(word) {
  const w = [...word];
  return w.map((c, i) => [c, i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[1]);
}
/** Write `text` in rows under a key of length k, then take columns in `order`. Returns the columns (strings). */
export function columnar(text, order) {
  const k = order.length;
  const rows = Math.ceil(text.length / k);
  const cols = Array.from({ length: k }, (_, c) => { let s = ''; for (let r = 0; r < rows; r++) s += text[r * k + c] ?? ''; return s; });
  return order.map((c) => cols[c]);
}

// ---------- Enigma (Wehrmacht Enigma I, reflector B, rings at A) ----------
export const ROTORS = {
  I: { wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  II: { wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  III: { wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
  IV: { wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' },
  V: { wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' },
};
export const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';

/** A machine: order = ['I','II','III'] left to right, pos = [l, m, r] as numbers, plugs = 'AB CD …'. */
export function makeEnigma(order, plugs = '') {
  const rot = order.map((n) => {
    const w = ROTORS[n].wiring;
    const fwd = [...w].map((c) => idx(c));
    const bwd = Array(26); fwd.forEach((v, i) => { bwd[v] = i; });
    return { fwd, bwd, notch: idx(ROTORS[n].notch) };
  });
  const plug = [...Array(26).keys()];
  for (const p of plugs.trim().split(/\s+/).filter(Boolean)) { const a = idx(p[0]), b = idx(p[1]); plug[a] = b; plug[b] = a; }
  const ref = [...REFLECTOR_B].map(idx);
  const step = (p) => {
    const q = p.slice();
    if (q[1] === rot[1].notch) { q[0] = (q[0] + 1) % 26; q[1] = (q[1] + 1) % 26; }
    else if (q[2] === rot[2].notch) q[1] = (q[1] + 1) % 26;
    q[2] = (q[2] + 1) % 26;
    return q;
  };
  const through = (c, p) => {
    c = plug[c];
    for (let i = 2; i >= 0; i--) c = mod(rot[i].fwd[mod(c + p[i], 26)] - p[i], 26);
    c = ref[c];
    for (let i = 0; i < 3; i++) c = mod(rot[i].bwd[mod(c + p[i], 26)] - p[i], 26);
    return plug[c];
  };
  return {
    step,
    /** Encrypt (or decrypt: Enigma is its own inverse) letters from a start position. */
    run(text, start) {
      let p = start.slice();
      let out = '';
      for (const ch of text) {
        if (!isL(ch)) { out += ch; continue; }
        p = step(p);
        out += A[through(idx(ch), p)];
      }
      return { out, pos: p };
    },
    /** The full path of one key press, for drawing: returns indices at each stage. */
    trace(ch, startPos) {
      const p = step(startPos);
      const path = [idx(ch)];
      let c = plug[idx(ch)]; path.push(c);
      for (let i = 2; i >= 0; i--) { c = mod(rot[i].fwd[mod(c + p[i], 26)] - p[i], 26); path.push(c); }
      c = ref[c]; path.push(c);
      for (let i = 0; i < 3; i++) { c = mod(rot[i].bwd[mod(c + p[i], 26)] - p[i], 26); path.push(c); }
      c = plug[c]; path.push(c);
      return { pos: p, path, out: A[c] };
    },
  };
}

// ---------- One-time pad over 27 symbols (letters and a space) ----------
export const PAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ ';
const pIdx = (c) => PAD.indexOf(c);
export const padClean = (s) => String(s).toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
export function padEncrypt(plain, pad) { return [...plain].map((c, i) => mod(pIdx(c) + pad[i], 27)); }
export function randomPad(rng, n) { return Array.from({ length: n }, () => randInt(rng, 27)); }
/** Given the two ciphertexts, a guess for one message at one place gives the other message there. */
export function dragCrib(c1, c2, crib, at, inFirst = true) {
  let out = '';
  for (let i = 0; i < crib.length; i++) {
    const j = at + i;
    if (j >= c1.length || j >= c2.length) break;
    const d = mod(c1[j] - c2[j], 27); // p1 - p2
    const g = pIdx(crib[i]);
    if (g < 0) { out += '?'; continue; }
    out += inFirst ? PAD[mod(g - d, 27)] : PAD[mod(g + d, 27)];
  }
  return out;
}

// ---------- Public keys (small enough to break by hand) ----------
export function modpow(b, e, n) { let r = 1; b %= n; while (e > 0) { if (e & 1) r = (r * b) % n; b = (b * b) % n; e >>= 1; } return r; }
export function primesUpTo(n) { const out = []; for (let i = 2; i <= n; i++) if (out.every((p) => i % p)) out.push(i); return out; }
export function rsaKey(p, q) {
  const n = p * q, phi = (p - 1) * (q - 1);
  const e = [17, 5, 7, 11, 13, 19, 23, 29, 31, 37].find((x) => phi % x);
  let d = 1;
  while ((d * e) % phi !== 1) d++;
  return { n, phi, e, d };
}
