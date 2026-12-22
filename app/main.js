// Cipher: break the ciphers of history, in the order history broke them.
import { h, clear, seeded, hashStr, dayKey, dayFromKey, addDays, fmtTime, fmtDate, plural, reduceMotion, lettersOnly, groups } from './util.js';
import { CHAPTERS, byId, GRADES, EPILOGUE } from './chapters.js';
import { store } from './store.js';
import { icon, sheet, toast, coach, sparks, haptic, question } from './kit.js';
import { sfx } from './sound.js';
import { SCENE } from './scenes.js';
import { tryIt } from './tryit.js';
import { glyphSvg } from './benches/nomenclator.js';
import { DEBRIEF, rankFor } from './debrief.js';
import { sourceLine } from './corpus.js';
import { EMBLEM } from './art.js';
import { namingDesk, isClear, poolOf, UNKNOWN_GRADE } from './unknown.js';
import { PARTS, SUSPECTS, THIEF, ENDING } from './vane.js';
import { workshop } from './workshop.js';
const emblem = (id, cls = 'emblem') => h(`span.${cls}`, { html: EMBLEM[id] || '' });

const sceneArt = (id, cls = '') => h('div.scene', { class: cls, html: SCENE[id]?.svg || '' });
/** Colour the whole page for a chapter's era; null goes back to the house oxblood. */
const setEra = (id) => { if (id) document.documentElement.dataset.era = id; else delete document.documentElement.dataset.era; };

const main = document.getElementById('main');
const tabbar = document.getElementById('tabbar');
const benchRoot = document.getElementById('bench-root');

const benches = {};
async function loadBench(name) {
  if (!benches[name]) benches[name] = await import(`./benches/${name}.js`);
  return benches[name];
}

