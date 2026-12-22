// Enigma: set the rotors so the crib enciphers to the intercept, by hand or with the bombe.
import { h, A, mod, randInt, pick, shuffle, groups, reduceMotion } from '../util.js';
import { makeEnigma } from '../crypto.js';
import { haptic, icon, bars } from '../kit.js';
import { sfx } from '../sound.js';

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
  ['WETTERBERICHT ENGLAND REGEN WIND WEST VIER', 'Weather report, England: rain, wind west, force four.'],
  ['WETTER NORDSEE STURM AUS NORDWEST SICHT SCHLECHT', 'Weather, North Sea: storm from the northwest, poor visibility.'],
  ['WETTERVORHERSAGE DAENEMARK NEBEL AM MORGEN', 'Weather forecast, Denmark: fog in the morning.'],
  ['WETTER OSTSEE EIS AN DER KUESTE', 'Weather, Baltic: ice along the coast.'],
  ['WETTERLAGE ATLANTIK WOLKEN WIND SUED FUENF', 'Weather situation, Atlantic: cloud, wind south, force five.'],
  ['WETTERBERICHT PARIS KLAR UND KALT WIND NORD ZWEI', 'Weather report, Paris: clear and cold, wind north, force two.'],
  ['WETTER GIBRALTAR HEITER SEEGANG RUHIG', 'Weather, Gibraltar: fair, calm sea.'],
  ['WETTERVORHERSAGE SCHOTTLAND SCHNEE AM ABEND', 'Weather forecast, Scotland: snow in the evening.'],
  ['WETTERLAGE NORWEGEN FROST WIND OST SECHS', 'Weather situation, Norway: frost, wind east, force six.'],
  ['WETTER HOLLAND LEICHTER NEBEL KEIN REGEN', 'Weather, Holland: light fog, no rain.'],
  ['WETTERBERICHT KRETA SONNIG UND HEISS WIND SUED EINS', 'Weather report, Crete: sunny and hot, wind south, force one.'],
  ['WETTER KANAL WOLKEN TIEF SICHT EINE SEEMEILE', 'Weather, the Channel: low cloud, visibility one nautical mile.'],
];
const CRIB = 'WETTER';
const ORDERS = [['I', 'II', 'III'], ['I', 'III', 'II'], ['II', 'I', 'III'], ['II', 'III', 'I'], ['III', 'I', 'II'], ['III', 'II', 'I']];

const PREFIXES = [['AN BDU', 'To U-boat command.'], ['FUNKSPRUCH', 'Radio message.'], ['NR VIER', 'Number four.'], ['VON FLOTTE', 'From the fleet.'], ['AN OKM', 'To naval high command.'], ['VON GRUPPE WEST', 'From Group West.']];

function build(order, start, report, known, candidates, grade, prefix = null) {
  const text = prefix ? `${prefix[0]} ${report[0]}` : report[0];
  const plain = text.replace(/ /g, 'X');
  const cribAt = prefix ? prefix[0].length + 1 : 0;
  const m = makeEnigma(order);
  const cipher = m.run(plain, start).out;
  const translation = prefix ? `${prefix[1]} ${report[1]}` : report[1];
  return { source: { id: `wx-${report[0].slice(0, 20)}`, text, work: 'A weather report in the style of 1940', translation, invented: true }, order, start, plain, cipher, known, candidates, grade, cribAt };
}

/** Enciphering the crib from a start position, placed `at` letters into the message. */
const cribAtPos = (m, start, at) => m.run('A'.repeat(at) + CRIB, start).out.slice(at);

export function make(rng, grade) {
  const report = pick(rng, REPORTS);
  const order = grade < 2 ? ['I', 'II', 'III'] : pick(rng, ORDERS);
  const start = [randInt(rng, 26), randInt(rng, 26), randInt(rng, 26)];
  const known = grade === 0 ? [true, true, false] : grade === 1 ? [true, false, false] : [false, false, false];
  const candidates = grade === 2 ? shuffle(rng, [order, ...shuffle(rng, ORDERS.filter((o) => o.join() !== order.join())).slice(0, 2)]) : null;
  return build(order, start, report, known, candidates, grade, grade === 2 ? pick(rng, PREFIXES) : null);
}
export function makeCase() {
  return build(['I', 'II', 'III'], [1, 5, 10], REPORTS[0], [true, true, false], null, 0);
}

