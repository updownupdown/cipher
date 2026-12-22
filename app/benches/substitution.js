// Al-Kindi's bench: a simple substitution, solved by counting.
import { h, A, lettersOnly, normalize, groups } from '../util.js';
import { randomKey, substitute } from '../crypto.js';
import { plaintextFor, passageById } from '../corpus.js';
import { counts, EN_ORDER } from '../english.js';
import { keyboard, bars, pairText, icon, haptic } from '../kit.js';
import { fits } from '../words.js';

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

export const layout = 'fill';

export const coachSteps = [
  { text: 'Tap any letter in the message to select it. The bars show how often each cipher letter appears.', until: 'select' },
  { text: 'The tallest bar is probably E. Select that letter, then tap E on the keyboard.', until: 'assign' },
  { text: 'Now try T and H: look for a three-letter word that repeats. THE is the commonest word in English.', until: 'five' },
  { text: 'Short words help: one-letter words are A or I, and a doubled pair is often SS, EE, TT or LL. Keep going.' },
];

export const keyLine = (pz) => `Cipher alphabet: ${pz.key}`;

export function mount(root, pz, api, saved) {
  const guess = { ...pz.given, ...(saved?.guess || {}) };
  const locked = new Set(Object.keys(pz.given));
  const cipherLetters = lettersOnly(pz.cipherDisplay);
  const cnt = counts(cipherLetters);
  const order = Object.entries(cnt).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  let sel = saved?.sel || order.find(([c]) => !guess[c])?.[0] || order[0][0];
  let done = false;
  const cWords = pz.cipherDisplay.split(' ').map((w) => w.replace(/[^A-Z]/g, ''));
  let selWord = null;
  let just = new Set();
  const spaced = pz.cipherDisplay.includes(' ') && pz.grade < 2;

  const msg = h('div.msg-scroll.tall');
  const barsEl = h('div.bars-wrap');
  const prompt = h('div.prompt');
  const fitRow = h('div.fit-row');
  const status = h('div.status-line', { 'aria-live': 'polite' });

  const kb = keyboard((l) => assign(l), {
    state: (l) => {
      const owner = Object.keys(guess).find((c) => guess[c] === l);
      if (guess[sel] === l) return { tone: 'on', sub: sel.toLowerCase(), aria: `${l}, chosen for ${sel}` };
      if (owner) return { tone: 'used', sub: owner.toLowerCase(), aria: `${l}, used for ${owner}` };
      return {};
    },
    extra: [{ text: 'Clear', icon: 'eraser', label: 'Clear this letter', span: 1.6, onclick: () => unassign() }],
  });

  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The intercept'), status), msg),
    h('section.panel.tools', barsEl, prompt, fitRow),
    h('section.kb-wrap', kb.el),
  );

  function selectLetter(c, wi = null) { sel = c; selWord = wi; api.event('select'); render(); }

  function applyWord(cw, w) {
    for (let i = 0; i < w.length; i++) {
      const c = cw[i], p = w[i];
      if (locked.has(c)) continue;
      for (const k of Object.keys(guess)) if (guess[k] === p && k !== c && !locked.has(k)) delete guess[k];
      guess[c] = p;
    }
    just = new Set(cw);
    haptic(10); api.event('assign'); api.event('five');
    render(); check();
  }

  function assign(l) {
    if (done) return;
    if (locked.has(sel)) { status.textContent = `${sel} was given: it stays ${guess[sel]}.`; return; }
    for (const c of Object.keys(guess)) if (guess[c] === l && !locked.has(c)) delete guess[c];
    if (Object.values(guess).includes(l)) { status.textContent = `${l} is already given.`; return; }
    guess[sel] = l;
    just = new Set([sel]);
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
    const words = pz.cipherDisplay.split(' ').map((w, wi) => [...w].map((c) => {
      if (!/[A-Z]/.test(c)) return { c, p: c, tone: 'punct' };
      const g = guess[c];
      const tone = [c === sel ? 'sel' : '', wi === selWord ? 'inword' : '', g ? 'set' : 'blank', locked.has(c) ? 'given' : '', just.has(c) ? 'pop' : ''].join(' ').trim();
      return { c, p: g || '', tone, onclick: () => selectLetter(c, wi), aria: `Cipher ${c}${g ? `, read as ${g}` : ''}` };
    }));
    msg.replaceChildren(pairText(words));
    just = new Set();
    const top = order.slice(0, 14);
    barsEl.replaceChildren(
      h('div.bars-head', h('span', 'Commonest in this message'), h('span.mute', `English: ${EN_ORDER.slice(0, 8).split('').join(' ')}`)),
      bars(top.map(([c, n]) => ({ label: c, value: n, n: guess[c] ? guess[c].toLowerCase() : '', tone: c === sel ? 'on' : guess[c] ? 'set' : '' })), { height: 46, onPick: (x) => selectLetter(x.label) }),
    );
    const pct = Math.round((100 * (cnt[sel] || 0)) / cipherLetters.length);
    prompt.replaceChildren(h('span', h('b.mono', sel), ` appears ${cnt[sel] || 0} times (${pct}%). `, guess[sel] ? h('span.mute', `You read it as ${guess[sel]}.`) : h('span.mute', 'What is it?')));
    renderFits();
    kb.refresh();
  }
  function renderFits() {
    fitRow.replaceChildren();
    if (!spaced || selWord == null) return;
    const cw = cWords[selWord];
    if (!cw || cw.length < 2 || cw.length > 12) return;
    const all = fits(cw, Object.fromEntries(Object.entries(guess).filter(([c]) => !cw.includes(c) || true)));
    const filled = [...cw].every((c) => guess[c]);
    if (filled) return;
    const list = all.slice(0, 10);
    fitRow.append(h('span.fit-l', list.length ? `Fits ${cw.length}-letter word:` : 'No common word fits these letters.'),
      ...list.map((w) => h('button.chip.sm', { type: 'button', onclick: () => applyWord(cw, w) }, w.toLowerCase())));
  }
  render(); check();

  /** A pointer to where to look, worked out from the board. It never fills anything in. */
  function nudge() {
    const present = Object.keys(pz.truth);
    const wrong = present.filter((c) => guess[c] && guess[c] !== pz.truth[c]);
    if (wrong.length) return `${wrong.length === 1 ? 'One of your letters is' : `${wrong.length} of your letters are`} wrong. Look for a word that can’t be English, and doubt the letter you were least sure of.`;
    const open = (c) => !guess[c];
    const top = order[0][0];
    if (open(top) && pz.truth[top] === 'E') return `${top} stands well clear as the commonest letter. Which letter is commonest in English?`;
    if (spaced) {
      const seen = {};
      for (const w of cWords) if (w) seen[w] = (seen[w] || 0) + 1;
      const plainOf = (w) => [...w].map((c) => pz.truth[c]).join('');
      const the = Object.keys(seen).find((w) => plainOf(w) === 'THE');
      if (the && [...the].some(open)) return seen[the] > 1 ? `The three-letter word ${the} appears ${seen[the]} times. What is the commonest three-letter word in English?` : `Look at the word ${the}. Three letters, ending in a very common one.`;
      const one = Object.keys(seen).find((w) => w.length === 1 && open(w));
      if (one) return `${one} stands alone as a word. Only two letters do that in English.`;
      const near = Object.keys(seen).filter((w) => w.length > 2 && [...new Set(w)].filter(open).length === 1).sort((a, b) => b.length - a.length)[0];
      if (near) {
        selWord = cWords.indexOf(near); sel = [...near].find(open); render();
        return `One word is nearly done: ${[...near].map((c) => guess[c] || '_').join('')}. It’s selected for you.`;
      }
    }
    const dbl = cWords.map((w) => w.match(/(.)\1/)?.[1]).find((c) => c && open(c));
    if (dbl && spaced) return `${dbl}${dbl} is a doubled letter. The usual pairs are LL, SS, EE, OO and TT.`;
    const next = order.find(([c]) => open(c));
    return next ? `${next[0]} is the commonest letter you haven’t read yet (${next[1]} times). The commonest English letters you haven’t used are ${[...EN_ORDER].filter((l) => !Object.values(guess).includes(l)).slice(0, 4).join(', ')}.` : 'Every letter is placed.';
  }

  return {
    nudge,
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
