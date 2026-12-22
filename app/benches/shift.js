// Caesar's shift: turn the wheel until the message reads.
import { h, A, mod, lettersOnly, normalize, randInt, groups } from '../util.js';
import { shift } from '../crypto.js';
import { plaintextFor } from '../corpus.js';
import { counts } from '../english.js';
import { haptic, pairText, sheet, icon, toast } from '../kit.js';
import { sfx } from '../sound.js';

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
  { text: 'Read the top line. If it makes sense, tap “This reads”.' },
];

export const keyLine = (pz) => `Shift ${pz.key}: A becomes ${A[pz.key]}`;

export function mount(root, pz, api) {
  let d = 0;
  let done = false;
  let turned = 0; // the ring's own rotation in steps, never wrapped, so it always turns the short way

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
    h('section.wheel-panel', wheelWrap, controls, h('button.btn.primary.wide', { type: 'button', onclick: claim }, 'This reads')),
  );

  // Drag to turn.
  let drag = null;
  const spin = (steps) => { inner.style.transform = `rotate(${(-steps / 26) * 360}deg)`; };
  // Angles are taken from where the wheel stood when the finger went down, in case the page shifts under it.
  let mid = null;
  const angleOf = (e) => Math.atan2(e.clientY - mid.y, e.clientX - mid.x);
  svg.addEventListener('pointerdown', (e) => { const r = svg.getBoundingClientRect(); mid = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; drag = { a: angleOf(e), from: turned, moved: 0 }; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging'); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const a = angleOf(e);
    let da = a - drag.a;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    drag.a = a;
    drag.moved += (-da / (2 * Math.PI)) * 26;
    const at = drag.from + drag.moved;
    spin(at); // the ring follows the finger; the letters click over at each step
    if (Math.round(at) !== turned) { turned = Math.round(at); d = mod(turned, 26); clicked(); }
  });
  const end = () => { if (!drag) return; drag = null; svg.classList.remove('dragging'); spin(turned); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.tabIndex = 0;
  svg.setAttribute('aria-label', 'Cipher wheel. Use the arrow keys to turn it.');
  svg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { turn(d + 1); e.preventDefault(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { turn(d - 1); e.preventDefault(); } });

  function turn(nd) {
    if (done) return;
    let by = mod(nd - d, 26);
    if (!by) return;
    if (by > 13) by -= 26;
    turned += by; d = mod(turned, 26);
    spin(turned);
    clicked();
  }
  function clicked() { haptic(5); sfx('tick'); api.event('turn'); render(); }

  /** The player decides when it reads; the wheel only checks. */
  function claim() {
    if (done) return;
    if (d === pz.key) { done = true; msg.classList.add('solved-pulse'); api.solved(); return; }
    sfx('wrong'); haptic(25);
    msg.classList.remove('shake'); void msg.offsetWidth; msg.classList.add('shake');
    toast(`Not yet. “${shift(pz.cipherDisplay, -d).slice(0, 14).trim().toLowerCase()}” isn’t English. Keep turning.`);
  }

  // The message is laid out once; turning the wheel only changes its letters.
  const words = pz.cipherDisplay.split(' ').map((w) => [...w].map((c) => ({ c, p: c, tone: /[A-Z]/.test(c) ? '' : 'punct' })));
  msg.append(pairText(words));
  const plainCells = [...msg.querySelectorAll('.pp')];
  const cipherChars = [...pz.cipherDisplay.replace(/ /g, '')];

  function render() {
    hubText.textContent = d ? `+${d}` : '0';
    keyLine.replaceChildren(h('span.kl-a', 'A'), h('span.kl-arrow', '→'), h('span.kl-b', A[d]), h('span.kl-n', `shift ${d}`));
    cipherChars.forEach((c, i) => { plainCells[i].textContent = shift(c, -d); });
    if (d === pz.key) api.event('near');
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
    nudge() {
      const c = counts(lettersOnly(pz.cipherDisplay));
      const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
      return `The commonest letter here is ${top}. E is the commonest in English, so try the shift that puts ${top} under E: ${mod(top.charCodeAt(0) - 69, 26)}. If that doesn’t read, try T, A or O.`;
    },
    hint() { turn(pz.key); return 'That’s the right shift. Now read it.'; },
    reveal() { turn(pz.key); },
  };
}
