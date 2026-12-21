// Caesar's shift: turn the wheel until the message reads.
import { h, A, mod, lettersOnly, normalize, randInt, groups } from '../util.js';
import { shift } from '../crypto.js';
import { plaintextFor } from '../corpus.js';
import { counts } from '../english.js';
import { haptic, pairText, sheet, icon } from '../kit.js';

const GRADE = [
  { min: 25, max: 90, spaced: true },
  { min: 60, max: 160, spaced: true },
  { min: 60, max: 180, spaced: false },
];

function build(source, k, grade, spaced) {
  const text = normalize(source.text);
  const plainDisplay = spaced ? text : groups(lettersOnly(text), 5);
  return { source, key: k, plainDisplay, cipherDisplay: shift(plainDisplay, k), grade };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'rome', used, minLetters: g.min, maxLetters: g.max, realShare: 0.55 });
  return build(source, 1 + randInt(rng, 25), grade, g.spaced);
}

export function makeCase() {
  return build({ id: 'suetonius', by: 'Suetonius', work: 'The Lives of the Caesars, translated by J. C. Rolfe', year: 1914, text: 'If he had anything confidential to say, he wrote it in cipher, that is, by so changing the order of the letters of the alphabet, that not a word could be made out.' }, 3, 0, true);
}

export const coachSteps = [
  { text: 'The inner ring holds the cipher letters. Turn it, and every letter in the message moves with it.', until: 'turn' },
  { text: 'Watch the top line of the message. Suetonius says Caesar used a shift of three: try putting D under A.', until: 'near' },
  { text: 'Every letter moved three places. That’s the whole key.' },
];

export const keyLine = (pz) => `Shift ${pz.key}: A becomes ${A[pz.key]}`;

export function mount(root, pz, api) {
  let d = 0;
  let done = false;
  let timer = null;

  const R = 120;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-130 -130 260 260');
  svg.setAttribute('class', 'wheel');
  svg.setAttribute('role', 'img');
  const outer = document.createElementNS(svg.namespaceURI, 'g');
  const inner = document.createElementNS(svg.namespaceURI, 'g');
  inner.setAttribute('class', 'wheel-inner');
  const ring = (r, cls) => { const c = document.createElementNS(svg.namespaceURI, 'circle'); c.setAttribute('r', r); c.setAttribute('class', cls); return c; };
  svg.append(ring(R, 'w-out'), ring(R - 28, 'w-mid'), ring(R - 56, 'w-in'));
  const text = (g, l, r, i, cls) => {
    const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
    const t = document.createElementNS(svg.namespaceURI, 'text');
    t.setAttribute('x', (Math.cos(a) * r).toFixed(1));
    t.setAttribute('y', (Math.sin(a) * r).toFixed(1));
    t.setAttribute('class', cls);
    t.setAttribute('transform', `rotate(${(i / 26) * 360} ${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)})`);
    t.textContent = l;
    g.append(t);
  };
  [...A].forEach((l, i) => text(outer, l, R - 14, i, 'w-plain'));
  [...A].forEach((l, i) => text(inner, l, R - 42, i, 'w-cipher'));
  const tick = document.createElementNS(svg.namespaceURI, 'path');
  tick.setAttribute('d', `M0 ${-R - 4} L0 ${-R + 58}`);
  tick.setAttribute('class', 'w-tick');
  const hub = ring(30, 'w-hub');
  const hubText = document.createElementNS(svg.namespaceURI, 'text');
  hubText.setAttribute('class', 'w-hubtext');
  hubText.setAttribute('y', '6');
  svg.append(outer, inner, tick, hub, hubText);

  const msg = h('div.msg-scroll.shift-msg');
  const keyLine = h('div.key-line');
  const wheelWrap = h('div.wheel-wrap', svg);

  const controls = h('div.wheel-ctrls',
    h('button.round-btn', { type: 'button', 'aria-label': 'Turn back one', onclick: () => turn(d - 1) }, icon('left')),
    keyLine,
    h('button.round-btn', { type: 'button', 'aria-label': 'Turn forward one', onclick: () => turn(d + 1) }, icon('right')));

  root.append(
    h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The message'), h('button.link-btn', { type: 'button', onclick: tryAll }, 'Try all 25')), msg),
    h('section.wheel-panel', wheelWrap, controls),
  );

  // Drag to turn.
  let drag = null;
  const angleOf = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
  svg.addEventListener('pointerdown', (e) => { drag = { a: angleOf(e), d }; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging'); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    let da = angleOf(e) - drag.a;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    const steps = Math.round((-da / (2 * Math.PI)) * 26);
    const nd = mod(drag.d + steps, 26);
    if (nd !== d) turn(nd, true);
  });
  const end = () => { drag = null; svg.classList.remove('dragging'); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.tabIndex = 0;
  svg.setAttribute('aria-label', 'Cipher wheel. Use the arrow keys to turn it.');
  svg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { turn(d + 1); e.preventDefault(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { turn(d - 1); e.preventDefault(); } });

  function turn(nd, fromDrag = false) {
    nd = mod(nd, 26);
    if (nd === d && !fromDrag) return;
    d = nd;
    haptic(5);
    api.event('turn');
    render();
  }

  function render() {
    inner.setAttribute('transform', `rotate(${(-d / 26) * 360})`);
    hubText.textContent = d ? `+${d}` : '0';
    keyLine.replaceChildren(h('span.kl-a', 'A'), h('span.kl-arrow', '→'), h('span.kl-b', A[d]), h('span.kl-n', `shift ${d}`));
    const plain = shift(pz.cipherDisplay, -d);
    const words = pz.cipherDisplay.split(' ').map((w, wi, arr) => {
      const off = arr.slice(0, wi).reduce((s, x) => s + x.length + 1, 0);
      return [...w].map((c, i) => ({ c, p: plain[off + i], tone: /[A-Z]/.test(c) ? '' : 'punct' }));
    });
    msg.replaceChildren(pairText(words));
    clearTimeout(timer);
    if (d === pz.key && !done) {
      api.event('near');
      msg.classList.add('solved-pulse');
      timer = setTimeout(() => { done = true; api.solved(); }, 600);
    } else msg.classList.remove('solved-pulse');
  }

  function tryAll() {
    api.event('tryall');
    const sample = lettersOnly(pz.cipherDisplay).slice(0, 22);
    const list = h('div.brute');
    for (let k = 1; k < 26; k++) {
      list.append(h('button.brute-row', { type: 'button', class: k === d ? 'on' : '', onclick: () => { s.close(); turn(k); } }, h('span.brute-k', `+${k}`), h('span.brute-t', shift(sample, -k).toLowerCase())));
    }
    const s = sheet(h('div', h('h2.sheet-title', 'Every shift at once'), h('p.small.mute', 'Brute force: only one line should read.'), list), { label: 'All 25 shifts' });
  }

  render();
  return {
    hint(n) {
      const c = counts(lettersOnly(pz.cipherDisplay));
      const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
      if (n === 0) return `The commonest letter here is ${top}. If it stands for E, the shift is ${mod(top.charCodeAt(0) - 69, 26)}.`;
      turn(pz.key); return 'Turned to the right shift.';
    },
    reveal() { turn(pz.key); },
    destroy() { clearTimeout(timer); },
  };
}