export const coachSteps = [
  { text: 'The intercept’s first six letters should be WETTER, enciphered. Turn the right rotor and watch how many of them match.', until: 'turn' },
  { text: 'Green letters match. Changing a rotor changes every letter, because the rotors step on each key press. Keep turning the right one.', until: 'six' },
  { text: 'All six match. The rest of the message will read with the same setting.' },
];

export const keyLine = (pz) => `Wheels ${pz.order.join(' ')} at ${pz.start.map((v) => A[v]).join(' ')}`;

export function mount(root, pz, api, saved) {
  let order = saved?.order || (pz.candidates ? pz.candidates[0] : pz.order);
  let start = saved?.start || pz.start.map((v, i) => (pz.known[i] ? v : 0));
  if (!saved && !pz.known[2] && start[2] === pz.start[2]) start[2] = (start[2] + 7) % 26;
  const placing = pz.grade === 2;
  let at = placing ? (saved?.at ?? null) : 0;
  let slide = at ?? 0;
  let tape = '';
  let done = false;
  let busy = false;
  let moved = null;

  const status = h('div.status-line', { 'aria-live': 'polite' });
  const cribCard = h('section.panel.crib');
  const placeEl = placing ? h('section.panel.place') : null;
  const rotorsEl = h('div.rotors');
  const toolEl = h('div.bombe-tools');
  const lamps = h('div.lamps', { 'aria-hidden': 'true' });
  const keys = h('div.ekeys');
  const tapeEl = h('div.tape');
  const wireEl = h('div.wires');
  root.append(...[
    cribCard,
    placeEl,
    h('section.panel.rotor-panel', h('div.panel-head', h('span.eyebrow', 'Start position'), status), rotorsEl, toolEl),
    h('details.panel.machine', { open: pz.grade === 0 ? true : null }, h('summary', h('span.eyebrow', 'Try the machine'), h('span.small.mute', 'Type to follow the current')), lamps, wireEl, keys, tapeEl),
  ].filter(Boolean));

  const machine = () => makeEnigma(order);
  const target = () => pz.cipher.slice(at, at + CRIB.length);

  const QWERTZ = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
  function buildMachine() {
    lamps.replaceChildren(...QWERTZ.map((r) => h('div.lrow', ...[...r].map((c) => h('span.lamp', { dataset: { l: c } }, c)))));
    keys.replaceChildren(...QWERTZ.map((r) => h('div.krow', ...[...r].map((c) => h('button.ekey', { type: 'button', 'aria-label': `Key ${c}`, onclick: () => press(c) }, c)))));
  }
  function press(c) {
    if (tape.length > 40) tape = '';
    tape += c;
    haptic(6); sfx('rotor');
    renderWires(c, machine().run(tape.slice(0, -1), start).pos);
    const out = machine().run(tape, start).out;
    const lit = out[out.length - 1];
    lamps.querySelectorAll('.lamp').forEach((l) => { l.classList.toggle('lit', l.dataset.l === lit); l.classList.toggle('pressed', l.dataset.l === c && l.dataset.l !== lit); });
    renderTape();
  }
  /** The current's path for one key press: in through three rotors, round the reflector, and back to a lamp. */
  function renderWires(c, before) {
    if (c == null) {
      wireEl.replaceChildren(h('p.small.wire-note', 'Press a key. The current runs through three rotors, turns round in the reflector, and comes back by a different wire to light a lamp.'));
      return;
    }
    const { path, out, pos } = machine().trace(c, before);
    const y = (v) => 14 + v * 4;
    const X = [44, 128, 212, 296]; // left of the left rotor … right of the right rotor
    const go = `M340 ${y(path[1])}H${X[3]}L${X[2]} ${y(path[2])}L${X[1]} ${y(path[3])}L${X[0]} ${y(path[4])}`;
    const back = `M${X[0]} ${y(path[4])}C8 ${y(path[4])} 8 ${y(path[5])} ${X[0]} ${y(path[5])}L${X[1]} ${y(path[6])}L${X[2]} ${y(path[7])}L${X[3]} ${y(path[8])}H340`;
    // Keep the two letters apart when their wires run close together.
    const push = Math.max(0, 16 - Math.abs(y(path[1]) - y(path[8]))) / 2 * (path[1] <= path[8] ? 1 : -1);
    const lbl = (x, yy, t, cls) => `<text x="${x}" y="${yy}" class="${cls}">${t}</text>`;
    wireEl.innerHTML = `<svg viewBox="0 0 372 136" role="img" aria-label="${c} passes through the rotors and comes back as ${out}">
      <rect x="4" y="6" width="34" height="116" rx="8" class="wr-box"/>${lbl(21, 133, 'Reflector', 'wr-cap')}
      ${[0, 1, 2].map((i) => `<rect x="${X[i]}" y="6" width="${X[i + 1] - X[i]}" height="116" rx="6" class="wr-box"/>${lbl((X[i] + X[i + 1]) / 2, 133, `${order[i]} at ${A[pos[i]]}`, 'wr-cap')}`).join('')}
      <path d="${go}" pathLength="1" class="wr-go"/><path d="${back}" pathLength="1" class="wr-back"/>
      ${lbl(356, y(path[1]) + 5 - push, c, 'wr-in')}${lbl(356, y(path[8]) + 5 + push, out, 'wr-out')}</svg>`;
  }
  function renderTape() {
    const res = machine().run(tape, start);
    tapeEl.replaceChildren(
      h('div.tape-row', h('span.tape-l', 'In'), h('span.tape-t', tape.slice(-18) || '—')),
      h('div.tape-row', h('span.tape-l', 'Out'), h('span.tape-t.out', res.out.slice(-18) || '—')),
      h('div.tape-row', h('span.tape-l', 'Rotors now'), h('span.tape-t', res.pos.map((v) => A[v]).join(' ')), tape ? h('button.link-btn', { type: 'button', onclick: () => { tape = ''; lamps.querySelectorAll('.lit').forEach((l) => l.classList.remove('lit', 'pressed')); renderWires(null); renderTape(); } }, 'Clear') : null),
    );
  }

  function setRotor(i, v) {
    if (pz.known[i] || done || busy) return;
    moved = { i, dir: v > start[i] ? 'fwd' : 'back' };
    start = start.slice(); start[i] = mod(v, 26);
    haptic(5); sfx('rotor'); api.event('turn'); api.save({ order, start, at });
    render();
  }

  function renderCrib() {
    const intercept = h('p.icept', ...[...pz.cipher].map((c, i) => h('span', { class: [at != null && i >= at && i < at + CRIB.length ? 'hi' : '', i % 5 === 4 ? 'gap' : ''].join(' ') }, c)));
    if (at == null) {
      cribCard.replaceChildren(h('div.panel-head', h('span.eyebrow', 'Intercept · 06:00'), h('span.small.mute', `${pz.cipher.length} letters`)), intercept,
        h('p.small.mute', 'This report has a header before the weather. Place the crib WETTER below first.'));
      return 0;
    }
    const out = cribAtPos(machine(), start, at);
    const tg = target();
    const match = [...out].filter((c, i) => c === tg[i]).length;
    cribCard.replaceChildren(
      h('div.panel-head', h('span.eyebrow', 'Intercept · 06:00'), h('span.small.mute', `${pz.cipher.length} letters`)),
      intercept,
      h('div.crib-grid',
        h('span.crib-l', 'Crib'), h('span.crib-t', CRIB),
        h('span.crib-l', at ? `Intercept @${at + 1}` : 'Intercept'), h('span.crib-t', tg),
        h('span.crib-l', 'Your rotors'), h('span.crib-t', ...[...out].map((c, i) => h('span', { class: c === tg[i] ? 'm-ok' : 'm-no' }, c)))),
      h('div.match-meter', { 'aria-label': `${match} of 6 letters match` }, ...[...CRIB].map((_, i) => h('i', { class: out[i] === tg[i] ? 'on' : '' })), h('span.small', { class: match === 6 ? 'good' : 'mute' }, match === 6 ? 'All six match.' : `${match} of 6 match`)),
    );
    if (match === 6) api.event('six');
    return match;
  }

  function renderPlace() {
    if (!placeEl) return;
    const span = Math.min(pz.cipher.length, 20);
    const max = span - CRIB.length;
    const clash = (k) => [...CRIB].some((c, i) => pz.cipher[k + i] === c);
    const possible = Array.from({ length: max + 1 }, (_, k) => k).filter((k) => !clash(k));
    const row1 = h('div.place-row', ...[...pz.cipher.slice(0, span)].map((c, i) => h('span.pl-c', { class: i >= slide && i < slide + CRIB.length ? 'under' : '' }, c)));
    const row2 = h('div.place-row', ...Array.from({ length: span }, (_, i) => {
      const k = i - slide;
      if (k < 0 || k >= CRIB.length) return h('span.pl-c.empty', '');
      return h('span.pl-c.crib', { class: pz.cipher[i] === CRIB[k] ? 'clash' : '' }, CRIB[k]);
    }));
    const bad = clash(slide);
    placeEl.replaceChildren(
      h('div.panel-head', h('span.eyebrow', 'Place the crib'), h('span.small.mute', `${possible.length} of ${max + 1} places possible`)),
      h('div.place-scroll', row1, row2),
      h('div.ctrl-row.place-ctrl',
        h('button.round-btn', { type: 'button', 'aria-label': 'Slide the crib left', onclick: () => { slide = Math.max(0, slide - 1); haptic(4); renderPlace(); } }, icon('left')),
        h('span.small', { class: bad ? 'bad' : 'good' }, bad ? `Impossible: a letter would encipher to itself.` : at === slide ? `Placed at letter ${slide + 1}.` : `Possible at letter ${slide + 1}.`),
        h('button.round-btn', { type: 'button', 'aria-label': 'Slide the crib right', onclick: () => { slide = Math.min(max, slide + 1); haptic(4); renderPlace(); } }, icon('right'))),
      h('button.btn.wide', { type: 'button', disabled: bad || at === slide || null, class: bad || at === slide ? '' : 'primary', onclick: () => { at = slide; api.event('place'); api.save({ order, start, at }); render(); } }, at === slide ? 'Crib placed here' : 'Place the crib here'),
    );
  }

  function renderRotors() {
    rotorsEl.replaceChildren(...start.map((v, i) => h('div.rotor', { class: pz.known[i] ? 'known' : '' },
      h('span.rotor-name', `${['Left', 'Middle', 'Right'][i]} · ${order[i]}`),
      h('button.rb', { type: 'button', disabled: pz.known[i] || null, 'aria-label': `${['Left', 'Middle', 'Right'][i]} rotor back one`, onclick: () => setRotor(i, start[i] - 1) }, icon('up')),
      h('div.window', { dataset: { rotor: i }, class: moved && moved.i === i ? `tick-${moved.dir}` : '' }, h('span.w-prev', A[mod(v - 1, 26)]), h('span.w-cur', A[v]), h('span.w-next', A[mod(v + 1, 26)])),
      h('button.rb', { type: 'button', disabled: pz.known[i] || null, 'aria-label': `${['Left', 'Middle', 'Right'][i]} rotor forward one`, onclick: () => setRotor(i, start[i] + 1) }, icon('down')),
      pz.known[i] ? h('span.rotor-lock', icon('lock'), 'known') : h('span.rotor-lock.free', 'find it'))));
  }

  // Swipe a window to roll its rotor.
  let roll = null;
  rotorsEl.addEventListener('pointerdown', (e) => {
    const w = e.target.closest('.window');
    if (!w || pz.known[+w.dataset.rotor]) return;
    roll = { i: +w.dataset.rotor, y: e.clientY };
    rotorsEl.setPointerCapture(e.pointerId);
  });
  rotorsEl.addEventListener('pointermove', (e) => {
    if (!roll) return;
    const n = Math.trunc((roll.y - e.clientY) / 20);
    if (n) { roll.y -= n * 20; setRotor(roll.i, start[roll.i] + n); }
  });
  const endRoll = () => { roll = null; };
  rotorsEl.addEventListener('pointerup', endRoll); rotorsEl.addEventListener('pointercancel', endRoll);

  function sweepRight() {
    const counts = [];
    const m = machine();
    const tg = target();
    for (let r = 0; r < 26; r++) {
      const out = cribAtPos(m, [start[0], start[1], r], at);
      counts.push([...out].filter((c, i) => c === tg[i]).length);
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
        h('div.chips', ...pz.candidates.map((o) => h('button.chip', { type: 'button', class: o.join() === order.join() ? 'on' : '', onclick: () => { order = o; api.save({ order, start, at }); render(); } }, o.join(' · ')))),
        h('button.btn.primary.wide', { type: 'button', onclick: runBombe, disabled: busy || at == null || null }, busy ? 'The bombe is running…' : at == null ? 'Place the crib first' : 'Run the bombe on this order'),
        h('div.bombe-out'));
    }
  }

  async function runBombe() {
    if (busy || at == null) return;
    busy = true; renderTools();
    api.event('bombe'); if (!reduceMotion()) sfx('bombe');
    const out = toolEl.querySelector('.bombe-out');
    const drums = h('div.drums', ...[0, 1, 2].map(() => h('span.drum', 'A')));
    out.replaceChildren(drums, h('p.small.mute.center', `Testing 17,576 positions on ${order.join(' · ')}…`));
    const m = machine();
    const tg = target();
    const stops = [];
    for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) for (let c = 0; c < 26; c++) {
      if (cribAtPos(m, [a, b, c], at) === tg) stops.push([a, b, c]);
    }
    const t0 = performance.now();
    const dur = reduceMotion() ? 200 : 2200;
    await new Promise((res) => {
      const tick = () => {
        const p = (performance.now() - t0) / dur;
        const ds = drums.children;
        for (let i = 0; i < 3; i++) ds[i].textContent = A[Math.floor(p * [3, 52, 84.5][i] * 26) % 26];
        if (p < 1) requestAnimationFrame(tick); else res();
      };
      tick();
    });
    busy = false;
    renderTools();
    const box = toolEl.querySelector('.bombe-out');
    box.replaceChildren(stops.length
      ? h('div.stops', h('p.small', `${stops.length === 1 ? 'One stop' : `${stops.length} stops`} on ${order.join(' · ')}. Tap to set the rotors.`), ...stops.map((s) => h('button.chip.stop', { type: 'button', onclick: () => { start = s; api.save({ order, start, at }); render(); } }, `Stop: ${s.map((v) => A[v]).join(' ')}`)))
      : h('p.small.mute', `No stops on ${order.join(' · ')}. Try another wheel order${pz.grade === 2 ? ', or another place for the crib' : ''}.`));
    haptic(20);
  }

  function check(match) {
    if (at == null) { status.textContent = 'Crib not placed'; return; }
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
    moved = null;
    renderPlace();
    const match = renderCrib();
    renderTools();
    renderTape();
    check(match);
  }
  buildMachine();
  renderWires(null);
  render();

  return {
    nudge() {
      if (placing && at == null) return 'Slide WETTER along the intercept. Enigma never enciphers a letter as itself, so any place where a letter sits under itself is ruled out.';
      if (placing && at !== pz.cribAt) return 'If no wheel order gives a stop that reads, the crib may be in the wrong place. The header before the weather is a word or two long.';
      if (placing) return 'Run the bombe on each wheel order. A wrong order usually gives no stop at all.';
      if (pz.grade === 1) return 'Turn the middle rotor one step at a time and watch the bars. At the right position one bar shoots up to 6.';
      return 'At the right setting all six crib letters line up at once. A wrong rotor scrambles every letter, so 2 of 6 is no warmer than 0. There are only 26 positions: go through them in order.';
    },
    hint() {
      if (placing && at !== pz.cribAt) { at = pz.cribAt; slide = at; api.save({ order, start, at }); render(); return `The weather starts at letter ${at + 1}.`; }
      if (pz.candidates && order.join() !== pz.order.join()) { order = pz.order; render(); return `The wheel order is ${pz.order.join(' · ')}.`; }
      const i = [2, 1, 0].find((k) => !pz.known[k] && start[k] !== pz.start[k]);
      if (i == null) return 'The rotors are right.';
      start = start.slice(); start[i] = pz.start[i]; api.save({ order, start, at }); render();
      return `The ${['left', 'middle', 'right'][i]} rotor starts at ${A[pz.start[i]]}.`;
    },
    reveal() { order = pz.order; start = pz.start.slice(); at = pz.cribAt; render(); },
  };
}