// ---------- Progress ----------
const isUnlocked = (ch) => {
  if (ch.n === 1 || store.pref('openAll', false) || store.isBroken(ch.id)) return true;
  const prev = CHAPTERS[ch.n - 2];
  // A chapter added later never locks what was already open behind it.
  return store.isBroken(prev.id) || (!!prev.added && store.isBroken(CHAPTERS[ch.n - 3].id));
};
const current = () => CHAPTERS.find((c) => !store.isBroken(c.id)) || null;
const brokenCount = () => CHAPTERS.filter((c) => store.isBroken(c.id)).length;
function gradesSolved(id) {
  const set = new Set();
  for (const e of store.log()) if (e.ch === id && e.kind !== 'case' && e.kind !== 'vane') set.add(e.tier);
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
/** Today's puzzle: a chapter you haven't touched for a while, at a grade that follows how far you've got with it. */
function dailyPlan(day = dayKey()) {
  const kept = store.plan(day);
  if (kept && byId[kept.ch]) return kept;
  const old = store.pref('dailyPlan', null); // dealt before plans were kept by day
  const plan = old?.day === day && byId[old.ch] ? old : dealDaily(day);
  store.setPlan(day, plan);
  return plan;
}
function dealDaily(day) {
  const rng = seeded(hashStr(`daily-${day}`));
  const pool = CHAPTERS.filter((c) => store.isBroken(c.id));
  const broken = pool.length;
  const cur = current();
  if (cur && !pool.includes(cur)) pool.push(cur);
  if (pool.length < 2) pool.push(CHAPTERS[1]);
  const last = {};
  for (const e of store.log()) last[e.ch] = Math.max(last[e.ch] || 0, e.t);
  const stale = pool.slice().sort((a, b) => (last[a.id] || 0) - (last[b.id] || 0) || a.n - b.n).slice(0, 3);
  const ch = stale[Math.floor(rng() * stale.length)].id;
  const g = gradesSolved(ch);
  const mystery = broken >= 4 && store.isBroken(ch) && rng() < 1 / 3;
  const grade = mystery ? UNKNOWN_GRADE[ch] : !store.isBroken(ch) ? 0 : g.has(1) || g.has(2) ? 2 : 1;
  return { day, ch, grade, seed: hashStr(`daily-${day}-${ch}`), ...(mystery ? { mystery: true, tried: [] } : {}) };
}
/** The puzzle for a plan. Unlabelled ones are dealt until the tests can tell them apart. */
function dealFrom(mod, { ch, grade, seed, mystery }, used = []) {
  if (!mystery) return mod.make(seeded(seed), grade, { used });
  let pz = null;
  for (let i = 0; i < 400; i++) {
    const rng = seeded(seed + i * 7919);
    pz = ch === 'enigma' ? mod.makeLong(rng) : mod.make(rng, grade, { used });
    if (isClear(ch, pz)) break;
  }
  return pz;
}

// ---------- Recall ----------
const SPACING = [1, 3, 7, 16, 35, 80];
/** One question a day from the chapters you've broken. Missed ones come back tomorrow; known ones wait longer each time. */
function recallToday() {
  const today = dayKey();
  const kept = store.pref('recallDay', null);
  if (kept?.day === today) return kept;
  const seen = store.recall();
  const all = CHAPTERS.filter((c) => store.isBroken(c.id)).flatMap((c) => [0, 1, 2].map((i) => `${c.id}:${i}`));
  const due = all.filter((k) => seen[k] && seen[k].due <= today).sort((a, b) => (seen[a].due < seen[b].due ? -1 : 1));
  const fresh = all.filter((k) => !seen[k]);
  const key = due[0] || (fresh.length ? fresh[Math.floor(seeded(hashStr(`recall-${today}`))() * fresh.length)] : null);
  if (!key) return null;
  const r = { day: today, key, done: false };
  store.setPref('recallDay', r);
  return r;
}
function recallCard(cls = '') {
  const r = recallToday();
  if (!r) return null;
  const [id, i] = r.key.split(':');
  const note = h('p.small.mute');
  if (r.done) return cls ? null : h('section.card.pad', h('span.eyebrow', 'Do you remember?'), h('p.small.mute', r.right ? 'Answered for today. You got it right.' : 'Answered for today. That one comes back tomorrow.'));
  return h(`section.${cls || 'card.pad.stack-sm.recall'}`, h('span.eyebrow', `Do you remember? · ${byId[id].title}`), question(DEBRIEF[id][+i], (ok) => {
    const box = ok ? Math.min(SPACING.length - 1, (store.recall()[r.key]?.box ?? -1) + 1) : 0;
    store.setRecall(r.key, { box, due: addDays(dayKey(), ok ? SPACING[box] : 1) });
    store.setPref('recallDay', { ...r, done: true, right: ok });
    note.textContent = ok ? `This one comes back in ${plural(SPACING[box], 'day')}.` : 'This one comes back tomorrow.';
  }), note);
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
  setEra(null);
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
  return h('a.intercept', { href: '#/play/daily', 'aria-label': `Today’s intercept: ${plan.mystery && !done ? 'unknown cipher' : ch.title}${done ? ', broken' : ''}` },
    h('div.ic-top', h('span', 'Today’s intercept'), h('span', fmtDate(Date.now(), { month: 'short', day: 'numeric' }))),
    h('div.ic-text', preview, done ? null : h('span.blink', '_')),
    h('div.ic-foot',
      h('span.ic-meta', plan.mystery && !done ? 'Unknown cipher' : `${ch.title} · Grade ${GRADES[plan.grade]}`),
      done ? h('span.ic-done', icon('check'), fmtTime(done.ms)) : h('span.btn.light.sm', 'Break it')));
}
function dailyPreview(plan) {
  const mod = benches[byId[plan.ch].bench];
  if (!mod) {
    loadBench(byId[plan.ch].bench).then(() => { if (['', '#/', '#/daily'].includes(location.hash)) render(); });
    return '···· ···· ····';
  }
  try { return previewOf(dealFrom(mod, plan), mod); } catch (e) { return '···· ···· ····'; }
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
    const need = c.n > 1 ? CHAPTERS[c.n - 2].added ? CHAPTERS[c.n - 3] : CHAPTERS[c.n - 2] : null;
    timeline.append(h('li', h(open ? 'a.tl-row' : 'button.tl-row', open ? { href: `#/chapter/${c.id}` } : { type: 'button', onclick: () => toast(`Break ${need.title} first.`) },
      h('span.tl-dot', { class: st }),
      h('span.tl-body',
        h('span.tl-top', h('span.tl-year', c.year), h('span.tl-status', { class: st }, broken ? 'Broken' : open ? 'Open' : 'Locked')),
        h('span.tl-title', c.title),
        h('span.tl-sub', open ? c.short : c.place),
        broken ? h('span.tl-grades', { 'aria-label': `${[0, 1, 2].filter((i) => g.has(i)).length} of 3 grades solved` }, ...[0, 1, 2].map((i) => h('i', { class: g.has(i) ? 'on' : '' }))) : null),
      open ? emblem(c.id, 'tl-emblem') : icon('lock', 'ic lockic'))));
  }
  const epi = brokenCount() === total;
  timeline.append(h('li', h(epi ? 'a.tl-row' : 'div.tl-row', epi ? { href: '#/epilogue' } : { class: 'dim' }, h('span.tl-dot', { class: epi ? 'done' : 'locked' }), h('span.tl-body', h('span.tl-top', h('span.tl-year', EPILOGUE.year)), h('span.tl-title', 'Epilogue: ' + EPILOGUE.title), h('span.tl-sub', epi ? 'Where it leaves us' : 'After the last chapter')), epi ? icon('chev', 'ic chev') : null)));

  page('chamber',
    h('header.page-head', h('div.head-row', h('div.brand', icon('lock'), h('span', 'Cipher')), h('a.rank-chip', { href: '#/record' }, rankFor(sealCount()).name)), rankBar()),
    updateReady ? updateCard() : null,
    dailyCard(),
    cur ? h('a.continue', { href: `#/chapter/${cur.id}`, dataset: { era: cur.id } },
      sceneArt(cur.id),
      h('span.eyebrow.accent', store.isBroken(cur.id) ? 'Continue' : cur.n === 1 ? 'Start here' : 'Next case'),
      h('span.cont-title', cur.title),
      h('span.cont-sub', `${cur.year} · ${cur.place} · ${cur.short}`),
      h('span.cont-go', cur.n === 1 && !store.log().length ? 'Open the first case' : 'Open the case', icon('chev'))) : null,
    extras(),
    h('section.section', h('div.head-row.sec-head', h('h2.eyebrow', 'The history, in order'), h('span.small.mute', `${brokenCount()} of ${total} broken`)), timeline),
  );
  scramble(main.querySelector('.ic-text'));
});

