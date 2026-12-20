// Al-Kindi's bench: a simple substitution, solved by counting.
import { h, A, lettersOnly, normalize, groups } from '../util.js';
import { randomKey, substitute } from '../crypto.js';
import { plaintextFor, passageById } from '../corpus.js';
import { counts, EN_ORDER } from '../english.js';
import { keyboard, bars, pairText, icon } from '../kit.js';

const GRADE = [
  { min: 90, max: 260, spaced: true, givens: 2 },
  { min: 90, max: 260, spaced: true, givens: 0 },
  { min: 110, max: 260, spaced: false, givens: 0 },
];

function build(source, key, grade, spaced, givens) {
  const text = normalize(source.text);
  const plainDisplay = spaced ? text : groups(lettersOnly(text), 5);
  const cipherDisplay = substitute(plainDisplay, key);
  const truth = {};
  for (const p of new Set(lettersOnly(plainDisplay))) truth[key[p.charCodeAt(0) - 65]] = p;
  // Give the commonest plain letters, as a first nudge.
  const given = {};
  const c = counts(lettersOnly(plainDisplay));
  const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, givens).map((x) => x[0]);
  for (const p of top) given[key[p.charCodeAt(0) - 65]] = p;
  return { source, key, plainDisplay, cipherDisplay, truth, given, grade };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { used, minLetters: g.min, maxLetters: g.max, realShare: 1 });
  return build(source, randomKey(rng), grade, g.spaced, g.givens);
}

export function makeCase() {
  const key = 'QWJMZXKRTPOVLDAYBNUGIECSHF';
  return build(passageById['poe-goldbug'], key, 0, true, 0);
}

export const coachSteps = [
  { text: 'Tap any letter in the message to select it. The bars show how often each cipher letter appears.', until: 'select' },
  { text: 'The tallest bar is probably E. Select that letter, then tap E on the keyboard.', until: 'assign' },
  { text: 'Now try T and H: look for a three-letter word that repeats. THE is the commonest word in English.', until: 'five' },
  { text: 'Short words help: one-letter words are A or I, and a doubled pair is often SS, EE, TT or LL. Keep going.' },
];

export function mount(root, pz, api, saved) {
  const guess = { ...pz.given, ...(saved?.guess || {}) };
  const locked = new Set(Object.keys(pz.given));
  const cipherLetters = lettersOnly(pz.cipherDisplay);
  const cnt = counts(cipherLetters);
  const order = Object.entries(cnt).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  let sel = saved?.sel || order.find(([c]) => !guess[c])?.[0] || order[0][0];
  let done = false;

  const msg = h('div.msg-scroll.tall');
  const barsEl = h('div.bars-wrap');
  const prompt = h('div.prompt');
  const status = h('div.status-line', { 'aria-live': 'polite' });

  const kb = keyboard((l) => assign(l), {
    state: (l) => {
      const owner = Object.keys(guess).find((c) => guess[c] === l);
      if (guess[sel] === l) return { tone: 'on', sub: sel.toLowerCase(), aria: `${l}, chosen for ${sel}` };
      if (owner) return { tone: 'used', sub: owner.toLowerCase(), aria: `${l}, used for ${owner}` };
      return {};
    },
    extra: [{ text: 'Clear', icon: 'eraser', label: 'Clear this letter', span: 2, onclick: () => unassign() }],
  });

  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The intercept'), status), msg),
    h('section.panel.tools', barsEl, prompt),
    h('section.kb-wrap', kb.el),
  );

  function selectLetter(c) { sel = c; api.event('select'); render(); }

  function assign(l) {
    if (done) return;
    if (locked.has(sel)) { status.textContent = `${sel} was given: it stays ${guess[sel]}.`; return; }
    for (const c of Object.keys(guess)) if (guess[c] === l && !locked.has(c)) delete guess[c];
    if (Object.values(guess).includes(l)) { status.textContent = `${l} is already given.`; return; }
    guess[sel] = l;
    api.event('assign');
    if (Object.keys(guess).length - locked.size >= 3) api.event('five');
    // Move on to the commonest letter still blank.
    const next = order.find(([c]) => !guess[c]);
    if (next) sel = next[0];
    render();
    check();
  }
  function unassign() { if (!locked.has(sel)) { delete guess[sel]; render(); } }

  function check() {
    const present = Object.keys(pz.truth);
    const filled = present.every((c) => guess[c]);
    const wrong = present.filter((c) => guess[c] && guess[c] !== pz.truth[c]).length;
    api.save({ guess, sel });
    if (filled && !wrong) { done = true; msg.classList.add('solved-pulse'); setTimeout(() => api.solved(), 500); return; }
    if (filled) status.textContent = `Every letter is filled, but ${wrong} ${wrong === 1 ? 'is' : 'are'} wrong.`;
    else status.textContent = `${present.filter((c) => guess[c]).length} of ${present.length} letters`;
  }

  function render() {
    const words = pz.cipherDisplay.split(' ').map((w) => [...w].map((c) => {
      if (!/[A-Z]/.test(c)) return { c, p: c, tone: 'punct' };
      const g = guess[c];
      const tone = [c === sel ? 'sel' : '', g ? 'set' : 'blank', locked.has(c) ? 'given' : ''].join(' ').trim();
      return { c, p: g || '', tone, onclick: () => selectLetter(c), aria: `Cipher ${c}${g ? `, read as ${g}` : ''}` };
    }));
    msg.replaceChildren(pairText(words));
    const top = order.slice(0, 14);
    barsEl.replaceChildren(
      h('div.bars-head', h('span', 'Commonest in this message'), h('span.mute', `English: ${EN_ORDER.slice(0, 8).split('').join(' ')}`)),
      bars(top.map(([c, n]) => ({ label: c, value: n, n: guess[c] ? guess[c].toLowerCase() : '', tone: c === sel ? 'on' : guess[c] ? 'set' : '' })), { height: 46, onPick: (x) => selectLetter(x.label) }),
    );
    const pct = Math.round((100 * (cnt[sel] || 0)) / cipherLetters.length);
    prompt.replaceChildren(h('span', h('b.mono', sel), ` appears ${cnt[sel] || 0} times (${pct}%). `, guess[sel] ? h('span.mute', `You read it as ${guess[sel]}.`) : h('span.mute', 'What is it?')));
    kb.refresh();
  }
  render(); check();

  return {
    hint() {
      const present = Object.keys(pz.truth).sort((a, b) => cnt[b] - cnt[a]);
      const wrong = present.find((c) => guess[c] && guess[c] !== pz.truth[c]);
      const target = wrong || (guess[sel] !== pz.truth[sel] && pz.truth[sel] ? sel : present.find((c) => !guess[c]));
      if (!target) return 'Nothing left to hint.';
      for (const c of Object.keys(guess)) if (guess[c] === pz.truth[target] && !locked.has(c)) delete guess[c];
      guess[target] = pz.truth[target];
      locked.add(target);
      sel = target;
      render(); check();
      return wrong ? `${target} was wrong: it is ${pz.truth[target]}.` : `${target} is ${pz.truth[target]}.`;
    },
    reveal() { Object.assign(guess, pz.truth); render(); },
  };
}

export { icon };
