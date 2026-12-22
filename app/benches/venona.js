// Venona: two messages on one pad page. Drag a crib through one and watch the other appear.
import { h, mod } from '../util.js';
import { PAD, padClean, padEncrypt, randomPad, dragCrib } from '../crypto.js';
import { dispatch } from '../corpus.js';
import { englishScore } from '../english.js';
import { haptic, icon, sheet } from '../kit.js';
import { sfx } from '../sound.js';

const GRADE = [{ len: [32, 42], clue: 2 }, { len: [44, 58], clue: 1 }, { len: [58, 74], clue: 0 }];

function fit(rng, min, max) {
  let t = '';
  for (let i = 0; i < 6 && t.length < min; i++) t = padClean(dispatch(rng, 'coldwar', min).text);
  return t.slice(0, max).trim();
}

function build(rng, p1, p2, grade, labels) {
  const n = Math.min(p1.length, p2.length);
  p1 = p1.slice(0, n); p2 = p2.slice(0, n);
  const pad = randomPad(rng, n);
  const c1 = padEncrypt(p1, pad), c2 = padEncrypt(p2, pad);
  // Clues: a whole word revealed in each cable.
  const clues = [];
  const pickWord = (p, row) => {
    const words = [...p.matchAll(/[A-Z]{3,}/g)];
    if (!words.length) return;
    const m = words[Math.floor(rng() * words.length)];
    clues.push({ row, at: m.index, text: m[0] });
  };
  for (let i = 0; i < GRADE[grade].clue; i++) { pickWord(p1, 0); pickWord(p2, 1); }
  return { source: { id: `venona-${Math.floor(rng() * 1e9)}`, text: `${p1} / ${p2}`, work: labels || 'Two intercepts in the style of the 1940s, invented for practice', invented: true }, p1, p2, c1, c2, clues, n, grade };
}

export function make(rng, grade) {
  const [a, b] = GRADE[grade].len;
  return build(rng, fit(rng, a, b), fit(rng, a, b), grade);
}
export function makeCase(rng) {
  return build(rng, 'THE SOURCE HAS THE PLANS AND WILL MEET YOU AT THE STATION', 'PAY THE COURIER ON FRIDAY AND WARN HIM ABOUT THE NEW ADDRESS', 0, 'Two cables on one pad page, invented for this case');
}

export const coachSteps = [
  { text: 'Type a word you expect, like <b>&nbsp;the&nbsp;</b> with its spaces, then slide it along cable A. Cable B shows what would have to be there.', until: 'drag' },
  { text: 'Most places give gibberish in the other cable. When it shows real letters or words, keep it.', until: 'keep' },
  { text: 'Extend what you found: guess how a word ends, put the guess in that cable, and the other fills in. Tap any letter to fix it by hand.' },
];

export const keyLine = () => 'One pad page, used twice';

