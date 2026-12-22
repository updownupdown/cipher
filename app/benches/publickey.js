// Public keys: agree on a secret in the open, then break a small RSA key by factoring it.
import { h, randInt, pick, normalize, reduceMotion } from '../util.js';
import { plaintextFor } from '../corpus.js';
import { modpow, primesUpTo, rsaKey } from '../crypto.js';
import { haptic } from '../kit.js';
import { sfx } from '../sound.js';

const GRADE = [
  { lo: 11, hi: 31, min: 20, max: 45 },
  { lo: 29, hi: 73, min: 25, max: 55 },
  { lo: 101, hi: 199, min: 30, max: 60 }, // neighbouring primes, so both sit close to the square root
];

function build(source, p, q, grade, agree = false) {
  const { n, e, d, phi } = rsaKey(p, q);
  const words = normalize(source.text).replace(/[^A-Z ]/g, '').split(/\s+/).filter(Boolean);
  const nums = words.map((w) => [...w].map((c) => modpow(c.charCodeAt(0), e, n)));
  return { source, p, q, n, e, d, phi, nums, grade, agree, cipherDisplay: nums.flat().join(' ') };
}

export function make(rng, grade, { used }) {
  const g = GRADE[grade];
  const source = plaintextFor(rng, { era: 'network', used, minLetters: g.min, maxLetters: g.max, realShare: 0.2 });
  const list = primesUpTo(g.hi).filter((x) => x >= g.lo);
  const i = randInt(rng, list.length - 1);
  const p = list[i];
  const q = grade === 2 ? list[i + 1] : pick(rng, list.filter((x) => x !== p));
  return build(source, Math.min(p, q), Math.max(p, q), grade);
}

export function makeCase() {
  return build({ id: 'rsa-129', text: 'The magic words are squeamish ossifrage', by: 'Ron Rivest, Adi Shamir and Leonard Adleman', work: 'The RSA-129 challenge message', year: 1977 }, 53, 61, 0, true);
}

export const coachSteps = [
  { text: 'You and Bob have never met, and everyone can hear you. Tap to multiply by 5 a few times. How many times is your secret.', until: 'sent' },
  { text: 'Bob has sent his number. Multiply by it as many times as your secret says, and see where you land.', until: 'shared' },
  { text: 'You both hold the same number, and it was never sent. Now the other side of the story: someone else’s lock, and you want in.', until: 'crack' },
  { text: 'The lock is one big number made of two primes. Tap a prime to divide. When nothing is left over, you’ve found one of them.', until: 'factor' },
  { text: 'With both primes you can work out the private key yourself, as its owner did.' },
];

export const keyLine = (pz) => `${pz.n} = ${pz.p} × ${pz.q}, private key ${pz.d}`;

const P = 23, G = 5, BOB = 15; // the classroom numbers for Diffie and Hellman's exchange
const FROM_BOB = modpow(G, BOB, P);