/** Two ways to play that cross chapters: an unlabelled intercept, and the Vane file. */
const unknownPool = () => (store.pref('openAll', false) ? CHAPTERS : poolOf(store.isBroken));
const vaneReady = (i) => store.pref('openAll', false) || store.isBroken(PARTS[i].ch);
function extras() {
  const n = unknownPool().length;
  const u = store.unknown();
  const v = store.vane();
  const i = Math.min(v.answered, PARTS.length - 1);
  const waiting = v.answered < PARTS.length && !vaneReady(i);
  const vaneSub = v.closed ? 'Case closed' : v.answered === PARTS.length ? 'Name the thief' : waiting ? `Part ${i + 1} opens after ${byId[PARTS[i].ch].title}` : `Part ${i + 1} of ${PARTS.length}: ${PARTS[i].title}`;
  return h('div.duo',
    h(n >= 3 ? 'a.duo-card' : 'div.duo-card.dim', { href: n >= 3 ? '#/unknown' : null }, icon(n >= 3 ? 'hint' : 'lock'), h('b', 'Unknown cipher'), h('span', n >= 3 ? (u.n ? `Named first time: ${u.first} of ${u.n}` : 'No label. Test it, name it, break it') : 'Opens after three chapters')),
    h('a.duo-card', { href: '#/vane' }, icon('record'), h('b', 'The Vane file'), h('span', vaneSub)));
}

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
    ...c.grades.map((_, gr) => {
      const saved = store.saved(`${id}:p${gr}`);
      return h('a.grade-row', { href: `#/play/${id}/practice/${gr}` },
        h('span.grade-n', { class: g.has(gr) ? 'on' : '' }, GRADES[gr]),
        h('span.grade-body', h('span.grade-t', `Grade ${GRADES[gr]}`, gradeStat(id, gr)), h('span.grade-d', c.grades[gr])),
        h('span.grade-go', saved ? 'Resume' : 'Start', icon('chev')));
    }),
    st.best != null ? h('p.small.mute', icon('clock', 'ic inline'), ` Best clean solve: ${fmtTime(st.best)}`) : null) : null;

  const score = store.debrief(id);
  page(null,
    h('header.scene-head', sceneArt(id), h('a.back.on-scene', { href: '#/' }, icon('back'), 'Chamber'), h('span.scene-cap', SCENE[id].caption)),
    h('div.ch-hero', h('div.ch-hero-t', h('span.eyebrow.accent', `Chapter ${c.n} · ${c.year} · ${c.place}`), h('h1.title', c.title)), emblem(c.id, 'hero-emblem')),
    h('p.ch-lead', c.lead),
    tryIt(id, glyphSvg),
    h('section.card.case-card', { class: broken ? 'broken' : '' },
      h('div.head-row', h('span.eyebrow', broken ? 'The case · broken' : 'The case'), broken ? h('span.small.good', icon('check', 'ic inline'), fmtDate(st.caseSolved)) : null),
      h('p', c.caseIntro),
      h('a.btn.wide', { href: `#/play/${id}/case`, class: broken ? '' : 'primary' }, broken ? 'Read it again' : store.saved(`${id}:case`) ? 'Resume the case' : 'Open the case')),
    h('section.section', h('h2.eyebrow', 'The story'), h('div.story', ...c.story.map((p) => h('p', p)))),
    h('section.card.tool-card', h('span.eyebrow', 'Your tool'), h('h2.card-title', c.tool), h('p.small', c.toolText)),
    practice,
    broken ? h('section.after', h('span.eyebrow', 'What happened next'), h('p', c.after)) : null,
    broken ? h('a.next-ch.debrief-link', { href: `#/debrief/${id}` }, h('span.small.mute', score ? `Debrief · best ${score} of 3` : 'Debrief · three questions'), h('span.next-t', score === 3 ? 'All answered. Go again?' : 'What did you learn?'), icon('chev')) : null,
    broken && next ? h('a.next-ch', { href: `#/chapter/${next.id}` }, h('span.small.mute', `Chapter ${next.n} · ${next.year}`), h('span.next-t', next.title), icon('chev')) : null,
    broken && !next ? h('a.next-ch', { href: '#/epilogue' }, h('span.small.mute', 'Epilogue'), h('span.next-t', EPILOGUE.title), icon('chev')) : null,
  );
  setEra(id);
});

