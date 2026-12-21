// Everything stays on this device, in localStorage, under one key.

const KEY = 'cipher.v1';
const empty = () => ({ v: 1, created: Date.now(), chapters: {}, log: [], daily: {}, used: {}, prefs: {}, saved: {} });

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
  d.log ||= []; d.daily ||= {}; d.used ||= {}; d.prefs ||= {}; d.saved ||= {};
  return d;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('Could not save', e); }
  for (const f of listeners) f();
}

export const store = {
  chapter(id) { return data.chapters[id] || { caseSolved: null, solves: 0, best: null, hints: 0 }; },
  isBroken(id) { return !!data.chapters[id]?.caseSolved; },
  /** Record one solved puzzle. kind: 'case' | 'practice' | 'daily'. */
  addSolve(ch, { kind, ms, hints = 0, tier = 0, source = null, day = null, late = false }) {
    const c = (data.chapters[ch] ||= { caseSolved: null, solves: 0, best: null, hints: 0 });
    if (kind === 'case' && !c.caseSolved) c.caseSolved = Date.now();
    if (kind !== 'case') c.solves = (c.solves || 0) + 1;
    if (!hints && ms && (c.best == null || ms < c.best)) c.best = ms;
    c.hints = (c.hints || 0) + hints;
    data.log.push({ t: Date.now(), ch, kind, ms, hints, tier, source });
    if (data.log.length > 2000) data.log = data.log.slice(-2000);
    if (kind === 'daily' && day) data.daily[day] = { ch, ms, hints, t: Date.now(), ...(late ? { late: true } : {}) };
    save();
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
  /** A puzzle in progress, so leaving and coming back keeps your work. */
  saved(slot) { return data.saved[slot] || null; },
  setSaved(slot, v) { if (v == null) delete data.saved[slot]; else data.saved[slot] = v; save(); },
  pref(k, fallback) { return k in data.prefs ? data.prefs[k] : fallback; },
  setPref(k, v) { data.prefs[k] = v; save(); },
  exportJSON() { return JSON.stringify(data, null, 1); },
  importJSON(text) { data = repair(JSON.parse(text)); save(); },
  clear() { data = empty(); save(); },
  created() { return data.created; },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
};
