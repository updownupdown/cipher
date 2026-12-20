// Enigma: set the rotors so the crib enciphers to the intercept, by hand or with the bombe.
import { h, A, mod, randInt, pick, shuffle, groups, reduceMotion } from '../util.js';
import { makeEnigma } from '../crypto.js';
import { haptic, icon, bars } from '../kit.js';

const REPORTS = [
  ['WETTERVORHERSAGE BISKAYA REGEN WIND NORDWEST VIER', 'Weather forecast, Bay of Biscay: rain, wind northwest, force four.'],
  ['WETTERBERICHT NORDSEE NEBEL SICHT ZWEI SEEMEILEN', 'Weather report, North Sea: fog, visibility two nautical miles.'],
  ['WETTER KANAL KLAR WIND OST DREI', 'Weather, the Channel: clear, wind east, force three.'],
  ['WETTERVORHERSAGE NORWEGEN SCHNEE STURM AUS NORD', 'Weather forecast, Norway: snow, a storm from the north.'],
  ['WETTERLAGE OSTSEE BEDECKT LEICHTER REGEN', 'Weather situation, Baltic: overcast, light rain.'],
  ['WETTER BRETAGNE SONNIG WIND SUEDWEST ZWEI', 'Weather, Brittany: sunny, wind southwest, force two.'],
  ['WETTERBERICHT ISLAND STURM WELLEN HOCH', 'Weather report, Iceland: storm, high waves.'],
  ['WETTER ATLANTIK NEBEL BEI NACHT KEIN WIND', 'Weather, Atlantic: fog at night, no wind.'],
  ['WETTERVORHERSAGE KANAL GEWITTER AM ABEND', 'Weather forecast, the Channel: thunderstorms in the evening.'],
  ['WETTER DEUTSCHE BUCHT FROST SICHT GUT', 'Weather, German Bight: frost, good visibility.'],
  ['WETTERBERICHT NARVIK SCHNEEFALL TEMPERATUR MINUS ACHT', 'Weather report, Narvik: snowfall, temperature minus eight.'],
  ['WETTER BISKAYA WIND WEST FUENF SEEGANG HOCH', 'Weather, Bay of Biscay: wind west, force five, heavy sea.'],
];
const CRIB = 'WETTER';
const ORDERS = [['I', 'II', 'III'], ['I', 'III', 'II'], ['II', 'I', 'III'], ['II', 'III', 'I'], ['III', 'I', 'II'], ['III', 'II', 'I']];

function build(order, start, report, known, candidates, grade) {
  const plain = report[0].replace(/ /g, 'X');
  const m = makeEnigma(order);
  const cipher = m.run(plain, start).out;
  return { source: { id: `wx-${report[0].slice(0, 20)}`, text: report[0], work: 'A weather report in the style of 1940', translation: report[1], invented: true }, order, start, plain, cipher, known, candidates, grade };
}

export function make(rng, grade) {
  const report = pick(rng, REPORTS);
  const order = grade < 2 ? ['I', 'II', 'III'] : pick(rng, ORDERS);
  const start = [randInt(rng, 26), randInt(rng, 26), randInt(rng, 26)];
  const known = grade === 0 ? [true, true, false] : grade === 1 ? [true, false, false] : [false, false, false];
  const candidates = grade === 2 ? shuffle(rng, [order, ...shuffle(rng, ORDERS.filter((o) => o.join() !== order.join())).slice(0, 2)]) : null;
  return build(order, start, report, known, candidates, grade);
}
export function makeCase() {
  return build(['I', 'II', 'III'], [1, 5, 10], REPORTS[0], [true, true, false], null, 0);
}

export const coachSteps = [
  { text: 'The intercept’s first six letters should be WETTER, enciphered. Turn the right rotor and watch how many of them match.', until: 'turn' },
  { text: 'Green letters match. Changing a rotor changes every letter, because the rotors step on each key press. Keep turning the right one.', until: 'six' },
  { text: 'All six match. The rest of the message will read with the same setting.' },
];

