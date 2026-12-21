// The scytale: find the rod thickness that makes the strip read.
import { h, lettersOnly, randInt } from '../util.js';
import { scytaleEncrypt, scytaleGrid } from '../crypto.js';
import { plaintextFor } from '../corpus.js';
import { englishScore } from '../english.js';
import { stepper, haptic } from '../kit.js';

const GRADE = [
  { min: 30, max: 60, keys: [3, 6], range: [2, 8], glow: true },
  { min: 55, max: 100, keys: [4, 9], range: [2, 10], glow: false },
  { min: 85, max: 150, keys: [5, 12], range: [2, 14], glow: false },
];

function build(source, key, grade) {
  const plain = lettersOnly(source.text);
  const cipher = scytaleEncrypt(plain, key);
  const g = GRADE[grade];
  return { source, key, cipher, plain: cipher.length > plain.length ? plain.padEnd(cipher.length, 'X') : plain, range: g.range, glow: g.glow, grade };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'sparta', used, minLetters: g.min, maxLetters: g.max, realShare: 0.45 });
  const key = g.keys[0] + randInt(rng, g.keys[1] - g.keys[0] + 1);
  return build(source, key, grade);
}

export function makeCase() {
  return build({ id: 'case-scytale', text: 'Lysander, come home at once. The ephors command it.', work: 'A recall order, in the spirit of Plutarch’s story', invented: true }, 5, 0);
}

export const coachSteps = [
  { text: 'The strip is the message, unwound. Its letters are all correct; only their order is scrambled.', until: 'rod' },
  { text: 'You changed the rod. Each row is one line written along the rod. Keep trying thicknesses until a row reads as words.', until: 'near' },
  { text: 'That’s it. Read the rows from top to bottom.' },
];

export const keyLine = (pz) => `Rod: ${pz.key} letters per turn`;

export function mount(root, pz, api) {
  let rod = pz.range[0] + 1;
  if (rod === pz.key) rod++;
  let done = false;
  let timer = null;

  const strip = h('div.strip', { 'aria-label': `The strip: ${pz.cipher}` }, ...[...pz.cipher].map((c) => h('span', c)));
  const gridEl = h('div.rod-grid');
  const rodHint = h('p.small.mute');
  const st = stepper({ value: rod, min: pz.range[0], max: pz.range[1], label: 'Letters per turn', onChange: (v) => { rod = v; slider.value = v; api.event('rod'); render(); } });
  const slider = h('input.range', { type: 'range', min: pz.range[0], max: pz.range[1], value: rod, 'aria-label': 'Rod thickness', oninput: (e) => { rod = +e.target.value; st.set(rod); haptic(4); api.event('rod'); render(); } });

  root.append(
    h('section.panel.strip-panel', h('div.panel-head', h('span.eyebrow', 'The strip'), h('span.small.mute', `${pz.cipher.length} letters`)), h('div.strip-scroll', strip)),
    h('section.panel', h('div.panel-head', h('span.eyebrow', 'Wound on the rod'), rodHint), h('div.rod-scroll', gridEl)),
    h('section.panel.controls', h('div.ctrl-row', h('span.ctrl-label', 'Letters per turn'), st.el), slider),
  );

  function render() {
    const rows = scytaleGrid(pz.cipher, rod);
    gridEl.replaceChildren();
    gridEl.style.setProperty('--rows', rows.length);
    rows.forEach((row, r) => {
      const t = 0.5 - Math.abs((r + 0.5) / rows.length - 0.5);
      const good = pz.glow && englishScore(row) > 0.55 && row.trim().length > 3;
      const line = h('div.rod-row', { class: good ? 'warm' : '', style: { '--shade': (0.55 + t).toFixed(2) } });
      for (const c of row) line.append(h('span', c));
      gridEl.append(line);
    });
    const cols = Math.ceil(pz.cipher.length / rod);
    rodHint.textContent = `${rod} rows of ${cols}`;
    clearTimeout(timer);
    if (rod === pz.key && !done) {
      api.event('near');
      gridEl.classList.add('solved-pulse');
      timer = setTimeout(() => { done = true; api.solved(); }, 650);
    } else gridEl.classList.remove('solved-pulse');
  }
  render();

  return {
    hint(n) {
      if (n === 0) {
        const len = pz.cipher.length;
        const div = [];
        for (let d = pz.range[0]; d <= pz.range[1]; d++) if (len % d === 0) div.push(d);
        return `The strip has ${len} letters, and a full rod uses every row. Rods that divide ${len} evenly: ${div.join(', ')}.`;
      }
      rod = pz.key; st.set(rod); slider.value = rod; render();
      return 'Set to the right rod.';
    },
    reveal() { rod = pz.key; st.set(rod); slider.value = rod; render(); },
    destroy() { clearTimeout(timer); },
  };
}
