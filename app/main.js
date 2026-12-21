// Cipher: break the ciphers of history, in the order history broke them.
import { h, clear, seeded, hashStr, dayKey, dayFromKey, addDays, fmtTime, fmtDate, plural, reduceMotion, lettersOnly, groups } from './util.js';
import { CHAPTERS, byId, GRADES, EPILOGUE } from './chapters.js';
import { store } from './store.js';
import { icon, sheet, toast, coach, sparks, haptic } from './kit.js';
import { sourceLine } from './corpus.js';
import { EMBLEM } from './art.js';
import { workshop } from './workshop.js';
const emblem = (id, cls = 'emblem') => h(`span.${cls}`, { html: EMBLEM[id] || '' });

const main = document.getElementById('main');
const tabbar = document.getElementById('tabbar');
const benchRoot = document.getElementById('bench-root');

const benches = {};
async function loadBench(name) {
  if (!benches[name]) benches[name] = await import(`./benches/${name}.js`);
  return benches[name];
}

// ---------- Progress ----------
const isUnlocked = (ch) => ch.n === 1 || store.pref('openAll', false) || store.isBroken(CHAPTERS[ch.n - 2].id);
const current = () => CHAPTERS.find((c) => !store.isBroken(c.id)) || null;
const brokenCount = () => CHAPTERS.filter((c) => store.isBroken(c.id)).length;
function gradesSolved(id) {
  const set = new Set();
  for (const e of store.log()) if (e.ch === id && e.kind !== 'case') set.add(e.tier);
  return set;
}
function streak() {
  let s = 0;
  let d = dayKey();
  const on = (k) => { const r = store.daily(k); return r && !r.late; };
  if (!on(d)) d = addDays(d, -1);
  while (on(d)) { s++; d = addDays(d, -1); }
  return s;
}
function bestStreak() {
  const all = store.dailyAll();
  const days = Object.keys(all).filter((k) => !all[k].late).sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}

// ---------- Daily ----------
function dailyPlan(day = dayKey()) {
  const saved = store.pref('dailyPlan', null);
  if (saved && saved.day === day && byId[saved.ch]) return saved;
  const pool = CHAPTERS.filter((c) => store.isBroken(c.id));
  const cur = current();
  if (cur && !pool.includes(cur)) pool.push(cur);
  if (pool.length < 2) pool.push(CHAPTERS[1]);
  const rng = seeded(hashStr(`daily-${day}`));
  const ch = pool[Math.floor(rng() * pool.length)];
  const plan = { day, ch: ch.id, grade: store.isBroken(ch.id) ? 1 : 0, seed: hashStr(`daily-${day}-${ch.id}`) };
  if (day === dayKey()) store.setPref('dailyPlan', plan);
  return plan;
}

// ---------- Routing ----------
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
let cleanup = null;
export function go(hash, replace = false) {
  if (replace) history.replaceState(null, '', hash); else history.pushState(null, '', hash);
  render();
}
window.addEventListener('popstate', render);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/"]');
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

function render() {
  const hash = location.hash || '#/';
  cleanup?.(); cleanup = null;
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { fn(...m.slice(1)); return; }
  }
  go('#/', true);
}