export function mount(root, pz, api, saved) {
  let order = saved?.order || (pz.candidates ? pz.candidates[0] : pz.order);
  let start = saved?.start || pz.start.map((v, i) => (pz.known[i] ? v : 0));
  if (!saved && !pz.known[2] && start[2] === pz.start[2]) start[2] = (start[2] + 7) % 26;
  let tape = '';
  let done = false;
  let busy = false;

  const status = h('div.status-line', { 'aria-live': 'polite' });
  const cribCard = h('section.panel.crib');
  const rotorsEl = h('div.rotors');
  const toolEl = h('div.bombe-tools');
  const lamps = h('div.lamps', { 'aria-hidden': 'true' });
  const keys = h('div.ekeys');
  const tapeEl = h('div.tape');
  root.append(
    cribCard,
    h('section.panel.rotor-panel', h('div.panel-head', h('span.eyebrow', 'Start position'), status), rotorsEl, toolEl),
    h('details.panel.machine', { open: pz.grade === 0 ? true : null }, h('summary', h('span.eyebrow', 'Try the machine'), h('span.small.mute', 'Type to see the rotors step')), lamps, keys, tapeEl),
  );

  const machine = () => makeEnigma(order);
  const cribOut = () => machine().run(CRIB, start).out;

  const QWERTZ = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
  function buildMachine() {
    lamps.replaceChildren(...QWERTZ.map((r) => h('div.lrow', ...[...r].map((c) => h('span.lamp', { dataset: { l: c } }, c)))));
    keys.replaceChildren(...QWERTZ.map((r) => h('div.krow', ...[...r].map((c) => h('button.ekey', { type: 'button', 'aria-label': `Key ${c}`, onclick: () => press(c) }, c)))));
  }
  function press(c) {
    if (tape.length > 40) tape = '';
    tape += c;
    haptic(6);
    const out = machine().run(tape, start).out;
    const lit = out[out.length - 1];
    lamps.querySelectorAll('.lamp').forEach((l) => l.classList.toggle('lit', l.dataset.l === lit));
    renderTape();
  }
  function renderTape() {
    const res = machine().run(tape, start);
    tapeEl.replaceChildren(
      h('div.tape-row', h('span.tape-l', 'In'), h('span.tape-t', tape.slice(-18) || '—')),
      h('div.tape-row', h('span.tape-l', 'Out'), h('span.tape-t.out', res.out.slice(-18) || '—')),
      h('div.tape-row', h('span.tape-l', 'Rotors now'), h('span.tape-t', res.pos.map((v) => A[v]).join(' ')), tape ? h('button.link-btn', { type: 'button', onclick: () => { tape = ''; lamps.querySelectorAll('.lit').forEach((l) => l.classList.remove('lit')); renderTape(); } }, 'Clear') : null),
    );
  }

  function setRotor(i, v) {
    if (pz.known[i] || done || busy) return;
    start = start.slice(); start[i] = mod(v, 26);
    haptic(5); api.event('turn'); api.save({ order, start });
    render();
  }

  function renderCrib() {
    const out = cribOut();
    const match = [...out].filter((c, i) => c === pz.cipher[i]).length;
    const intercept = groups(pz.cipher, 5);
    cribCard.replaceChildren(
      h('div.panel-head', h('span.eyebrow', 'Intercept · 06:00'), h('span.small.mute', `${pz.cipher.length} letters`)),
      h('p.intercept', h('span.icept-hi', intercept.slice(0, 7)), intercept.slice(7)),
      h('div.crib-grid',
        h('span.crib-l', 'Crib'), h('span.crib-t', CRIB),
        h('span.crib-l', 'Intercept'), h('span.crib-t', pz.cipher.slice(0, 6)),
        h('span.crib-l', 'Your rotors'), h('span.crib-t', ...[...out].map((c, i) => h('span', { class: c === pz.cipher[i] ? 'm-ok' : 'm-no' }, c)))),
      h('p.small', { class: match === 6 ? 'good' : 'mute' }, match === 6 ? 'All six match.' : `${match} of 6 letters match.`),
    );
    if (match === 6) api.event('six');
    return match;
  }

  function renderRotors() {
    rotorsEl.replaceChildren(...start.map((v, i) => h('div.rotor', { class: pz.known[i] ? 'known' : '' },
      h('span.rotor-name', `${['Left', 'Middle', 'Right'][i]} · ${order[i]}`),
      h('button.rb', { type: 'button', disabled: pz.known[i] || null, 'aria-label': `${['Left', 'Middle', 'Right'][i]} rotor back one`, onclick: () => setRotor(i, start[i] - 1) }, icon('up')),
      h('div.window', h('span.w-prev', A[mod(v - 1, 26)]), h('span.w-cur', A[v]), h('span.w-next', A[mod(v + 1, 26)])),
      h('button.rb', { type: 'button', disabled: pz.known[i] || null, 'aria-label': `${['Left', 'Middle', 'Right'][i]} rotor forward one`, onclick: () => setRotor(i, start[i] + 1) }, icon('down')),
      pz.known[i] ? h('span.rotor-lock', icon('lock'), 'known') : h('span.rotor-lock.free', 'find it'))));
  }

  function sweepRight() {
    const counts = [];
    for (let r = 0; r < 26; r++) {
      const out = machine().run(CRIB, [start[0], start[1], r]).out;
      counts.push([...out].filter((c, i) => c === pz.cipher[i]).length);
    }
    return counts;
  }

  function renderTools() {
    toolEl.replaceChildren();
    if (pz.grade === 1) {
      const counts = sweepRight();
      toolEl.append(
        h('div.panel-head.tight', h('span.eyebrow', 'Right rotor, every position'), h('span.small.mute', 'Matches out of 6')),
        bars(counts.map((n, r) => ({ label: A[r], value: n, n: n || '', tone: r === start[2] ? 'on' : n === 6 ? 'set' : '' })), { height: 34, onPick: (x) => setRotor(2, A.indexOf(x.label)) }),
        h('p.small.mute', 'Too many positions to try one by one: change the middle rotor, and the sweep shows all 26 right-rotor positions at once.'));
    }
    if (pz.grade === 2) {
      toolEl.append(
        h('div.panel-head.tight', h('span.eyebrow', 'Wheel order'), h('span.small.mute', 'From a captured key sheet, smudged')),
        h('div.chips', ...pz.candidates.map((o) => h('button.chip', { type: 'button', class: o.join() === order.join() ? 'on' : '', onclick: () => { order = o; api.save({ order, start }); render(); } }, o.join(' · ')))),
        h('button.btn.primary.wide', { type: 'button', onclick: runBombe, disabled: busy || null }, busy ? 'The bombe is running…' : 'Run the bombe on this order'),
        h('div.bombe-out'));
    }
  }

  async function runBombe() {
    if (busy) return;
    busy = true; renderTools();
    const out = toolEl.querySelector('.bombe-out');
    const drums = h('div.drums', ...[0, 1, 2].map(() => h('span.drum', 'A')));
    out.replaceChildren(drums);
    const m = machine();
    const stops = [];
    for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) for (let c = 0; c < 26; c++) {
      if (m.run(CRIB, [a, b, c]).out === pz.cipher.slice(0, 6)) stops.push([a, b, c]);
    }
    const t0 = performance.now();
    const dur = reduceMotion() ? 200 : 2200;
    await new Promise((res) => {
      const tick = () => {
        const p = (performance.now() - t0) / dur;
        const ds = drums.children;
        for (let i = 0; i < 3; i++) ds[i].textContent = A[Math.floor((p * [3, 26 * 2, 26 * 26 / 8][i] * 26)) % 26];
        if (p < 1) requestAnimationFrame(tick); else res();
      };
      tick();
    });
    busy = false;
    renderTools();
    const box = toolEl.querySelector('.bombe-out');
    box.replaceChildren(stops.length
      ? h('div.stops', h('p.small', `${stops.length === 1 ? 'One stop' : `${stops.length} stops`} on ${order.join(' · ')}.`), ...stops.map((s) => h('button.chip.stop', { type: 'button', onclick: () => { start = s; api.save({ order, start }); render(); } }, `Stop: ${s.map((v) => A[v]).join(' ')}`)))
      : h('p.small.mute', `No stops on ${order.join(' · ')}. Try another wheel order.`));
    haptic(20);
  }

  function check(match) {
    const plain = machine().run(pz.cipher, start).out;
    if (match === 6 && plain === pz.plain && order.join() === pz.order.join() && !done) {
      done = true; status.textContent = `Day key: ${start.map((v) => A[v]).join(' ')}`;
      cribCard.classList.add('solved-pulse');
      setTimeout(() => api.solved({ extra: plain }), 700);
      return;
    }
    status.textContent = match === 6 ? 'The crib fits, but the rest doesn’t read.' : start.map((v) => A[v]).join(' ');
  }

  function render() {
    renderRotors();
    const match = renderCrib();
    renderTools();
    renderTape();
    check(match);
  }
  buildMachine();
  render();

  return {
    hint(n) {
      if (n === 0) return 'At the right setting all six crib letters line up at once. One wrong rotor scrambles every letter, so a near miss looks no better than a far one.';
      const i = [2, 1, 0].find((k) => !pz.known[k] && start[k] !== pz.start[k]);
      if (pz.candidates && order.join() !== pz.order.join()) { order = pz.order; render(); return `The wheel order is ${pz.order.join(' · ')}.`; }
      if (i == null) return 'The rotors are right.';
      start = start.slice(); start[i] = pz.start[i]; api.save({ order, start }); render();
      return `The ${['left', 'middle', 'right'][i]} rotor starts at ${A[pz.start[i]]}.`;
    },
    reveal() { order = pz.order; start = pz.start.slice(); render(); },
  };
}
