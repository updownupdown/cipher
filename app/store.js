// Everything stays on this device, in localStorage, under one key.

const KEY = 'cipher.v1';
const empty = () => ({ v: 1, created: Date.now(), chapters: {}, log: [], daily: {}, used: {}, prefs: {}, saved: {}, debrief: {}, plans: {}, recall: {}, unknown: { n: 0, first: 0 }, vane: { solved: 0, answered: 0, closed: false } });

let data = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return repair(JSON.parse(raw));
  } catch (e) { return empty(); }
}
function repair(d) {
  if (!d || typeof d !== 'object' || typeof d.chapters !== 'object') throw new Error('That file is not a Cipher record.');
  d.log ||= []; d.daily ||= {}; d.used ||= {}; d.prefs ||= {}; d.saved ||= {}; d.debrief ||= {}; d.plans ||= {}; d.recall ||= {};
  d.unknown ||= { n: 0, first: 0 }; d.vane ||= { solved: 0, answered: 0, closed: false };
  return d;
}
let timer = null;
/** Writes are gathered up, so turning a wheel doesn't rewrite the whole record at every click. */
function save() {
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
  for (const f of listeners) f();
}
function flush() {
  clearTimeout(timer); timer = null;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('Could not save', e); }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { if (timer) flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
}

export const store = {
  chapter(id) { return data.chapters[id] || { caseSolved: null, solves: 0, best: null, hints: 0 }; },
  isBroken(id) { return !!data.chapters[id]?.caseSolved; },
  /** Record one solved puzzle. kind: 'case' | 'practice' | 'daily' | 'unknown' | 'vane'. */
  addSolve(ch, { kind, ms, hints = 0, tier = 0, source = null, day = null, late = false }) {
    const c = (data.chapters[ch] ||= { caseSolved: null, solves: 0, best: null, hints: 0 });
    if (kind === 'case' && !c.caseSolved) c.caseSolved = Date.now();
    if (kind !== 'case') c.solves = (c.solves || 0) + 1;
    if (kind !== 'vane' && !hints && ms && (c.best == null || ms < c.best)) c.best = ms;
    c.hints = (c.hints || 0) + hints;
    data.log.push({ t: Date.now(), ch, kind, ms, hints, tier, source });
    if (data.log.length > 2000) data.log = data.log.slice(-2000);
    if (kind === 'daily' && day) data.daily[day] = { ch, ms, hints, t: Date.now(), ...(late ? { late: true } : {}) };
    flush();
  },
  log() { return data.log.slice(); },
  daily(day) { return data.daily[day] || null; },
  dailyAll() { return { ...data.daily }; },
  used(ch) { return (data.used[ch] || []).slice(); },
  markUsed(ch, id) {
    const list = data.used[ch] || [];
    if (!list.includes(id)) list.push(id);
    data.used[ch] = list.slice(-30);
    save();
  },
  /** Best debrief score for a chapter, out of three. */
  debrief(ch) { return data.debrief[ch] || 0; },
  setDebrief(ch, n) { if (n > (data.debrief[ch] || 0)) { data.debrief[ch] = n; save(); } },
  /** The daily dealt for a day, fixed once it has been seen. */
  plan(day) { return data.plans[day] || null; },
  setPlan(day, p) {
    data.plans[day] = p;
    for (const k of Object.keys(data.plans).sort().slice(0, -45)) delete data.plans[k];
    save();
  },
  /** Recall questions, spaced further apart each time you get one right. */
  recall() { return data.recall; },
  setRecall(key, v) { data.recall[key] = v; save(); },
  unknown() { return data.unknown; },
  addUnknown(first) { data.unknown.n++; if (first) data.unknown.first++; save(); },
  vane() { return data.vane; },
  setVane(v) { Object.assign(data.vane, v); save(); },
  /** A puzzle in progress, so leaving and coming back keeps your work. */
  saved(slot) { return data.saved[slot] || null; },
  setSaved(slot, v) { if (v == null) delete data.saved[slot]; else data.saved[slot] = v; save(); },
  pref(k, fallback) { return k in data.prefs ? data.prefs[k] : fallback; },
  setPref(k, v) { data.prefs[k] = v; save(); },
  exportJSON() { return JSON.stringify(data, null, 1); },
  importJSON(text) { data = repair(JSON.parse(text)); flush(); },
  clear() { data = empty(); flush(); },
  created() { return data.created; },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
};