function setTab(name) {
  tabbar.hidden = !name;
  for (const b of tabbar.querySelectorAll('a')) b.setAttribute('aria-current', b.dataset.tab === name ? 'page' : 'false');
}
function page(tab, ...kids) {
  benchRoot.hidden = true; clear(benchRoot);
  main.hidden = false;
  setTab(tab);
  clear(main).append(h('div.wrap.page-in', ...kids));
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

tabbar.append(
  h('a.tab', { href: '#/', dataset: { tab: 'chamber' } }, icon('chamber'), h('span', 'Chamber')),
  h('a.tab', { href: '#/daily', dataset: { tab: 'daily' } }, icon('daily'), h('span', 'Daily')),
  h('a.tab', { href: '#/workshop', dataset: { tab: 'workshop' } }, icon('workshop'), h('span', 'Workshop')),
  h('a.tab', { href: '#/record', dataset: { tab: 'record' } }, icon('record'), h('span', 'Record')),
);

function gradeStat(id, gr) {
  const runs = store.log().filter((e) => e.ch === id && e.kind === 'practice' && e.tier === gr);
  if (!runs.length) return null;
  const clean = runs.filter((e) => !e.hints).map((e) => e.ms);
  return h('span.grade-stat', `${runs.length} solved${clean.length ? ` · best ${fmtTime(Math.min(...clean))}` : ''}`);
}

// ---------- Chamber (home) ----------
function dailyCard() {
  const plan = dailyPlan();
  const ch = byId[plan.ch];
  const done = store.daily(plan.day);
  const preview = dailyPreview(plan);
  return h('a.intercept', { href: '#/play/daily', 'aria-label': `Today’s intercept: ${ch.title}${done ? ', broken' : ''}` },
    h('div.ic-top', h('span', 'Today’s intercept'), h('span', fmtDate(Date.now(), { month: 'short', day: 'numeric' }))),
    h('div.ic-text', preview, done ? null : h('span.blink', '_')),
    h('div.ic-foot',
      h('span.ic-meta', `${ch.title} · Grade ${GRADES[plan.grade]}`),
      done ? h('span.ic-done', icon('check'), fmtTime(done.ms)) : h('span.btn.light.sm', 'Break it')));
}
function dailyPreview(plan) {
  const mod = benches[byId[plan.ch].bench];
  if (!mod) {
    loadBench(byId[plan.ch].bench).then(() => { if (['', '#/', '#/daily'].includes(location.hash)) render(); });
    return '···· ···· ····';
  }
  try { return previewOf(mod.make(seeded(plan.seed), plan.grade, { used: [] }), mod); } catch (e) { return '···· ···· ····'; }
}
function previewOf(pz, mod) {
  if (pz.tokens && mod?.glyphSvg) return h('span.ic-glyphs', { html: pz.tokens.flat().slice(0, 22).map((t) => mod.glyphSvg(t.g)).join('') });
  let s = '';
  if (pz.cipherDisplay) s = pz.cipherDisplay;
  else if (pz.cipher && typeof pz.cipher === 'string') s = groups(pz.cipher, 5);
  else if (pz.cols) s = groups(pz.cols.join(''), 5);
  else if (pz.c1) s = pz.c1.slice(0, 30).map((n) => String(n).padStart(2, '0')).join(' ');
  else if (pz.msg) s = pz.msg.slice(0, 6).map((w) => pz.book[w]).join(' ');
  return s.slice(0, 34);
}

route(/^#\/$/, () => {
  const cur = current();
  const total = CHAPTERS.length;
  const timeline = h('ol.timeline', { 'aria-label': 'Chapters' });
  for (const c of CHAPTERS) {
    const broken = store.isBroken(c.id);
    const open = isUnlocked(c);
    const g = gradesSolved(c.id);
    const st = broken ? 'done' : open ? 'now' : 'locked';
    timeline.append(h('li', h(open ? 'a.tl-row' : 'button.tl-row', open ? { href: `#/chapter/${c.id}` } : { type: 'button', onclick: () => toast(`Break ${byId[CHAPTERS[c.n - 2].id].title} first.`) },
      h('span.tl-dot', { class: st }),
      h('span.tl-body',
        h('span.tl-top', h('span.tl-year', c.year), h('span.tl-status', { class: st }, broken ? 'Broken' : open ? 'Open' : 'Locked')),
        h('span.tl-title', c.title),
        h('span.tl-sub', open ? c.short : c.place),
        broken ? h('span.tl-grades', { 'aria-label': `${g.size} of 3 grades solved` }, ...[0, 1, 2].map((i) => h('i', { class: g.has(i) ? 'on' : '' }))) : null),
      open ? emblem(c.id, 'tl-emblem') : icon('lock', 'ic lockic'))));
  }
  const epi = brokenCount() === total;
  timeline.append(h('li', h(epi ? 'a.tl-row' : 'div.tl-row', epi ? { href: '#/epilogue' } : { class: 'dim' }, h('span.tl-dot', { class: epi ? 'done' : 'locked' }), h('span.tl-body', h('span.tl-top', h('span.tl-year', EPILOGUE.year)), h('span.tl-title', 'Epilogue: ' + EPILOGUE.title), h('span.tl-sub', epi ? 'Public keys' : 'After the last chapter')), epi ? icon('chev', 'ic chev') : null)));

  page('chamber',
    h('header.page-head', h('div.head-row', h('div.brand', icon('lock'), h('span', 'Cipher')), h('span.small.mute', `${brokenCount()} of ${total} broken`))),
    dailyCard(),
    cur ? h('a.continue', { href: `#/chapter/${cur.id}` },
      emblem(cur.id, 'cont-emblem'),
      h('span.eyebrow.accent', store.isBroken(cur.id) ? 'Continue' : cur.n === 1 ? 'Start here' : 'Next case'),
      h('span.cont-title', cur.title),
      h('span.cont-sub', `${cur.year} · ${cur.place} · ${cur.short}`),
      h('span.cont-go', cur.n === 1 && !store.log().length ? 'Open the first case' : 'Open the case', icon('chev'))) : null,
    h('section.section', h('h2.eyebrow', 'The history, in order'), timeline),
  );
  scramble(main.querySelector('.ic-text'));
});