// ---------- Debrief ----------
route(/^#\/debrief\/(\w+)$/, (id) => {
  const c = byId[id];
  if (!c || !DEBRIEF[id] || !(store.isBroken(id) || store.pref('openAll', false))) return go('#/', true);
  const qs = DEBRIEF[id];
  let i = 0, right = 0;
  const pips = h('div.q-pips', ...qs.map(() => h('i')));
  const stage = h('div.q-stage');
  const show = () => {
    const next = h('button.btn.primary.wide', { type: 'button', hidden: true, onclick: () => { i++; if (i < qs.length) show(); else finish(); } }, i < qs.length - 1 ? 'Next question' : 'See how you did');
    stage.replaceChildren(question(qs[i], (ok) => { if (ok) right++; pips.children[i].className = ok ? 'on' : 'miss'; next.hidden = false; }), next);
  };
  const finish = () => {
    const before = rankFor(sealCount());
    store.setDebrief(id, right);
    const after = rankFor(sealCount());
    const nextCh = CHAPTERS[c.n];
    if (right === 3) sfx('solve');
    stage.replaceChildren(h('div.q', h('p.q-score', `${right} of 3`), h('p.q-text', right === 3 ? 'You’ve got the idea behind this one. The Debrief seal is yours.' : 'Get all three to earn the Debrief seal. The answers are in the chapter.')),
      ...(after.i > before.i ? [promotion(after)] : []),
      right < 3 ? h('button.btn.primary.wide', { type: 'button', onclick: () => render() }, 'Try again') : nextCh ? h('a.btn.primary.wide', { href: `#/chapter/${nextCh.id}` }, `Chapter ${nextCh.n}: ${nextCh.title}`) : null,
      h('a.btn.wide.ghost', { href: `#/chapter/${id}` }, 'Back to the chapter'));
  };
  page(null,
    h('header.scene-head.short', sceneArt(id), h('a.back.on-scene', { href: `#/chapter/${id}` }, icon('back'), 'Chapter')),
    h('div.ch-hero', h('div', h('span.eyebrow.accent', `Debrief · ${c.title}`), h('h1.title', 'What did you learn?'))),
    pips, stage);
  setEra(id);
  show();
});
const promotion = (r) => h('div.rv-unlock', icon('unlock'), h('span', `Promoted: ${r.name}`));

/** How far to the next rank. */
function rankBar() {
  const n = sealCount();
  const r = rankFor(n);
  const pct = r.next ? Math.round((100 * (n - r.from)) / (r.next[0] - r.from)) : 100;
  return h('div.rank', h('div.rank-track', h('i', { style: { width: `${Math.max(3, pct)}%` } })), h('span.small.mute', r.next ? `${plural(r.next[0] - n, 'seal')} to ${r.next[1]}` : 'Every seal earned'));
}

// ---------- Unknown cipher ----------
function deskPage({ id, pz, pool, state, save, onNamed, title, back }) {
  page(null,
    h('header.page-head', h('a.back', { href: back }, icon('back'), back === '#/' ? 'Chamber' : 'Daily'), h('h1.title', title), h('p.lede', 'Nobody has told you what this is. Test it, name the cipher, then break it.')),
    namingDesk({ id, pz, pool, glyphSvg, state, save, onNamed }));
}
route(/^#\/unknown$/, async () => {
  const pool = unknownPool();
  if (pool.length < 3) { toast('Break three chapters first.'); return go('#/', true); }
  let cur = store.saved('desk');
  if (!cur || !byId[cur.ch]) {
    const rng = seeded(Date.now() >>> 0);
    const last = store.pref('lastUnknown', null);
    const from = pool.filter((c) => c.id !== last);
    const ch = from[Math.floor(rng() * from.length)].id;
    const mod = await loadBench(byId[ch].bench);
    cur = { ch, grade: UNKNOWN_GRADE[ch], tried: [], named: false, pz: dealFrom(mod, { ch, grade: UNKNOWN_GRADE[ch], seed: Date.now() >>> 0, mystery: true }, store.used(ch)) };
    store.setSaved('desk', cur);
    store.setPref('lastUnknown', ch);
    if (location.hash !== '#/unknown') return;
  }
  if (cur.named) return go('#/play/unknown', true);
  deskPage({ id: cur.ch, pz: cur.pz, pool, state: cur, title: 'Unknown cipher', back: '#/',
    save: (x) => { Object.assign(cur, x); store.setSaved('desk', cur); },
    onNamed: (misses) => { cur.named = true; store.setSaved('desk', cur); store.addUnknown(!misses); if (location.hash === '#/unknown') go('#/play/unknown', true); } });
});
route(/^#\/play\/unknown$/, () => {
  const cur = store.saved('desk');
  if (!cur?.named) return go('#/unknown', true);
  playScreen({ id: cur.ch, kind: 'unknown', grade: cur.grade, given: cur.pz });
});

