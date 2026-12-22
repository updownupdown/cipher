// Mary's nomenclator: symbols for letters, symbols for whole words, and nulls.
import { h, A, normalize, shuffle, pick } from '../util.js';
import { plaintextFor } from '../corpus.js';
import { keyboard, bars, pairText, haptic } from '../kit.js';

// ---------- Glyphs: 16 shapes × 3 marks, drawn to stay distinct at small sizes ----------
const BASES = [
  '<circle cx="12" cy="11" r="6"/>',
  '<path d="M12 4.5l7 12.5H5z"/>',
  '<rect x="6" y="5" width="12" height="12" rx="1.2"/>',
  '<path d="M12 3.5l7.5 7.5-7.5 7.5-7.5-7.5z"/>',
  '<path d="M12 4v14M5 11h14"/>',
  '<path d="M6 5l12 12M18 5L6 17"/>',
  '<path d="M6 5v6a6 6 0 0 0 12 0V5"/>',
  '<path d="M6 17v-6a6 6 0 0 1 12 0v6"/>',
  '<path d="M8 4.5v13a6.5 6.5 0 0 0 0-13z"/>',
  '<path d="M16 4.5v13a6.5 6.5 0 0 1 0-13z"/>',
  '<path d="M6 5h12L6 17h12"/>',
  '<path d="M15 4v9.5a4 4 0 0 1-8 0"/>',
  '<path d="M12 18V4.5M7 9.5l5-5 5 5"/>',
  '<path d="M6 4.5h12L6 17.5h12z"/>',
  '<path d="M12 4v14M5.9 7.5l12.2 7M18.1 7.5L5.9 14.5"/>',
  '<path d="M17 6.5a5 3 0 1 0-5 4.5 5 3 0 1 1-5 4.5"/>',
];
const MARKS = ['', '<circle cx="12" cy="11" r="1.9" fill="currentColor" stroke="none"/>', '<path d="M7 21.2h10"/>'];
export const GLYPHS = [];
for (let m = 0; m < MARKS.length; m++) for (let b = 0; b < BASES.length; b++) GLYPHS.push(BASES[b] + MARKS[m]);
export const glyphSvg = (i) => `<svg class="glyph" viewBox="0 0 24 23" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[i]}</g></svg>`;

const CODEWORDS = ['THE', 'AND', 'OF', 'TO', 'FOR', 'WITH', 'THAT', 'YOUR', 'SEND', 'THIS', 'LETTER', 'QUEEN', 'KING', 'FRIENDS', 'BY', 'IS', 'WILL', 'BE', 'MY', 'IN', 'ARE', 'NOT'];
const GRADE = [
  { nulls: 2, words: 4, pNull: 0.08, min: 70, max: 220 },
  { nulls: 4, words: 6, pNull: 0.12, min: 80, max: 240 },
  { nulls: 5, words: 8, pNull: 0.16, min: 90, max: 260 },
];

function build(rng, source, grade, forcedWords) {
  const g = GRADE[grade];
  const words = normalize(source.text).replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const w of words) if (CODEWORDS.includes(w)) freq[w] = (freq[w] || 0) + 1;
  const code = forcedWords || Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, g.words).map((x) => x[0]);
  const letters = [...new Set(words.filter((w) => !code.includes(w)).join(''))];
  const glyphs = shuffle(rng, GLYPHS.map((_, i) => i));
  const truth = {};
  const glyphOf = {};
  let gi = 0;
  for (const l of letters) { glyphOf[l] = glyphs[gi]; truth[glyphs[gi]] = { kind: 'letter', v: l }; gi++; }
  for (const w of code) { glyphOf[w] = glyphs[gi]; truth[glyphs[gi]] = { kind: 'word', v: w }; gi++; }
  const nullGlyphs = [];
  for (let i = 0; i < g.nulls; i++) { nullGlyphs.push(glyphs[gi]); truth[glyphs[gi]] = { kind: 'null' }; gi++; }
  const tokens = words.map((w) => {
    if (code.includes(w)) return [{ g: glyphOf[w] }];
    const out = [];
    for (const c of w) {
      if (rng() < g.pNull * 0.5) out.push({ g: pick(rng, nullGlyphs) });
      out.push({ g: glyphOf[c] });
      if (rng() < g.pNull * 0.5) out.push({ g: pick(rng, nullGlyphs) });
    }
    return out;
  });
  // Make sure every null shows up at least twice.
  for (const ng of nullGlyphs) {
    for (let k = 0; k < 2; k++) {
      const w = tokens[Math.floor(rng() * tokens.length)];
      if (w.length === 1 && truth[w[0].g].kind === 'word') continue;
      w.splice(1 + Math.floor(rng() * Math.max(1, w.length - 1)), 0, { g: ng });
    }
  }
  const decoys = shuffle(rng, CODEWORDS.filter((w) => !code.includes(w))).slice(0, Math.max(3, 10 - code.length));
  const palette = shuffle(rng, [...code, ...decoys]).sort();
  return { source, tokens, truth, palette, grade };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'tudor', used, minLetters: g.min, maxLetters: g.max, realShare: 0.35 });
  return build(rng, source, grade);
}