/** Once a session, let the daily intercept's letters settle into place. */
function scramble(el) {
  let seen = true;
  try { seen = !!sessionStorage.getItem('cipher-scrambled'); sessionStorage.setItem('cipher-scrambled', '1'); } catch (e) { /* private mode */ }
  if (!el || reduceMotion() || seen) return;
  const node = el.firstChild;
  if (!node || node.nodeType !== 3 || node.textContent.startsWith('·')) return;
  const final = node.textContent;
  const t0 = performance.now();
  const dur = 700;
  const step = () => {
    const p = Math.min(1, (performance.now() - t0) / dur);
    const fixed = Math.floor(p * final.length);
    node.textContent = [...final].map((c, i) => (i < fixed || c === ' ' ? c : String.fromCharCode(65 + Math.floor(Math.random() * 26)))).join('');
    if (p < 1) requestAnimationFrame(step);
  };
  step();
}

// ---------- Chapter ----------
route(/^#\/chapter\/(\w+)$/, (id) => {
  const c = byId[id];
  if (!c) return go('#/', true);
  if (!isUnlocked(c)) { toast('That chapter is still locked.'); return go('#/', true); }
  const st = store.chapter(id);
  const broken = !!st.caseSolved;
  const g = gradesSolved(id);
  const next = CHAPTERS[c.n];
  const practice = broken || store.pref('openAll', false) ? h('section.card.pad.stack-sm',
    h('div.head-row', h('h2.card-title', 'Fresh intercepts'), h('span.small.mute', plural(st.solves || 0, 'solve'))),
    h('p.small.mute', 'Endless new messages with random keys. Each grade is harder.'),
    ...[0, 1, 2].map((gr) => {
      const saved = store.saved(`${id}:p${gr}`);
      return h('a.grade-row', { href: `#/play/${id}/practice/${gr}` },
        h('span.grade-n', { class: g.has(gr) ? 'on' : '' }, GRADES[gr]),
        h('span.grade-body', h('span.grade-t', `Grade ${GRADES[gr]}`, gradeStat(id, gr)), h('span.grade-d', c.grades[gr])),
        h('span.grade-go', saved ? 'Resume' : 'Start', icon('chev')));
    }),
    st.best != null ? h('p.small.mute', icon('clock', 'ic inline'), ` Best clean solve: ${fmtTime(st.best)}`) : null) : null;

  page(null,
    h('header.page-head', h('a.back', { href: '#/' }, icon('back'), 'Chamber')),
    h('div.ch-hero', h('div.ch-hero-t', h('span.eyebrow.accent', `Chapter ${c.n} · ${c.year} · ${c.place}`), h('h1.title', c.title)), emblem(c.id, 'hero-emblem')),
    h('div.story', ...c.story.map((p) => h('p', p))),
    h('section.card.tool-card', h('span.eyebrow', 'Your tool'), h('h2.card-title', c.tool), h('p.small', c.toolText)),
    h('section.card.case-card', { class: broken ? 'broken' : '' },
      h('div.head-row', h('span.eyebrow', broken ? 'The case · broken' : 'The case'), broken ? h('span.small.good', icon('check', 'ic inline'), fmtDate(st.caseSolved)) : null),
      h('p', c.caseIntro),
      h('a.btn.wide', { href: `#/play/${id}/case`, class: broken ? '' : 'primary' }, broken ? 'Read it again' : store.saved(`${id}:case`) ? 'Resume the case' : 'Open the case')),
    practice,
    broken ? h('section.after', h('span.eyebrow', 'What happened next'), h('p', c.after)) : null,
    broken && next ? h('a.next-ch', { href: `#/chapter/${next.id}` }, h('span.small.mute', `Chapter ${next.n} · ${next.year}`), h('span.next-t', next.title), icon('chev')) : null,
    broken && !next ? h('a.next-ch', { href: '#/epilogue' }, h('span.small.mute', 'Epilogue'), h('span.next-t', EPILOGUE.title), icon('chev')) : null,
  );
});