export function mount(root, pz, api, saved) {
  // known[i] = guessed letter of cable A at i (cable B follows from it).
  const known = saved?.known ? saved.known.slice() : Array(pz.n).fill(null);
  if (!saved) for (const c of pz.clues) for (let i = 0; i < c.text.length; i++) {
    const j = c.at + i;
    known[j] = c.row === 0 ? c.text[i] : dragCrib(pz.c1, pz.c2, c.text[i], j, false);
  }
  const otherOf = (j, a) => dragCrib(pz.c1, pz.c2, a, j, true); // A's letter → B's letter
  let crib = saved?.crib ?? ' THE ';
  let row = 0;
  let at = 0;
  let done = false;

  const status = h('div.status-line', { 'aria-live': 'polite' });
  const cables = h('div.cables');
  const input = h('input.crib-in', { type: 'text', value: crib, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Crib', oninput: (e) => { crib = e.target.value.toUpperCase().replace(/[^A-Z ]/g, ''); e.target.value = crib; at = Math.min(at, Math.max(0, pz.n - crib.length)); slider.max = Math.max(0, pz.n - crib.length); api.event('type'); render(); } });
  const slider = h('input.range', { type: 'range', min: 0, max: Math.max(0, pz.n - crib.length), value: 0, 'aria-label': 'Crib position', oninput: (e) => { at = +e.target.value; haptic(3); sfx('tick'); api.event('drag'); render(); } });
  const rowSeg = h('div.seg.small', h('button.seg-btn', { type: 'button', onclick: () => { row = 0; render(); } }, 'In cable A'), h('button.seg-btn', { type: 'button', onclick: () => { row = 1; render(); } }, 'In cable B'));
  const best = h('div.best');
  const keepBtn = h('button.btn.primary', { type: 'button', onclick: keep }, 'Keep');
  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'Two cables, one pad'), status), cables),
    h('section.panel.drag-panel',
      h('div.crib-row', input, rowSeg),
      h('div.chips.crib-chips', ...[' THE ', ' AND ', ' OF THE ', ' TO ', ' WILL ', 'ING ', ' MEET ', ' AT THE '].map((w) => h('button.chip.sm', { type: 'button', onclick: () => { crib = w; input.value = w; slider.max = Math.max(0, pz.n - crib.length); at = Math.min(at, +slider.max); slider.value = at; api.event('type'); render(); } }, w.replace(/ /g, '·').toLowerCase()))),
      h('div.ctrl-row', h('button.round-btn', { type: 'button', 'aria-label': 'Move left', onclick: () => { at = Math.max(0, at - 1); slider.value = at; api.event('drag'); render(); } }, icon('left')), slider, h('button.round-btn', { type: 'button', 'aria-label': 'Move right', onclick: () => { at = Math.min(+slider.max, at + 1); slider.value = at; api.event('drag'); render(); } }, icon('right'))),
      h('div.ctrl-row', h('span.small.mute.grow', 'Places where the other cable reads best:'), keepBtn),
      best),
  );

  const implied = () => dragCrib(pz.c1, pz.c2, crib, at, row === 0);
  const letterAt = (r, j) => { if (known[j] == null) return null; return r === 0 ? known[j] : otherOf(j, known[j]); };

  function keep() {
    if (!crib.length) return;
    for (let i = 0; i < crib.length && at + i < pz.n; i++) {
      const j = at + i;
      known[j] = row === 0 ? crib[i] : dragCrib(pz.c1, pz.c2, crib[i], j, false);
    }
    haptic(12); sfx('wood'); api.event('keep'); api.save({ known, crib });
    render(); check();
  }

  function editCell(j) {
    const r0 = letterAt(0, j), r1 = letterAt(1, j);
    let s;
    const choose = (r, l) => { known[j] = r === 0 ? l : dragCrib(pz.c1, pz.c2, l, j, false); api.save({ known, crib }); s.close(); render(); check(); };
    const pad = (r) => h('div.mini-keys', ...[...PAD].map((l) => h('button.mini-key', { type: 'button', onclick: () => choose(r, l), 'aria-label': l === ' ' ? 'space' : l }, l === ' ' ? '␣' : l)));
    s = sheet(h('div', h('h2.sheet-title', `Position ${j + 1}`), h('p.small.mute', `A reads ${r0 ? show(r0) : '?'}, B reads ${r1 ? show(r1) : '?'}. Set either one; the other follows.`),
      h('p.eyebrow', 'Cable A'), pad(0), h('p.eyebrow', 'Cable B'), pad(1),
      h('button.btn.wide', { type: 'button', onclick: () => { known[j] = null; api.save({ known, crib }); s.close(); render(); check(); } }, 'Forget this position')), { label: `Edit position ${j + 1}` });
  }
  const show = (c) => (c === ' ' ? '␣' : c);

  function renderCables() {
    const imp = implied();
    const per = 12;
    const blocks = [];
    for (let s = 0; s < pz.n; s += per) {
      const lineA = h('div.cline'), lineB = h('div.cline');
      for (let j = s; j < Math.min(pz.n, s + per); j++) {
        const inCrib = j >= at && j < at + crib.length;
        const k = j - at;
        for (const r of [0, 1]) {
          const val = letterAt(r, j);
          let ch = val, tone = val != null ? 'set' : 'blank';
          if (inCrib) { ch = r === row ? crib[k] : imp[k]; tone = r === row ? 'crib' : 'implied'; if (val != null && val !== ch) tone += ' clash'; }
          const cell = h('button.ccell', { type: 'button', class: tone, onclick: () => editCell(j), 'aria-label': `Cable ${r ? 'B' : 'A'} position ${j + 1}: ${ch == null ? 'unknown' : ch === ' ' ? 'space' : ch}` }, ch == null ? '' : ch === ' ' ? '·' : ch);
          (r === 0 ? lineA : lineB).append(cell);
        }
      }
      blocks.push(h('div.cblock', h('div.crow', h('span.ctag', 'A'), lineA), h('div.crow', h('span.ctag', 'B'), lineB)));
    }
    cables.replaceChildren(...blocks);
  }

  function renderBest() {
    if (crib.length < 2) { best.replaceChildren(); return; }
    const scores = [];
    for (let p = 0; p + crib.length <= pz.n; p++) {
      const t = dragCrib(pz.c1, pz.c2, crib, p, row === 0);
      scores.push({ p, t, s: englishScore(t) });
    }
    scores.sort((a, b) => b.s - a.s);
    best.replaceChildren(...scores.slice(0, 4).map((x) => h('button.best-row', { type: 'button', class: x.p === at ? 'on' : '', onclick: () => { at = x.p; slider.value = at; api.event('drag'); render(); } }, h('span.best-p', `@${x.p + 1}`), h('span.best-t', x.t.replace(/ /g, '·')))));
  }

  function check() {
    const got = known.filter((x) => x != null).length;
    if (got === pz.n && known.join('') === pz.p1 && !done) { done = true; cables.classList.add('solved-pulse'); setTimeout(() => api.solved(), 600); return; }
    const wrong = known.some((x, i) => x != null && x !== pz.p1[i]);
    status.textContent = got === pz.n && wrong ? 'Both cables are full, but something doesn’t read.' : `${got} of ${pz.n} places read`;
  }

  function render() {
    rowSeg.children[0].setAttribute('aria-pressed', row === 0); rowSeg.children[1].setAttribute('aria-pressed', row === 1);
    rowSeg.children[0].classList.toggle('on', row === 0); rowSeg.children[1].classList.toggle('on', row === 1);
    renderCables(); renderBest();
  }
  render(); check();

  function nudge() {
    const wrong = known.filter((x, j) => x != null && x !== pz.p1[j]).length;
    if (wrong) return `${wrong} ${wrong === 1 ? 'place is' : 'places are'} wrong. Look for a stretch where one cable reads well and the other doesn’t, and forget it.`;
    for (const w of [' THE ', ' WILL ', ' AND ', ' AT ', ' TO ', ' HIM ']) {
      for (const [r, p] of [pz.p1, pz.p2].entries()) {
        const j = p.indexOf(w);
        if (j < 0 || ![...w].some((_, i) => known[j + i] == null)) continue;
        return `“${w.trim().toLowerCase()}”, with a space on each side, is hiding in cable ${r ? 'B' : 'A'} somewhere you haven’t read. Slide it along and watch the other cable for real words.`;
      }
    }
    const gap = known.findIndex((x) => x == null);
    if (gap < 0) return 'Every place is read.';
    return `Look at the edge of what you know near place ${gap + 1}. Guess how that word ends, and type the whole word as your crib.`;
  }

  return {
    nudge,
    hint() {
      // Reveal the next unknown word of cable A.
      const i = known.findIndex((x, j) => x !== pz.p1[j]);
      if (i < 0) return 'Nothing left to hint.';
      let s = i; while (s > 0 && pz.p1[s - 1] !== ' ') s--;
      let e = i; while (e < pz.n && pz.p1[e] !== ' ') e++;
      for (let j = s; j <= Math.min(e, pz.n - 1); j++) known[j] = pz.p1[j];
      api.save({ known, crib }); render(); check();
      return `Cable A has “${pz.p1.slice(s, e).trim().toLowerCase()}” at ${s + 1}.`;
    },
    reveal() { for (let j = 0; j < pz.n; j++) known[j] = pz.p1[j]; render(); },
  };
}

export { mod };
