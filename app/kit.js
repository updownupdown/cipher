// UI pieces shared by the benches and screens.
import { h, A, clear, reduceMotion } from './util.js';
import { store } from './store.js';
import { sfx } from './sound.js';

export const ICON = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2.2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.5"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2.2"/><path d="M8 10V7a4 4 0 0 1 7.6-1.7"/><circle cx="12" cy="15.5" r="1.5"/></svg>',
  chamber: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V9.5L12 4l7 5.5V20"/><path d="M9.5 20v-5.5h5V20"/><path d="M3.5 20h17"/></svg>',
  daily: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9.5 15l2 2 3.5-4"/></svg>',
  record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M14.5 3.5V7.5h4"/><path d="M9 12h6M9 15.5h6"/></svg>',
  workshop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><path d="M12 4v3.8M12 16.2V20M4 12h3.8M16.2 12H20"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
  hint: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
  chev: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>',
  up: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10l4.5-4.5 4.5 4.5"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>',
  left: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>',
  check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
  clock: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
  flame: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14.5c2.8 0 4.5-1.9 4.5-4.4 0-2.6-2-4.1-2.6-6.6-1 1.2-1.4 2.3-1.5 3.3C7.6 5.2 6.4 3.6 6.5 1.5 4.6 3 3.5 5.7 3.5 9.8c0 2.6 1.7 4.7 4.5 4.7z"/></svg>',
  swap: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h11l-3-3M16 13H5l3 3"/></svg>',
  eraser: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 16.5h8.5M3.8 11.7l6.9-6.9a1.5 1.5 0 0 1 2.1 0l2.9 2.9a1.5 1.5 0 0 1 0 2.1L9.9 15.6a3 3 0 0 1-2.1.9H7a3 3 0 0 1-2.1-.9l-1.1-1.1a2 2 0 0 1 0-2.8z"/><path d="M7.5 8l4.6 4.6"/></svg>',
};
export const icon = (name, cls = 'ic') => h('span', { class: cls, html: ICON[name], 'aria-hidden': 'true' });

export function haptic(ms = 8) {
  if (!store.pref('haptics', true)) return;
  try { navigator.vibrate?.(ms); } catch (e) { /* not supported */ }
}

let toastTimer;
export function toast(msg, { tone = '' } = {}) {
  let el = document.getElementById('toast');
  if (!el) { el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  el.className = `toast show ${tone}`;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 2600);
}

/** Let Android's back gesture close something on top of the page. Returns a function that stops listening. */
export function onBack(fn) {
  if (!('CloseWatcher' in window)) return () => {};
  try {
    const w = new CloseWatcher();
    w.onclose = fn;
    return () => { w.onclose = null; w.destroy(); };
  } catch (e) { return () => {}; }
}

/** A bottom sheet. Returns { el, close }. */
export function sheet(content, { label = 'Details', onClose, wide = false } = {}) {
  const root = document.getElementById('sheet-root');
  const scrim = h('div.scrim');
  const box = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label, class: wide ? 'wide' : '' }, h('div.grab', { 'aria-hidden': 'true' }), content);
  const close = () => {
    if (!scrim.isConnected) return;
    unwatch();
    scrim.classList.add('out'); box.classList.add('out');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => { scrim.remove(); box.remove(); onClose?.(); }, reduceMotion() ? 0 : 220);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  scrim.addEventListener('click', close);
  const unwatch = onBack(close);
  sfx('paper');
  document.addEventListener('keydown', onKey);
  root.append(scrim, box);
  requestAnimationFrame(() => box.querySelector('button, [tabindex]')?.focus({ preventScroll: true }));
  return { el: box, close };
}

/** A step-by-step guide shown on case puzzles. steps: [{ text, until? }]. */
export function coach(steps) {
  let i = 0;
  const textEl = h('p.coach-text');
  const countEl = h('span.coach-count');
  const el = h('div.coach', { role: 'note' }, h('div.coach-head', h('span.coach-label', 'Field notes'), countEl), textEl);
  const show = () => {
    const s = steps[i];
    textEl.innerHTML = s.text;
    countEl.textContent = `${i + 1} of ${steps.length}`;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  };
  show();
  return {
    el,
    /** Move on when the bench reports the event the current step waits for. */
    event(name) {
      let moved = false;
      while (i < steps.length - 1 && steps[i].until && (steps[i].until === name || (Array.isArray(steps[i].until) && steps[i].until.includes(name)))) { i++; moved = true; break; }
      if (moved) show();
    },
    step: () => i,
  };
}

/** Bars for letter counts. items: [{ label, value, tone }], tones: '', 'on', 'set', 'ref'. */
export function bars(items, { height = 64, ref = null, labels = true, onPick } = {}) {
  const max = Math.max(...items.map((x) => x.value), ...(ref ? ref.map((x) => x.value) : [])) || 1; // values may be counts or fractions
  const el = h('div.bars', { style: { height: `${height + (labels ? 32 : 0)}px` } });
  items.forEach((x, i) => {
    const col = h(onPick ? 'button.bar-col' : 'div.bar-col', onPick ? { type: 'button', onclick: () => onPick(x, i), 'aria-label': `${x.label}: ${x.value}` } : null);
    const stack = h('div.bar-stack', { style: { height: `${height}px` } });
    if (ref) stack.append(h('span.bar-ref', { style: { height: `${Math.round((height * ref[i].value) / max)}px` } }));
    stack.append(h(`span.bar.${x.tone || 'plain'}`, { style: { height: `${Math.max(2, Math.round((height * x.value) / max))}px` } }));
    col.append(stack);
    if (labels) col.append(x.html ? h('span.bar-label', { html: x.html }) : h('span.bar-label', x.label), h('span.bar-n', x.n ?? ''));
    el.append(col);
  });
  return el;
}