route(/^#\/epilogue$/, () => {
  page(null,
    h('header.page-head', h('a.back', { href: '#/' }, icon('back'), 'Chamber')),
    h('div.ch-hero', h('span.eyebrow.accent', `Epilogue · ${EPILOGUE.year}`), h('h1.title', EPILOGUE.title)),
    h('div.story', ...EPILOGUE.paragraphs.map((p) => h('p', p))),
    h('section.card.pad', h('p', 'Every chapter stays open for fresh intercepts, and the daily intercept draws from all of them.'), h('a.btn.wide.primary', { href: '#/daily' }, 'Today’s intercept')));
});

// ---------- Bench ----------
route(/^#\/play\/(\w+)\/(case|practice)(?:\/(\d))?$/, (id, kind, gr) => playScreen({ id, kind, grade: kind === 'case' ? 0 : +gr }));
route(/^#\/play\/daily$/, () => { const p = dailyPlan(); playScreen({ id: p.ch, kind: 'daily', grade: p.grade, seed: p.seed, day: p.day }); });
route(/^#\/play\/daily\/(\d{4}-\d{2}-\d{2})$/, (day) => { if (day >= dayKey()) return go('#/play/daily', true); const p = dailyPlan(day); playScreen({ id: p.ch, kind: 'daily', grade: p.grade, seed: p.seed, day: p.day }); });

async function playScreen({ id, kind, grade, seed, day }) {
  const c = byId[id];
  if (!c || (kind !== 'daily' && !isUnlocked(c)) || (kind === 'practice' && !store.isBroken(id) && !store.pref('openAll', false))) return go('#/', true);
  const mod = await loadBench(c.bench);
  const slot = kind === 'daily' ? `daily:${day}` : kind === 'case' ? `${id}:case` : `${id}:p${grade}`;
  const savedSlot = store.saved(slot);
  const fresh = (forceNew) => {
    if (kind === 'case') return mod.makeCase(seeded(hashStr(`case-${id}`)));
    if (kind === 'daily') return mod.make(seeded(seed), grade, { used: [] });
    return mod.make(seeded((Date.now() ^ hashStr(id + forceNew)) >>> 0), grade, { used: store.used(id) });
  };
  let pz = savedSlot?.pz || fresh('');
  let state = savedSlot?.state || null;
  let elapsed = savedSlot?.elapsed || 0;
  let hints = savedSlot?.hints || 0;
  const replay = kind === 'daily' && !!store.daily(day);
  if (replay) { toast('Today’s intercept is already broken. Here it is again.'); state = null; elapsed = 0; hints = 0; }

  main.hidden = true; setTab(null);
  benchRoot.hidden = false;
  clear(benchRoot);

  let inst = null;
  let solvedFlag = false;
  let t0 = performance.now();
  let tickT = null;
  const timeEl = h('span.timer', { 'aria-label': 'Time' }, fmtTime(elapsed));
  const hintBtn = h('button.icon-btn', { type: 'button', 'aria-label': 'Hint', onclick: doHint }, icon('hint'), h('span.hint-n'));
  const title = kind === 'case' ? 'The case' : kind === 'daily' ? (day === dayKey() ? 'Today’s intercept' : `Intercept of ${fmtDate(dayFromKey(day))}`) : `Grade ${GRADES[grade]}`;
  const back = () => (kind === 'daily' ? '#/daily' : `#/chapter/${id}`);
  const bar = h('header.bench-bar',
    h('a.icon-btn', { href: back(), 'aria-label': 'Close' }, icon('close')),
    h('div.bench-title', h('span.bt-ch', `${c.n} · ${c.title}`), h('span.bt-kind', title)),
    store.pref('timer', true) ? timeEl : h('span'),
    hintBtn,
    h('button.icon-btn', { type: 'button', 'aria-label': 'More', onclick: more }, icon('more')));
  const body = h('div.bench-body');
  let coachEl = null;
  if (kind === 'case' && mod.coachSteps && !store.isBroken(id)) { coachEl = coach(mod.coachSteps); }
  const intro = kind === 'case' ? h('p.bench-intro', c.caseIntro) : null;
  benchRoot.append(bar, h('div.bench-scroll', { class: mod.layout === 'fill' ? 'fill' : '' }, intro, coachEl?.el, body));
  updateHint();

  const tick = () => { timeEl.textContent = fmtTime(now()); };
  const now = () => elapsed + (document.hidden || solvedFlag ? 0 : performance.now() - t0);
  const onVis = () => { if (document.hidden) { elapsed += performance.now() - t0; persist(); } else t0 = performance.now(); };
  document.addEventListener('visibilitychange', onVis);
  tickT = setInterval(tick, 1000);

  function persist() {
    if (solvedFlag) return;
    store.setSaved(slot, { pz, state, elapsed: now(), hints });
  }
  function updateHint() { hintBtn.querySelector('.hint-n').textContent = hints ? hints : ''; }

  const api = {
    solved(extra = {}) {
      if (solvedFlag) return;
      const ms = now();
      solvedFlag = true;
      clearInterval(tickT);
      store.setSaved(slot, null);
      const wasBroken = store.isBroken(id);
      if (!replay) store.addSolve(id, { kind, ms, hints, tier: grade, source: pz.source?.id, day, late: kind === 'daily' && day !== dayKey() });
      if (pz.source?.id && !pz.source.invented) store.markUsed(id, pz.source.id);
      haptic(30);
      reveal({ c, pz, ms, hints, kind, grade, unlocked: kind === 'case' && !wasBroken ? CHAPTERS[c.n] : null, extra, day, keyLine: mod.keyLine?.(pz) });
    },
    event(name) { coachEl?.event(name); },
    save(s) { state = s; persist(); },
  };

  function mountPz() {
    clear(body);
    inst?.destroy?.();
    inst = mod.mount(body, pz, api, state);
    persist();
  }
  function doHint() {
    if (solvedFlag || !inst?.hint) return;
    const msg = inst.hint(hints);
    if (msg) { hints++; updateHint(); toast(msg); persist(); }
  }
  function more() {
    const s = sheet(h('div.menu',
      h('h2.sheet-title', c.title),
      kind === 'practice' ? h('button.menu-row', { type: 'button', onclick: () => { s.close(); pz = fresh(String(Math.random())); state = null; elapsed = 0; hints = 0; t0 = performance.now(); updateHint(); mountPz(); } }, 'New intercept') : null,
      h('button.menu-row', { type: 'button', onclick: () => { s.close(); state = null; elapsed = 0; hints = 0; t0 = performance.now(); updateHint(); mountPz(); } }, 'Start this one again'),
      h('button.menu-row', { type: 'button', onclick: () => { s.close(); showTips(c); } }, 'How to break it'),
      h('button.menu-row', { type: 'button', onclick: () => { s.close(); go(`#/chapter/${id}`); } }, 'Read the chapter'),
      h('button.menu-row.danger', { type: 'button', onclick: () => { s.close(); giveUp(); } }, 'Show the answer')), { label: 'Puzzle menu' });
  }
  function giveUp() {
    inst?.reveal?.();
    solvedFlag = true; clearInterval(tickT);
    store.setSaved(slot, null);
    setTimeout(() => reveal({ c, pz, ms: now(), hints, kind, grade, gaveUp: true, day, keyLine: mod.keyLine?.(pz) }), 500);
  }

  mountPz();
  cleanup = () => { clearInterval(tickT); document.removeEventListener('visibilitychange', onVis); if (!solvedFlag) { elapsed = now(); persist(); } inst?.destroy?.(); };
}

function showTips(c) {
  sheet(h('div', h('span.eyebrow.accent', c.tool), h('h2.sheet-title', 'How to break it'), h('p.small.mute', c.toolText), h('ol.tips', ...(c.tips || []).map((t) => h('li', t)))), { label: 'How to break it' });
}

// ---------- The reveal ----------
function displayText(pz) {
  const t = pz.source?.text || '';
  if (pz.source?.translation) return t;
  return t;
}
function reveal({ c, pz, ms, hints, kind, grade, unlocked, gaveUp, extra, day, keyLine }) {
  document.getElementById('toast')?.classList.remove('show');
  const text = displayText(pz);
  const textEl = h('p.rv-text');
  const stamp = h('div.stamp', { class: gaveUp ? 'given' : '' }, gaveUp ? 'Answer' : 'Broken');
  const next = kind === 'practice' ? h('button.btn.primary.wide', { type: 'button', onclick: () => { close(); go(`#/play/${c.id}/practice/${grade}`, true); } }, 'Next intercept')
    : kind === 'case' && unlocked ? h('a.btn.primary.wide', { href: `#/chapter/${unlocked.id}`, onclick: () => close() }, `Chapter ${unlocked.n}: ${unlocked.title}`)
      : kind === 'case' ? h('a.btn.primary.wide', { href: `#/chapter/${c.id}`, onclick: () => close() }, 'Back to the chapter')
        : h('a.btn.primary.wide', { href: '#/daily', onclick: () => close() }, 'Done');
  const box = h('div.reveal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': gaveUp ? 'The answer' : 'Broken' },
    h('div.rv-card',
      h('div.rv-top', stamp, emblem(c.id, 'rv-emblem')),
      h('span.eyebrow', `${c.title}${kind === 'daily' ? ' · Daily' : kind === 'practice' ? ` · Grade ${GRADES[grade]}` : ' · The case'}`),
      textEl,
      pz.source?.translation ? h('p.rv-trans', pz.source.translation) : null,
      h('p.rv-src', sourceLine(pz.source)),
      keyLine ? h('p.rv-key', icon('lock', 'ic inline'), ' ', keyLine) : null,
      h('div.rv-stats',
        h('span.rv-stat', icon('clock'), fmtTime(ms)),
        h('span.rv-stat', icon('hint'), hints ? plural(hints, 'hint') : 'No hints'),
        kind === 'daily' && !gaveUp ? h('span.rv-stat', icon('flame'), `${streak()} day streak`) : null),
      kind === 'case' && !gaveUp ? h('div.rv-after', h('span.eyebrow', 'What happened next'), h('p', c.after)) : null,
      unlocked ? h('div.rv-unlock', icon('unlock'), h('span', `Unlocked: chapter ${unlocked.n}, ${unlocked.title}`)) : null,
      kind === 'case' && unlocked == null && !gaveUp && !CHAPTERS[c.n] ? h('div.rv-unlock', icon('unlock'), h('span', 'Every chapter broken. The epilogue is open.')) : null,
      h('div.rv-actions', next, kind !== 'daily' ? h('a.btn.wide.ghost', { href: kind === 'case' ? '#/' : `#/chapter/${c.id}`, onclick: () => close() }, kind === 'case' ? 'Chamber' : 'Back to the chapter') : null)));
  const scrim = h('div.scrim.reveal-scrim');
  document.body.append(scrim, box);
  const close = () => { box.remove(); scrim.remove(); };
  cleanupReveal = close;
  // Type the plaintext out.
  if (reduceMotion()) textEl.textContent = text;
  else {
    let i = 0;
    const step = () => { i = Math.min(text.length, i + Math.max(1, Math.round(text.length / 60))); textEl.textContent = text.slice(0, i); if (i < text.length && box.isConnected) setTimeout(step, 16); };
    setTimeout(step, 380);
  }
  if (!gaveUp) setTimeout(() => sparks(stamp), 260);
  box.querySelector('.btn')?.focus({ preventScroll: true });
}
let cleanupReveal = null;
window.addEventListener('popstate', () => { cleanupReveal?.(); cleanupReveal = null; });

// ---------- Daily ----------
route(/^#\/daily$/, () => {
  const plan = dailyPlan();
  const ch = byId[plan.ch];
  const done = store.daily(plan.day);
  const cal = h('div.cal', { role: 'grid', 'aria-label': 'Last five weeks' });
  const today = new Date();
  for (const d of ['M', 'T', 'W', 'T', 'F', 'S', 'S']) cal.append(h('span.cal-h', d));
  const first = new Date(today); first.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 28);
  for (let i = 0; i < 35; i++) {
    const d = new Date(first); d.setDate(first.getDate() + i);
    const k = dayKey(d);
    const r = store.daily(k);
    const future = d > today;
    const past = !future && k !== plan.day && !r;
    cal.append(h(past ? 'a.cal-d' : 'span.cal-d', { href: past ? `#/play/daily/${k}` : null, class: [r ? (r.late ? 'on late' : 'on') : '', k === plan.day ? 'today' : '', future ? 'future' : '', past ? 'open' : ''].join(' '), title: r ? `${fmtDate(d)}: ${byId[r.ch]?.title} in ${fmtTime(r.ms)}` : fmtDate(d), 'aria-label': past ? `Play the intercept of ${fmtDate(d)}` : null }, d.getDate()));
  }
  const s = streak();
  page('daily',
    h('header.page-head', h('h1.title', 'Daily intercept'), h('p.lede', 'One message a day, from the chapters you’ve opened. Same intercept all day; a new one at midnight.')),
    dailyCard(),
    h('div.stat-row',
      h('div.stat', h('span.stat-n', s), h('span.stat-l', s === 1 ? 'day streak' : 'day streak')),
      h('div.stat', h('span.stat-n', bestStreak()), h('span.stat-l', 'best streak')),
      h('div.stat', h('span.stat-n', Object.keys(store.dailyAll()).length), h('span.stat-l', 'dailies broken'))),
    h('section.card.pad', h('div.head-row', h('h2.eyebrow', 'Last five weeks'), done ? h('span.small.good', 'Today: done') : h('span.small.mute', `Today: ${ch.title}`)), cal,
      h('p.small.mute.cal-note', 'Tap a missed day to play it. Late solves fill the day in lightly and don’t count toward a streak.')),
  );
});

