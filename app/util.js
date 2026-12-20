// Small shared helpers: DOM building, random numbers, dates and formatting.

export const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Build an element: h('div.card.pad', { onclick }, child, 'text'). */
export function h(tag, attrs, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids) {
    if (k == null || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };

/** Deterministic random numbers (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashStr = (s) => [...String(s)].reduce((x, c) => (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0, 2166136261);
export const randInt = (rng, n) => Math.floor(rng() * n);
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const mod = (n, m) => ((n % m) + m) % m;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayFromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = dayFromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };

export function fmtTime(ms) {
  if (ms == null || !isFinite(ms)) return '–';
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}:${String(s % 60).padStart(2, '0')}`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
export const fmtDate = (t, opts = { month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString(undefined, opts);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Letters only, upper case. */
export const lettersOnly = (s) => String(s).toUpperCase().replace(/[^A-Z]/g, '');
/** Strip accents, upper-case, keep letters, spaces and simple punctuation. */
export function normalize(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-')
    .replace(/[^A-Z0-9 .,;:'"!?()\-\n]/g, '').replace(/\s+/g, ' ').trim();
}
/** Split letters into blocks of n, as telegraph clerks sent them. */
export const groups = (s, n = 5) => (s.match(new RegExp(`.{1,${n}}`, 'g')) || []).join(' ');

export const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