/** A QWERTY keyboard. opts.state(l) → { tone, sub, aria } for each key; extra keys go on the last row. */
export function keyboard(onKey, { state = () => ({}), extra = [] } = {}) {
  const el = h('div.keys');
  const btns = {};
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  rows.forEach((r, ri) => {
    const row = h('div.key-row', { class: ri === 1 ? 'mid' : '' });
    for (const l of r) {
      const b = h('button.key', { type: 'button', onclick: () => { haptic(); sfx('key'); onKey(l); } }, h('span.key-l', l), h('span.key-sub'));
      btns[l] = b;
      row.append(b);
    }
    if (ri === 2) for (const x of extra) {
      row.append(h('button.key.wide', { type: 'button', onclick: () => { haptic(); sfx('key'); x.onclick(); }, 'aria-label': x.label, style: { flexGrow: x.span || 1.5 } }, x.icon ? icon(x.icon) : null, x.text ? h('span.key-w', x.text) : null));
    }
    el.append(row);
  });
  const refresh = () => {
    for (const l of A) {
      const s = state(l) || {};
      const b = btns[l];
      b.className = `key ${s.tone || ''}`;
      b.querySelector('.key-sub').textContent = s.sub || '';
      b.setAttribute('aria-label', s.aria || l);
      b.setAttribute('aria-pressed', s.tone === 'on' ? 'true' : 'false');
    }
  };
  refresh();
  return { el, refresh };
}

/** A − value + control. */
export function stepper({ value, min, max, onChange, label, format = (v) => v, wrap = false }) {
  let v = value;
  const out = h('output.step-val', format(v));
  const set = (nv) => {
    if (wrap) nv = ((nv - min + (max - min + 1)) % (max - min + 1)) + min;
    nv = Math.max(min, Math.min(max, nv));
    if (nv === v) return;
    v = nv; out.textContent = format(v); haptic(6); sfx('tick'); onChange(v);
  };
  const el = h('div.stepper', { role: 'group', 'aria-label': label },
    h('button.step-btn', { type: 'button', 'aria-label': `${label}: less`, onclick: () => set(v - 1) }, icon('left')),
    out,
    h('button.step-btn', { type: 'button', 'aria-label': `${label}: more`, onclick: () => set(v + 1) }, icon('right')));
  return { el, get: () => v, set: (nv) => { v = nv; out.textContent = format(v); } };
}

/** Lay out cipher/plain pairs word by word. words: [[{ c, p, tone, onclick, aria }...], ...] */
export function pairText(words, { big = false, glyph = null } = {}) {
  const el = h('div.pairs', { class: big ? 'big' : '' });
  for (const w of words) {
    const wd = h('span.pword');
    for (const x of w) {
      const tag = x.onclick ? 'button' : 'span';
      const cell = h(`${tag}.pcell`, x.onclick ? { type: 'button', onclick: x.onclick, 'aria-label': x.aria || x.c } : null);
      if (x.tone) cell.classList.add(...x.tone.split(' ').filter(Boolean));
      cell.append(h('span.pp', x.p || '·'));
      const cEl = h('span.pc');
      if (glyph && x.g != null) cEl.innerHTML = glyph(x.g); else cEl.textContent = x.c;
      cell.append(cEl);
      wd.append(cell);
    }
    el.append(wd);
  }
  return el;
}

/** Tiny celebratory sparks for a solve. */
export function sparks(anchor) {
  if (reduceMotion() || !anchor) return;
  const r = anchor.getBoundingClientRect();
  const layer = h('div.sparks', { style: { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` } });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
    const d = 40 + Math.random() * 50;
    layer.append(h('i', { style: { '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px`, animationDelay: `${Math.random() * 80}ms` } }));
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1100);
}

/** One question. Calls done(right) once it's answered; the explanation stays on screen. */
export function question(item, done) {
  const opts = item.o.map((t, i) => ({ t, right: i === 0 })).sort(() => Math.random() - 0.5);
  const why = h('p.q-why', { 'aria-live': 'polite' });
  const btns = opts.map((o) => h('button.btn.q-opt', { type: 'button', onclick: () => {
    btns.forEach((b, i) => { b.disabled = true; if (opts[i].right) b.classList.add('right'); });
    if (!o.right) btns[opts.indexOf(o)].classList.add('miss');
    haptic(o.right ? 12 : 25); sfx(o.right ? 'right' : 'wrong');
    why.append(h('b', o.right ? 'Right. ' : 'Not quite. '), item.why);
    done(o.right);
  } }, o.t));
  return h('div.q', h('p.q-text', item.q), h('div.q-opts', ...btns), why);
}

export { clear };