// ---------- Workshop ----------
route(/^#\/workshop$/, () => {
  const body = h('div.ws');
  page('workshop', h('header.page-head', h('h1.title', 'Workshop'), h('p.lede', 'Encipher your own messages with any of the chapters’ ciphers, or paste a ciphertext and study it.')), body);
  workshop(body);
});

// ---------- Record ----------
route(/^#\/record$/, () => {
  const log = store.log();
  const solves = log.filter((e) => e.kind !== 'case').length;
  const total = log.reduce((s, e) => s + (e.ms || 0), 0);
  const rows = CHAPTERS.map((c) => {
    const st = store.chapter(c.id);
    const g = gradesSolved(c.id);
    const open = isUnlocked(c);
    return h(open ? 'a.rec-row' : 'div.rec-row', open ? { href: `#/chapter/${c.id}` } : { class: 'dim' },
      h('span.rec-n', c.n),
      h('span.rec-body', h('span.rec-t', c.title), h('span.rec-s', st.caseSolved ? `${plural(st.solves || 0, 'intercept')}${st.best ? ` · best ${fmtTime(st.best)}` : ''}` : open ? 'Case open' : 'Locked')),
      h('span.tl-grades', ...[0, 1, 2].map((i) => h('i', { class: g.has(i) ? 'on' : '' }))));
  });
  const recent = log.slice(-8).reverse().map((e) => h('li.recent', h('span.rc-t', `${byId[e.ch]?.title || e.ch}`), h('span.rc-k', e.kind === 'case' ? 'Case' : e.kind === 'daily' ? 'Daily' : `Grade ${GRADES[e.tier]}`), h('span.rc-m', fmtTime(e.ms)), h('span.rc-d', fmtDate(e.t))));
  const toggle = (key, label, sub, def) => {
    const input = h('input', { type: 'checkbox', role: 'switch', checked: store.pref(key, def) || null, onchange: (e) => { store.setPref(key, e.target.checked); } });
    return h('label.set-row', h('span.set-body', h('span.set-t', label), h('span.set-s', sub)), h('span.switch', input, h('i')));
  };
  page('record',
    h('header.page-head', h('h1.title', 'Record')),
    h('div.stat-row',
      h('div.stat', h('span.stat-n', `${brokenCount()}/${CHAPTERS.length}`), h('span.stat-l', 'chapters broken')),
      h('div.stat', h('span.stat-n', solves), h('span.stat-l', 'intercepts')),
      h('div.stat', h('span.stat-n', fmtTime(total)), h('span.stat-l', 'at the bench'))),
    h('section.section', h('div.head-row.sec-head', h('h2.eyebrow', 'Seals'), h('span.small.mute', `${sealCount()} of ${CHAPTERS.length * 5}`)), sealGrid()),
    h('section.section', h('h2.eyebrow', 'Chapters'), h('div.card.list', ...rows)),
    recent.length ? h('section.section', h('h2.eyebrow', 'Recent'), h('ul.card.list.recents', ...recent)) : null,
    h('section.section', h('h2.eyebrow', 'Settings'), h('div.card.list',
      themeRow(),
      toggle('haptics', 'Vibration', 'A light tap on key presses and solves', true),
      toggle('timer', 'Show the timer', 'Times are recorded either way', true),
      toggle('openAll', 'Open every chapter', 'Skip ahead without breaking the cases in order', false))),
    h('section.section', h('h2.eyebrow', 'Your data'), h('div.card.pad.stack-sm',
      h('p.small.mute', 'Everything stays on this device. Export a copy to keep it safe or move it to another phone.'),
      h('div.btn-row',
        h('button.btn', { type: 'button', onclick: exportData }, 'Export'),
        h('button.btn', { type: 'button', onclick: importData }, 'Import'),
        h('button.btn.danger', { type: 'button', onclick: resetData }, 'Reset')))),
    h('section.section.about', h('h2.eyebrow', 'About'), h('div.card.pad.stack-sm',
      h('p.small', 'Cipher retells real episodes from the history of codebreaking. Texts are public-domain passages or invented dispatches, and each is labelled. Its tools are simplified where noted.'),
      h('p.small.mute', 'Fonts: Outfit and IBM Plex Mono, under the SIL Open Font License. Works offline once installed.'))),
  );
});