export function makeCase(rng) {
  const source = { id: 'case-babington', text: 'The six gentlemen are ready to do the deed. Send me their names by the brewer, and burn this letter when you have read it.', work: 'A letter in the style of the Babington plot, invented for this case', invented: true };
  return build(rng, source, 0, ['THE', 'SEND', 'THIS', 'LETTER']);
}

export const layout = 'fill';

export const coachSteps = [
  { text: 'Each symbol is a letter, a whole word, or a null that means nothing. Tap a symbol to select it.', until: 'select' },
  { text: 'A symbol standing alone between gaps is probably a whole word. Try the word chips above the keyboard.', until: 'word' },
  { text: 'Nulls are scattered at random, so they break the shapes of real words. When a symbol makes nonsense everywhere, mark it Null.', until: 'null' },
  { text: 'Now count the rest, as al-Kindi did. The commonest letter symbol is probably E.' },
];

export const keyLine = (pz) => { const k = Object.values(pz.truth); return `${k.filter((x) => x.kind === 'letter').length} letter symbols, ${k.filter((x) => x.kind === 'word').length} code words, ${k.filter((x) => x.kind === 'null').length} nulls`; };

export function mount(root, pz, api, saved) {
  const guess = { ...(saved?.guess || {}) }; // glyph → { kind, v }
  const flat = pz.tokens.flat();
  const cnt = {};
  for (const t of flat) cnt[t.g] = (cnt[t.g] || 0) + 1;
  const order = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([g, n]) => [+g, n]);
  let sel = saved?.sel ?? order[0][0];
  let done = false;
  let just = null;

  const msg = h('div.msg-scroll.tall');
  const barsEl = h('div.bars-wrap');
  const prompt = h('div.prompt');
  const status = h('div.status-line', { 'aria-live': 'polite' });
  const chips = h('div.chips', { role: 'group', 'aria-label': 'Code words' });
  const kb = keyboard((l) => set({ kind: 'letter', v: l }), {
    state: (l) => {
      const owner = Object.keys(guess).find((g) => guess[g].kind === 'letter' && guess[g].v === l);
      if (guess[sel]?.kind === 'letter' && guess[sel].v === l) return { tone: 'on' };
      if (owner != null) return { tone: 'used', aria: `${l}, used` };
      return {};
    },
    extra: [
      { text: 'Null', label: 'Mark as a null', span: 1.5, onclick: () => set({ kind: 'null' }) },
      { icon: 'eraser', label: 'Clear this symbol', span: 1.2, onclick: () => { delete guess[sel]; render(); } },
    ],
  });

  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The letter'), status), msg),
    h('section.panel.tools', barsEl, prompt),
    h('section.kb-wrap', chips, kb.el),
  );

  function set(v) {
    if (done) return;
    if (v.kind !== 'null') for (const g of Object.keys(guess)) if (guess[g].kind === v.kind && guess[g].v === v.v) delete guess[g];
    guess[sel] = v;
    just = sel;
    api.event(v.kind === 'word' ? 'word' : v.kind === 'null' ? 'null' : 'assign');
    const next = order.find(([g]) => !guess[g]);
    if (next) sel = next[0];
    render(); check();
  }
  function check() {
    api.save({ guess, sel });
    const all = Object.keys(pz.truth);
    const filled = all.every((g) => guess[g]);
    const ok = (g) => guess[g] && guess[g].kind === pz.truth[g].kind && (pz.truth[g].kind === 'null' || guess[g].v === pz.truth[g].v);
    const wrong = all.filter((g) => guess[g] && !ok(g)).length;
    if (filled && !wrong) { done = true; msg.classList.add('solved-pulse'); setTimeout(() => api.solved(), 500); return; }
    status.textContent = filled ? `All filled, but ${wrong} ${wrong === 1 ? 'symbol is' : 'symbols are'} wrong.` : `${all.filter((g) => guess[g]).length} of ${all.length} symbols`;
  }
  function label(g) {
    const x = guess[g];
    if (!x) return '';
    if (x.kind === 'null') return '∅';
    return x.kind === 'word' ? x.v.toLowerCase() : x.v;
  }
  function render() {
    const words = pz.tokens.map((w) => w.map((t) => {
      const x = guess[t.g];
      const tone = [t.g === sel ? 'sel' : '', x ? 'set' : 'blank', x?.kind === 'null' ? 'null' : '', x?.kind === 'word' ? 'word' : '', String(t.g) === String(just) ? 'pop' : ''].join(' ').trim();
      return { g: t.g, c: '', p: label(t.g), tone, onclick: () => { sel = t.g; api.event('select'); render(); }, aria: `Symbol ${t.g}${x ? `, read as ${label(t.g)}` : ''}` };
    }));
    msg.replaceChildren(pairText(words, { glyph: glyphSvg }));
    just = null;
    barsEl.replaceChildren(
      h('div.bars-head', h('span', 'Commonest symbols'), h('span.mute', `${order.length} different`)),
      bars(order.slice(0, 14).map(([g, n]) => ({ label: String(g), html: glyphSvg(g), value: n, n: label(g).slice(0, 3), tone: g === sel ? 'on' : guess[g] ? 'set' : '' })), { height: 40, onPick: (x) => { sel = +x.label; render(); } }),
    );
    const pct = Math.round((100 * cnt[sel]) / flat.length);
    prompt.replaceChildren(h('span.prompt-glyph', { html: glyphSvg(sel) }), h('span', ` appears ${cnt[sel]} times (${pct}%). `, h('span.mute', guess[sel] ? `Read as ${guess[sel].kind === 'null' ? 'a null' : label(sel)}.` : 'Letter, word or null?')));
    chips.replaceChildren(...pz.palette.map((w) => {
      const on = guess[sel]?.kind === 'word' && guess[sel].v === w;
      const used = Object.keys(guess).some((g) => guess[g].kind === 'word' && guess[g].v === w);
      return h('button.chip', { type: 'button', class: on ? 'on' : used ? 'used' : '', onclick: () => { haptic(); set({ kind: 'word', v: w }); } }, w.toLowerCase());
    }));
    kb.refresh();
  }
  render(); check();

  function nudge() {
    const all = Object.keys(pz.truth).map(Number);
    const ok = (g) => guess[g] && guess[g].kind === pz.truth[g].kind && (pz.truth[g].kind === 'null' || guess[g].v === pz.truth[g].v);
    const wrong = all.filter((g) => guess[g] && !ok(g)).length;
    if (wrong) return `${wrong === 1 ? 'One of your symbols is' : `${wrong} of your symbols are`} wrong. Look for words that can’t be English.`;
    const alone = pz.tokens.find((w) => w.length === 1 && !guess[w[0].g] && pz.truth[w[0].g].kind === 'word');
    if (alone) { sel = alone[0].g; render(); return 'The symbol now selected stands alone between gaps, so it’s a whole word. Read the words around it.'; }
    const nulls = all.filter((g) => pz.truth[g].kind === 'null');
    const found = nulls.filter((g) => guess[g]).length;
    if (found < nulls.length) return `This letter has ${nulls.length} nulls and you’ve marked ${found}. A null is fairly rare, turns up in the middle of words, and leaves them one letter too long.`;
    const next = order.find(([g]) => !guess[g]);
    if (!next) return 'Every symbol is placed.';
    sel = next[0]; render();
    return `The nulls and code words are out of the way. The symbol now selected appears ${next[1]} times: start with the commonest English letters you haven’t used.`;
  }

  return {
    nudge,
    hint() {
      const all = Object.keys(pz.truth).map(Number).sort((a, b) => cnt[b] - cnt[a]);
      const ok = (g) => guess[g] && guess[g].kind === pz.truth[g].kind && (pz.truth[g].kind === 'null' || guess[g].v === pz.truth[g].v);
      const target = all.find((g) => guess[g] && !ok(g)) ?? (pz.truth[sel] && !ok(sel) ? sel : all.find((g) => !guess[g]));
      if (target == null) return 'Nothing left to hint.';
      sel = target;
      const t = pz.truth[target];
      set(t.kind === 'null' ? { kind: 'null' } : { kind: t.kind, v: t.v });
      return t.kind === 'null' ? 'That symbol is a null.' : t.kind === 'word' ? `That symbol means “${t.v.toLowerCase()}”.` : `That symbol is ${t.v}.`;
    },
    reveal() { for (const g of Object.keys(pz.truth)) guess[g] = pz.truth[g]; render(); },
  };
}