// ---------- The Vane file ----------
route(/^#\/vane$/, () => {
  const v = store.vane();
  const cleared = PARTS.slice(0, v.answered).map((p) => p.clears).filter(Boolean);
  const board = h('div.suspects', ...SUSPECTS.map((s) => h('div.suspect', { class: cleared.includes(s.id) ? 'cleared' : v.closed && s.id === THIEF ? 'thief' : '' }, h('b', s.name), h('span', s.job), h('i', cleared.includes(s.id) ? 'Cleared' : v.closed && s.id === THIEF ? 'The thief' : ''))));
  const parts = PARTS.slice(0, Math.min(PARTS.length, v.answered + 1)).map((p, i) => {
    const solved = v.solved > i, answered = v.answered > i, ready = vaneReady(i);
    const c = byId[p.ch];
    const on = h('button.btn.primary.wide', { type: 'button', hidden: true, onclick: () => render() }, 'Go on');
    return h('section.card.pad.stack-sm.vane-part', { dataset: { part: i } },
      h('span.eyebrow', `Part ${i + 1} · ${c.title}`), h('h2.card-title', p.title), h('p', p.text),
      solved ? h('blockquote.vane-msg', p.make(benches[c.bench]).source.text) : null,
      !solved ? (ready ? h('a.btn.primary.wide', { href: `#/play/vane/${i + 1}` }, store.saved(`vane:${i}`) ? 'Resume' : 'Break the message') : h('a.btn.wide', { href: `#/chapter/${isUnlocked(c) ? c.id : current().id}` }, `Break ${c.title} first`)) : null,
      solved && !answered ? question(p.q, () => { store.setVane({ answered: i + 1 }); on.hidden = false; }) : null, on,
      answered ? h('p.small.mute', p.q.why) : null);
  });
  const missed = h('p.un-why', { 'aria-live': 'polite' });
  const accuse = v.answered === PARTS.length && !v.closed ? h('section.card.pad.stack-sm', h('h2.card-title', 'Name the thief'), h('p', 'Six o’clock is an hour away. You can send the constables after one person.'),
    h('div.stack-sm', ...SUSPECTS.map((s) => h('button.btn.wide', { type: 'button', onclick: () => {
      if (s.id === THIEF) { store.setVane({ closed: true }); sfx('solve'); haptic([30, 60, 60]); render(); return; }
      sfx('wrong'); haptic(25);
      missed.textContent = `It can’t be ${s.name}. ${PARTS.find((p) => p.clears === s.id).q.why}`;
    } }, s.name))), missed) : null;
  const need = [...new Set(PARTS.slice(0, v.solved).map((p) => byId[p.ch].bench))].filter((b) => !benches[b]);
  if (need.length) { Promise.all(need.map(loadBench)).then(() => { if (location.hash === '#/vane') render(); }); }
  page(null,
    h('header.page-head', h('a.back', { href: '#/' }, icon('back'), 'Chamber'), h('h1.title', 'The Vane file'), h('p.lede', 'One story over five messages, each in a different cipher. What you learn from one opens the next.')),
    v.answered > 1 ? h('section.section', h('h2.eyebrow', 'Who had a key'), board) : null,
    ...(need.length ? [] : parts), accuse,
    v.closed ? h('section.card.pad.stack-sm.vane-end', h('span.eyebrow.accent', 'Case closed'), h('h2.card-title', 'Platform two'), ...ENDING.map((t) => h('p', t))) : null,
    h('p.small.mute.center', 'The Vane file is fiction. The ciphers are real.'));
  if (v.answered) (main.querySelector(v.closed ? '.vane-end' : v.answered === PARTS.length ? '.suspects' : `[data-part="${v.answered}"]`))?.scrollIntoView({ block: 'start' });
});
route(/^#\/play\/vane\/(\d)$/, (n) => {
  const i = +n - 1;
  if (!PARTS[i] || i > store.vane().answered || !vaneReady(i)) return go('#/vane', true);
  playScreen({ id: PARTS[i].ch, kind: 'vane', grade: 0, part: i });
});

route(/^#\/epilogue$/, () => {
  page(null,
    h('header.page-head', h('a.back', { href: '#/' }, icon('back'), 'Chamber')),
    h('div.ch-hero', h('div', h('span.eyebrow.accent', `Epilogue · ${EPILOGUE.year}`), h('h1.title', EPILOGUE.title))),
    h('div.story', ...EPILOGUE.paragraphs.map((p) => h('p', p))),
    h('section.card.pad.stack-sm.epi-card', h('p', 'Every chapter stays open for fresh intercepts, and the daily intercept draws from all of them.'), h('a.btn.wide.primary', { href: '#/daily' }, 'Today’s intercept')));
});