export function mount(root, pz, api, saved) {
  const st = { stage: pz.agree ? 'agree' : 'crack', a: 0, sent: false, k: 0, tried: [], ...(saved || {}) };
  const primes = primesUpTo(Math.floor(Math.sqrt(pz.n)));
  let last = null;
  let done = false;
  const save = () => api.save(st);
  const found = () => st.tried.includes(pz.p);

  /** Numbers round a clock face, with the hand on the current one. */
  function clock(v, chain) {
    const at = (k, r) => { const t = (k / P) * Math.PI * 2 - Math.PI / 2; return `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; };
    const seen = new Set(chain);
    let s = '<circle r="92" class="ck-face"/>';
    if (chain.length > 1) s += `<path d="M${chain.map((x) => at(x, 66)).join('L')}" class="ck-path"/>`;
    for (let k = 0; k < P; k++) {
      const [x, y] = at(k, 80).split(' ');
      if (k === v) s += `<circle cx="${x}" cy="${y}" r="11" class="ck-on"/>`;
      s += `<text x="${x}" y="${y}" class="ck-n ${k === v ? 'on' : seen.has(k) ? 'seen' : ''}">${k}</text>`;
    }
    return h('div.pk-clock', { html: `<svg viewBox="-100 -100 200 200" role="img" aria-label="A clock with ${P} numbers, pointing at ${v}">${s}<text class="ck-big" y="2">${v}</text></svg>` });
  }

  function toCrack() { st.stage = 'crack'; save(); sfx('paper'); api.event('crack'); render(); }
  const agreed = () => st.sent && st.k === st.a;

  function agreeView() {
    const base = st.sent ? FROM_BOB : G;
    const count = st.sent ? st.k : st.a;
    const chain = Array.from({ length: count + 1 }, (_, i) => modpow(base, i, P));
    const v = chain[count];
    const mine = modpow(G, st.a, P);
    const shared = agreed();
    const say = !st.sent
      ? (st.a ? `${G} multiplied ${st.a} ${st.a === 1 ? 'time' : 'times'}, round a clock of ${P}, lands on ${v}.` : `Start at 1. Each tap multiplies by ${G}, and anything past ${P} wraps round.`)
      : shared ? `You land on ${v}. Bob multiplies by your ${mine} his own secret number of times, and lands on ${modpow(mine, BOB, P)} too.`
        : `Your secret was ${st.a}. Multiply by Bob’s ${FROM_BOB}: ${st.k} of ${st.a}.`;
    return [
      h('section.panel', h('div.panel-head', h('span.eyebrow', shared ? 'You share a secret' : st.sent ? 'Use Bob’s number' : 'Pick a secret'), h('span.small.mute', `Clock of ${P}`)),
        clock(v, chain), h('p.pk-say', { 'aria-live': 'polite' }, say),
        shared ? h('button.btn.primary.wide', { type: 'button', onclick: toCrack }, 'Now break someone else’s lock')
          : h('div.btn-row',
            h('button.btn', { type: 'button', disabled: (!st.sent && st.a >= 21) || null, onclick: () => { if (st.sent) st.k++; else st.a++; haptic(); sfx('tick'); save(); if (st.sent && st.k === st.a) { api.event('shared'); sfx('right'); } render(); } }, `Multiply by ${base}`),
            st.sent ? null : h('button.btn.primary', { type: 'button', disabled: st.a < 2 || null, onclick: () => { st.sent = true; save(); haptic(); sfx('paper'); api.event('sent'); render(); } }, `Send ${v} to Bob`))),
      h('section.panel.pk-eve', h('span.eyebrow', 'What an eavesdropper has heard'),
        h('p.pk-heard', [P, G, FROM_BOB, ...(st.sent ? [mine] : [])].map((x) => h('span.mono', x))),
        h('p.small.mute', shared ? `Not ${v}, and not your ${st.a}. To find them she must undo the multiplying. With ${P} numbers that takes a minute. With a clock hundreds of digits long, nobody knows how.` : 'The clock size, the multiplier, and every number you two send.')),
    ];
  }

  function test(x) {
    if (done || found()) return;
    last = x;
    if (!st.tried.includes(x)) st.tried.push(x);
    save();
    if (x === pz.p) { sfx('right'); haptic(20); api.event('factor'); } else { sfx('tick'); haptic(); }
    render();
  }

  function unlock() {
    if (done) return;
    done = true;
    const msg = root.querySelector('.pk-msg');
    msg.classList.add('opening');
    msg.parentElement.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
    const cells = [...root.querySelectorAll('.pk-l')];
    const plain = pz.nums.flat().map((c) => String.fromCharCode(modpow(c, pz.d, pz.n)));
    const step = reduceMotion() ? 0 : 26;
    cells.forEach((el, i) => setTimeout(() => { el.textContent = plain[i]; el.parentElement.classList.add('open'); if (i % 2 === 0) sfx('type'); }, i * step));
    setTimeout(() => api.solved(), cells.length * step + 500);
  }

  function crackView() {
    const msg = h('div.pk-msg', ...pz.nums.map((w) => h('span.pk-word', ...w.map((c) => h('span.pk-cell', h('span.pk-l', '·'), h('span.pk-c', c))))));
    const line = found() ? `${pz.n} = ${pz.p} × ${pz.q}. The lock is open.`
      : last ? `${pz.n} ÷ ${last} = ${Math.floor(pz.n / last)}, remainder ${pz.n % last}. Not a factor.` : `Which prime divides ${pz.n} exactly?`;
    return [
      h('section.panel.msg-panel', h('div.panel-head', h('span.eyebrow', 'The message'), h('span.small.mute', 'One number per letter')), msg),
      h('section.panel', h('div.panel-head', h('span.eyebrow', 'The public key'), h('span.small.mute', 'Printed for all to see')),
        h('div.pk-key', h('span', h('b', pz.n), h('i', 'the lock')), h('span', h('b', pz.e), h('i', 'the power'))),
        h('p.pk-say', { 'aria-live': 'polite', class: found() ? 'good' : '' }, line),
        found() ? null : h('div.chips.pk-primes', ...primes.map((x) => h('button.chip', { type: 'button', class: st.tried.includes(x) ? 'used' : '', 'aria-label': `Divide by ${x}`, onclick: () => test(x) }, x)))),
      found() ? h('section.panel', h('div.panel-head', h('span.eyebrow', 'The private key')),
        h('p.small', `Take one from each prime and multiply: ${pz.p - 1} × ${pz.q - 1} = ${pz.phi}.`),
        h('p.small', `The private key is the number that, times ${pz.e}, leaves 1 when divided by ${pz.phi}. That is `, h('b.mono', pz.d), '.'),
        h('p.small.mute', `Raise each number to the power ${pz.d}, wrapping round at ${pz.n}, and the letter comes back.`),
        h('button.btn.primary.wide.pk-unlock', { type: 'button', onclick: unlock }, 'Unlock the message')) : null,
    ].filter(Boolean);
  }

  function render() {
    const scroll = root.querySelector('.pk-primes')?.scrollTop || 0;
    root.replaceChildren(...(st.stage === 'agree' ? agreeView() : crackView()));
    const list = root.querySelector('.pk-primes');
    if (list) list.scrollTop = scroll;
  }
  render();

  return {
    nudge() {
      if (st.stage === 'agree') return agreed() ? 'You and Bob hold the same number, so this part is done. Go on to the lock.' : st.sent ? `Tap until the count reaches your secret, ${st.a}. Bob is doing the same with the number you sent him.` : 'Any number of taps from 2 up will do. It is yours to choose, and you never send it: only where you land.';
      if (found()) return 'You have both primes. The private key follows from them, so unlock the message.';
      const root2 = Math.floor(Math.sqrt(pz.n));
      return pz.q - pz.p < pz.p / 4
        ? `The square root of ${pz.n} is about ${root2}. One prime must be below it and one above. When the two are close in size, both sit near the root, so start from the big end of the list.`
        : `If ${pz.n} is two primes multiplied, the smaller can’t be more than its square root, about ${root2}. That’s why the list stops there. Go through it in order.`;
    },
    hint() {
      if (st.stage === 'agree') {
        if (!st.sent) { st.a = Math.max(st.a, 6); st.sent = true; api.event('sent'); save(); render(); return `Your secret is ${st.a}, and Bob has your number.`; }
        if (agreed()) { toCrack(); return 'On to the lock.'; }
        st.k = st.a; api.event('shared'); save(); render(); return 'That’s the number you share.';
      }
      if (found()) { unlock(); return 'Unlocked.'; }
      test(pz.p); return `${pz.p} divides it exactly.`;
    },
    reveal() { st.stage = 'crack'; if (!found()) st.tried.push(pz.p); render(); },
  };
}