const SEALS = ['Case', 'I', 'II', 'III', 'Clean'];
function seals(id) {
  const g = gradesSolved(id);
  const clean = store.log().some((e) => e.ch === id && e.kind === 'practice' && e.tier === 2 && !e.hints);
  return [store.isBroken(id), g.has(0), g.has(1), g.has(2), clean];
}
const sealCount = () => CHAPTERS.reduce((n, c) => n + seals(c.id).filter(Boolean).length, 0);
function sealGrid() {
  return h('div.card.pad.seals',
    h('div.seal-row.head', h('span'), ...SEALS.map((x) => h('span.seal-h', x))),
    ...CHAPTERS.map((c) => h('div.seal-row', h('span.seal-ch', emblem(c.id, 'seal-emb'), h('span', c.title)), ...seals(c.id).map((on, i) => h('span.seal', { class: on ? 'on' : '', 'aria-label': `${c.title}: ${SEALS[i]} ${on ? 'earned' : 'not yet'}` }, on ? icon('check') : '')))),
    h('p.small.mute', 'Case: broken the historical case. I, II, III: solved a fresh intercept at that grade. Clean: grade III with no hints.'));
}
function applyTheme() {
  const t = store.pref('theme', 'system');
  document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151413' : '#F4F2ED');
}
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
function themeRow() {
  const cur = store.pref('theme', 'system');
  const seg = h('div.seg.small.theme-seg', ...[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => h('button.seg-btn', { type: 'button', 'aria-selected': cur === v ? 'true' : 'false', onclick: () => { store.setPref('theme', v); applyTheme(); render(); } }, l)));
  return h('div.set-row', h('span.set-body', h('span.set-t', 'Appearance'), h('span.set-s', 'Auto follows your phone')), seg);
}

function exportData() {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `cipher-record-${dayKey()}.json` });
  document.body.append(a); a.click(); a.remove();
  toast('Exported.');
}
function importData() {
  const input = h('input', { type: 'file', accept: 'application/json,.json', onchange: async () => {
    const f = input.files[0];
    if (!f) return;
    try { store.importJSON(await f.text()); toast('Imported.'); render(); } catch (e) { toast(e.message || 'That file could not be read.'); }
  } });
  input.click();
}
function resetData() {
  const s = sheet(h('div', h('h2.sheet-title', 'Reset everything?'), h('p.small', 'This clears every chapter, solve and daily on this device. It can’t be undone unless you exported a copy.'),
    h('div.btn-row', h('button.btn', { type: 'button', onclick: () => s.close() }, 'Keep it'), h('button.btn.danger', { type: 'button', onclick: () => { store.clear(); s.close(); toast('Reset.'); go('#/', true); } }, 'Reset'))), { label: 'Reset' });
}

// ---------- Start ----------
applyTheme();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
export { lettersOnly };