// ---------- Bench ----------
route(/^#\/play\/(\w+)\/(case|practice)(?:\/(\d))?$/, (id, kind, gr) => playScreen({ id, kind, grade: kind === 'case' ? 0 : +gr }));
/** A day's puzzle. An unlabelled one goes to the naming desk first. */
async function playDaily(day) {
  const p = dailyPlan(day);
  if (!p.mystery || p.named || store.daily(day)) return playScreen({ id: p.ch, kind: 'daily', grade: p.grade, seed: p.seed, day, mystery: p.mystery });
  const at = location.hash;
  const mod = await loadBench(byId[p.ch].bench);
  if (location.hash !== at) return;
  deskPage({ id: p.ch, pz: dealFrom(mod, p), pool: poolOf(store.isBroken), state: p, title: day === dayKey() ? 'Today’s intercept' : `Intercept of ${fmtDate(dayFromKey(day))}`, back: '#/daily',
    save: (x) => { Object.assign(p, x); store.setPlan(day, p); },
    onNamed: (misses) => { p.named = true; store.setPlan(day, p); store.addUnknown(!misses); if (location.hash === at) render(); } });
}
route(/^#\/play\/daily$/, () => playDaily(dayKey()));
route(/^#\/play\/daily\/(\d{4}-\d{2}-\d{2})$/, (day) => (day >= dayKey() ? go('#/play/daily', true) : playDaily(day)));

async function playScreen({ id, kind, grade, seed, day, mystery, given, part }) {
  const c = byId[id];
  const free = kind === 'daily' || kind === 'unknown' || kind === 'vane';
  if (!c || (!free && !isUnlocked(c)) || (kind === 'practice' && !store.isBroken(id) && !store.pref('openAll', false))) return go('#/', true);
  const mod = await loadBench(c.bench);
  const slot = kind === 'daily' ? `daily:${day}` : kind === 'unknown' ? 'unknown' : kind === 'vane' ? `vane:${part}` : kind === 'case' ? `${id}:case` : `${id}:p${grade}`;
  const savedSlot = store.saved(slot);
  const fresh = (forceNew) => {
    if (kind === 'case') return mod.makeCase(seeded(hashStr(`case-${id}`)));
    if (kind === 'daily') return dealFrom(mod, { ch: id, grade, seed, mystery });
    if (kind === 'unknown') return given;
    if (kind === 'vane') return PARTS[part].make(mod);
    return mod.make(seeded((Date.now() ^ hashStr(id + forceNew)) >>> 0), grade, { used: store.used(id) });
  };
  let pz = savedSlot?.pz || fresh('');
  let state = savedSlot?.state || null;
  let elapsed = savedSlot?.elapsed || 0;
  let hints = savedSlot?.hints || 0;
  const replay = kind === 'daily' && !!store.daily(day);
  if (replay) { toast('Today’s intercept is already broken. Here it is again.'); state = null; elapsed = 0; hints = 0; }

  main.hidden = true; setTab(null); setEra(id);
  benchRoot.hidden = false;
  clear(benchRoot);

  let inst = null;
  let solvedFlag = false;
  let t0 = performance.now();
  let tickT = null;
  const timeEl = h('span.timer', { 'aria-label': 'Time' }, fmtTime(elapsed));
  const hintBtn = h('button.icon-btn', { type: 'button', 'aria-label': 'Hint', onclick: doHint }, icon('hint'), h('span.hint-n'));
  const title = kind === 'case' ? 'The case' : kind === 'daily' ? (day === dayKey() ? 'Today’s intercept' : `Intercept of ${fmtDate(dayFromKey(day))}`) : kind === 'unknown' ? 'Named. Now break it' : kind === 'vane' ? `The Vane file · part ${part + 1}` : `Grade ${GRADES[grade]}`;
  const back = () => (kind === 'daily' ? '#/daily' : kind === 'unknown' ? '#/' : kind === 'vane' ? '#/vane' : `#/chapter/${id}`);
  const bar = h('header.bench-bar',
    h('a.icon-btn', { href: back(), 'aria-label': 'Close' }, icon('close')),
    h('div.bench-title', h('span.bt-ch', `${c.n} · ${c.title}`), h('span.bt-kind', title)),
    store.pref('timer', true) ? timeEl : h('span'),
    hintBtn,
    h('button.icon-btn', { type: 'button', 'aria-label': 'More', onclick: more }, icon('more')));
  const body = h('div.bench-body');
  let coachEl = null;
  if (kind === 'case' && mod.coachSteps && !store.isBroken(id)) { coachEl = coach(mod.coachSteps); }
  const intro = kind === 'case' ? h('p.bench-intro', c.caseIntro) : kind === 'vane' ? h('p.bench-intro', PARTS[part].brief) : null;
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
      if (kind === 'unknown') store.setSaved('desk', null);
      if (kind === 'vane') store.setVane({ solved: Math.max(store.vane().solved, part + 1) });
      const wasBroken = store.isBroken(id);
      const rankBefore = rankFor(sealCount());
      if (!replay) store.addSolve(id, { kind, ms, hints, tier: grade, source: pz.source?.id, day, late: kind === 'daily' && day !== dayKey() });
      if (pz.source?.id && !pz.source.invented) store.markUsed(id, pz.source.id);
      const rankAfter = rankFor(sealCount());
      haptic([30, 60, 60]);
      reveal({ c, pz, ms, hints, kind, grade, unlocked: kind === 'case' && !wasBroken ? CHAPTERS[c.n] : null, promoted: rankAfter.i > rankBefore.i ? rankAfter : null, day, keyLine: mod.keyLine?.(pz) });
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
    const s = sheet(h('div',
      h('span.eyebrow.accent', 'A nudge'),
      h('p.nudge', inst.nudge?.() || c.tips[0]),
      h('button.btn.primary.wide', { type: 'button', onclick: () => s.close() }, 'I’ll try that'),
      h('button.btn.wide.ghost', { type: 'button', onclick: () => {
        s.close();
        const msg = inst.hint();
        if (msg) { hints++; updateHint(); toast(msg); persist(); }
      } }, 'Fill one in for me'),
      h('p.small.mute.center', 'Nudges are free. Having one filled in counts as a hint.')), { label: 'Hint' });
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
    if (kind === 'unknown') store.setSaved('desk', null);
    if (kind === 'vane') store.setVane({ solved: Math.max(store.vane().solved, part + 1) });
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
function reveal({ c, pz, ms, hints, kind, grade, unlocked, promoted, gaveUp, day, keyLine }) {
  document.getElementById('toast')?.classList.remove('show');
  const text = displayText(pz);
  const textEl = h('p.rv-text');
  const stamp = h('div.stamp', { class: gaveUp ? 'given' : '' }, gaveUp ? 'Answer' : 'Broken');
  const next = kind === 'vane' ? h('a.btn.primary.wide', { href: '#/vane', onclick: () => close() }, 'Back to the file')
    : kind === 'unknown' ? h('a.btn.primary.wide', { href: '#/unknown', onclick: () => close() }, 'Another unknown')
    : kind === 'practice' ? h('button.btn.primary.wide', { type: 'button', onclick: () => { close(); go(`#/play/${c.id}/practice/${grade}`, true); } }, 'Next intercept')
    : kind === 'case' && unlocked ? h('a.btn.primary.wide', { href: `#/chapter/${unlocked.id}`, onclick: () => close() }, `Chapter ${unlocked.n}: ${unlocked.title}`)
      : kind === 'case' ? h('a.btn.primary.wide', { href: `#/chapter/${c.id}`, onclick: () => close() }, 'Back to the chapter')
        : h('a.btn.primary.wide', { href: '#/daily', onclick: () => close() }, 'Done');
  const recall = kind === 'daily' && !gaveUp ? recallCard('rv-recall') : null;
  const canShare = kind === 'daily' && !gaveUp && navigator.share;
  const share = () => navigator.share({ text: `Cipher, ${fmtDate(dayFromKey(day))}: broke ${c.title} in ${fmtTime(ms)}${hints ? ` with ${plural(hints, 'hint')}` : ', no hints'}.\n${location.origin}${location.pathname}` }).catch(() => {});
  const box = h('div.reveal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': gaveUp ? 'The answer' : 'Broken' },
    h('div.rv-card',
      kind === 'case' ? sceneArt(c.id, 'rv-scene') : null,
      h('div.rv-top', stamp, emblem(c.id, 'rv-emblem')),
      h('span.eyebrow', `${c.title}${kind === 'daily' ? ' · Daily' : kind === 'practice' ? ` · Grade ${GRADES[grade]}` : kind === 'unknown' ? ' · Unknown cipher' : kind === 'vane' ? ' · The Vane file' : ' · The case'}`),
      textEl,
      pz.source?.translation ? h('p.rv-trans', pz.source.translation) : null,
      h('p.rv-src', sourceLine(pz.source)),
      keyLine ? h('p.rv-key', icon('lock', 'ic inline'), ' ', keyLine) : null,
      h('div.rv-stats',
        h('span.rv-stat', icon('clock'), fmtTime(ms)),
        h('span.rv-stat', icon('hint'), hints ? plural(hints, 'hint') : 'No hints'),
        kind === 'daily' && !gaveUp ? h('span.rv-stat', icon('flame'), `${streak()} day streak`) : null),
      kind === 'case' && !gaveUp ? h('div.rv-after', h('span.eyebrow', 'What happened next'), h('p', c.after)) : null,
      promoted ? promotion(promoted) : null,
      recall,
      unlocked ? h('div.rv-unlock', icon('unlock'), h('span', `Unlocked: chapter ${unlocked.n}, ${unlocked.title}`)) : null,
      kind === 'case' && !gaveUp && !CHAPTERS[c.n] && brokenCount() === CHAPTERS.length ? h('div.rv-unlock', icon('unlock'), h('span', 'Every chapter broken. The epilogue is open.')) : null,
      h('div.rv-actions', next,
        canShare ? h('button.btn.wide', { type: 'button', onclick: share }, 'Share your time') : null,
        kind === 'case' && !gaveUp ? h('a.btn.wide', { href: `#/debrief/${c.id}`, onclick: () => close() }, 'Debrief: three quick questions') : null,
        kind !== 'daily' && kind !== 'vane' ? h('a.btn.wide.ghost', { href: kind === 'case' || kind === 'unknown' ? '#/' : `#/chapter/${c.id}`, onclick: () => close() }, kind === 'case' || kind === 'unknown' ? 'Chamber' : 'Back to the chapter') : null)));
  const scrim = h('div.scrim.reveal-scrim');
  document.body.append(scrim, box);
  const close = () => { box.remove(); scrim.remove(); };
  cleanupReveal = close;
  // Type the plaintext out.
  if (reduceMotion()) textEl.textContent = text;
  else {
    let i = 0, ticks = 0;
    const step = () => { i = Math.min(text.length, i + Math.max(1, Math.round(text.length / 60))); textEl.textContent = text.slice(0, i); if (++ticks % 3 === 0) sfx('type'); if (i < text.length && box.isConnected) setTimeout(step, 16); };
    setTimeout(step, 380);
  }
  if (!gaveUp) { setTimeout(() => { sparks(stamp); sfx('stamp'); }, 260); setTimeout(() => sfx('solve'), 420); }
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
    h('header.page-head', h('h1.title', 'Daily intercept'), h('p.lede', 'One message a day, drawn from the chapters you’ve left longest. It gets harder as you do, and some days it comes without a label.')),
    dailyCard(),
    h('div.stat-row',
      h('div.stat', h('span.stat-n', s), h('span.stat-l', s === 1 ? 'day streak' : 'day streak')),
      h('div.stat', h('span.stat-n', bestStreak()), h('span.stat-l', 'best streak')),
      h('div.stat', h('span.stat-n', Object.keys(store.dailyAll()).length), h('span.stat-l', 'dailies broken'))),
    recallCard(),
    h('section.card.pad', h('div.head-row', h('h2.eyebrow', 'Last five weeks'), done ? h('span.small.good', 'Today: done') : h('span.small.mute', `Today: ${plan.mystery ? 'unknown' : ch.title}`)), cal,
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
  const recent = log.slice(-8).reverse().map((e) => h('li.recent', h('span.rc-t', `${byId[e.ch]?.title || e.ch}`), h('span.rc-k', e.kind === 'case' ? 'Case' : e.kind === 'daily' ? 'Daily' : e.kind === 'unknown' ? 'Unknown' : e.kind === 'vane' ? 'Vane file' : `Grade ${GRADES[e.tier]}`), h('span.rc-m', fmtTime(e.ms)), h('span.rc-d', fmtDate(e.t))));
  const toggle = (key, label, sub, def) => {
    const input = h('input', { type: 'checkbox', role: 'switch', checked: store.pref(key, def) || null, onchange: (e) => { store.setPref(key, e.target.checked); } });
    return h('label.set-row', h('span.set-body', h('span.set-t', label), h('span.set-s', sub)), h('span.switch', input, h('i')));
  };
  page('record',
    h('header.page-head', h('h1.title', rankFor(sealCount()).name), rankBar()),
    h('div.stat-row',
      h('div.stat', h('span.stat-n', `${brokenCount()}/${CHAPTERS.length}`), h('span.stat-l', 'chapters broken')),
      h('div.stat', h('span.stat-n', solves), h('span.stat-l', 'intercepts')),
      h('div.stat', h('span.stat-n', fmtTime(total)), h('span.stat-l', 'at the bench'))),
    h('section.section', h('div.head-row.sec-head', h('h2.eyebrow', 'Seals'), h('span.small.mute', `${sealCount()} of ${CHAPTERS.length * SEALS.length}`)), sealGrid()),
    h('section.section', h('h2.eyebrow', 'Chapters'), h('div.card.list', ...rows)),
    recent.length ? h('section.section', h('h2.eyebrow', 'Recent'), h('ul.card.list.recents', ...recent)) : null,
    h('section.section', h('h2.eyebrow', 'Settings'), h('div.card.list',
      themeRow(),
      toggle('sound', 'Sound', 'Keys, rotors and the stamp, at your media volume', true),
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

const SEALS = ['Case', 'I', 'II', 'III', 'Clean', 'Brief'];
function seals(id) {
  const g = gradesSolved(id);
  const clean = store.log().some((e) => e.ch === id && e.kind === 'practice' && e.tier === 2 && !e.hints);
  return [store.isBroken(id), g.has(0), g.has(1), g.has(2), clean, store.debrief(id) === 3];
}
const sealCount = () => CHAPTERS.reduce((n, c) => n + seals(c.id).filter(Boolean).length, 0);
function sealGrid() {
  return h('div.card.pad.seals',
    h('div.seal-row.head', h('span'), ...SEALS.map((x) => h('span.seal-h', x))),
    ...CHAPTERS.map((c) => h('div.seal-row', h('span.seal-ch', emblem(c.id, 'seal-emb'), h('span', c.title)), ...seals(c.id).map((on, i) => h('span.seal', { class: on ? 'on' : '', 'aria-label': `${c.title}: ${SEALS[i]} ${on ? 'earned' : 'not yet'}` }, on ? icon('check') : '')))),
    h('p.small.mute', 'Case: broken the historical case. I, II, III: solved a fresh intercept at that grade. Clean: grade III with no hints. Brief: all three debrief questions right.'));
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
// The app opens from its own cache. A new version downloads in the background and waits until the reader takes it.
let updateReady = null;
function updateCard() {
  return h('button.update', { type: 'button', onclick: () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    updateReady.postMessage('take-over');
  } }, h('span', 'A new version of Cipher is ready'), h('b', 'Update'));
}
function watchForUpdates(reg) {
  const ready = () => {
    if (!reg.waiting || !navigator.serviceWorker.controller) return;
    updateReady = reg.waiting;
    if (['', '#/'].includes(location.hash)) render();
  };
  ready();
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(); }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
}

applyTheme();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').then(watchForUpdates).catch(() => {});
export { lettersOnly };
