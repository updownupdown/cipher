// Room 40: rebuild missing groups of a one-part code from context and alphabetical order.
import { h, pick, shuffle, randInt } from '../util.js';
import { sheet, haptic } from '../kit.js';
import { sfx } from '../sound.js';

const CASE_TEXT = 'We intend to begin on the first of February unrestricted submarine warfare. We shall endeavor in spite of this to keep the United States of America neutral. In the event of this not succeeding, we make Mexico a proposal of alliance on the following basis: make war together, make peace together, generous financial support and an understanding on our part that Mexico is to reconquer the lost territory in Texas, New Mexico, and Arizona.';

const SLOTS = {
  WHO: ['the ambassador', 'the president', 'our government', 'the minister', 'the admiralty', 'Japan', 'Mexico', 'Germany', 'the general staff'],
  PLACE: ['Washington', 'Berlin', 'Mexico', 'Tokyo', 'London', 'Texas', 'Arizona', 'Havana', 'Stockholm'],
  WHEN: ['immediately', 'in February', 'in March', 'before April', 'without delay', 'at once'],
  WHAT: ['alliance', 'financial support', 'arms', 'gold', 'peace', 'war', 'negotiations', 'submarines', 'territory', 'oil'],
  VERB: ['propose', 'offer', 'request', 'expect', 'promise'],
};
const FORMS = [
  'inform {WHO} of this proposal {WHEN}',
  'we {VERB} {WHAT} to {WHO} {WHEN}',
  '{WHO} will arrive in {PLACE} {WHEN}',
  'keep this telegram secret from {WHO}',
  'the war will be decided by our submarines {WHEN}',
  'suggest that {WHO} invite Japan to join',
  'we {VERB} {WHAT} if {WHO} agrees',
  'send your reply by way of {PLACE}',
  '{WHO} must not learn of {WHAT}',
  'the cable to {PLACE} is not secure',
  'destroy the codebook if {WHO} enters {PLACE}',
  'report the movements of the fleet near {PLACE}',
  '{WHO} asks for {WHAT} {WHEN}',
];
const DECOYS = 'ABANDON ACCEPT ADMIRAL ADVANCE AFFAIR AGENT ALARM ALSO ANCHOR ANSWER ARMY ARREST ATTACK AUGUST BANK BARON BATTLE BELGIUM BORDER BRAZIL BRITAIN CABINET CAPITAL CARGO CAUSE CHANCELLOR CHINA CIPHER CLAIM COAL COAST COLONEL CONFERENCE CONSUL COTTON COURIER CROWN CUBA DANGER DECEMBER DECISION DEFEAT DELAY DEMAND DESTROYER DIRECT DISPATCH DOCUMENT DUTY EARLY EMBASSY EMPEROR EMPIRE ENEMY ENGLAND ESCAPE EUROPE EXCHANGE FLEET FORCE FORMAL FRANCE FRONT FUEL GENERAL GRAIN GUARD GULF HARBOUR HOLLAND HONOUR HOSTILE INDUSTRY ISLAND ITALY JANUARY JULY JUNE JUSTICE KAISER LEADER LOAN MAJOR MERCHANT MINES MISSION MONEY NATION NAVY NORWAY NOTICE OCEAN OFFICER ORDER PANAMA PARIS PARTY PASSAGE PERMIT PLAN PORT PRESS PRINCE PROTEST QUESTION RAIL REBEL RECALL REPLY REPORT RESERVE RIFLES RIVER RUSSIA SAFE SENATE SHIP SIGNAL SILVER SOLDIER SPAIN STEEL STRIKE SWEDEN TARIFF TERMS TRADE TREATY TROOPS TRUCE URGENT VESSEL VICTORY VIENNA VOTE WARNING WEAPON WHEAT WINTER YEAR ZONE'.split(' ');

const words = (s) => s.toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);

// The whole book: every word that can appear, in alphabetical order, with rising numbers.
const ALL = (() => {
  const set = new Set(words(CASE_TEXT));
  for (const f of FORMS) words(f.replace(/\{\w+\}/g, '')).forEach((w) => set.add(w));
  for (const list of Object.values(SLOTS)) for (const x of list) words(x).forEach((w) => set.add(w));
  return [...set].sort();
})();
const VOCAB = new Set(ALL);
const DECOY_WORDS = DECOYS.filter((w) => !VOCAB.has(w));

function numberBook(rng) {
  const book = {};
  let n = 10000 + randInt(rng, 400);
  for (const w of ALL) { n += 9 + randInt(rng, 70); book[w] = n; }
  return book;
}

const GRADE = [{ hide: 0.15, min: 3 }, { hide: 0.33, min: 5 }, { hide: 0.5, min: 7 }];

function build(rng, text, source, grade) {
  const book = numberBook(rng);
  const msg = words(text);
  const distinct = [...new Set(msg)];
  const n = Math.max(GRADE[grade].min, Math.round(distinct.length * GRADE[grade].hide));
  // Prefer hiding words that repeat or carry meaning, so context can recover them.
  const weighted = shuffle(rng, distinct).sort((a, b) => (b.length > 3) - (a.length > 3));
  const hidden = new Set(weighted.slice(0, Math.min(n, distinct.length - 1)));
  return { source, book, msg, hidden: [...hidden], grade };
}

export function make(rng, grade) {
  const n = 2 + (grade > 0 ? 1 : 0);
  const sentences = [];
  for (let i = 0; i < n; i++) sentences.push(pick(rng, FORMS).replace(/\{(\w+)\}/g, (_, k) => pick(rng, SLOTS[k])));
  const text = sentences.map((s) => s.charAt(0).toUpperCase() + s.slice(1) + '.').join(' ');
  return build(rng, text, { id: `zim-${Math.floor(rng() * 1e9)}`, text, work: 'An invented diplomatic telegram in the style of 1917', invented: true }, grade);
}
export function makeCase(rng) {
  return build(rng, CASE_TEXT, { id: 'zimmermann', by: 'Arthur Zimmermann', work: 'The Zimmermann telegram, English translation', year: 1917, text: CASE_TEXT }, 0);
}

export const coachSteps = [
  { text: 'Each five-figure group is one word. Tap a group marked “?” to work on it.', until: 'open' },
  { text: 'The book is alphabetical: the missing word must fall between the two known words around its number. Read the words on either side of it in the telegram, too.', until: 'choose' },
  { text: 'A group that appears more than once is the same word every time. Fill in the rest.' },
];

export const keyLine = (pz) => `${pz.hidden.length} groups rebuilt`;

export function mount(root, pz, api, saved) {
  const chosen = { ...(saved?.chosen || {}) };
  const hidden = new Set(pz.hidden);
  const known = Object.entries(pz.book).filter(([w]) => !hidden.has(w)).sort((a, b) => a[1] - b[1]);
  let done = false;

  const status = h('div.status-line', { 'aria-live': 'polite' });
  const tele = h('div.telegram');
  root.append(h('section.panel.msg-panel.paper', h('div.panel-head', h('span.eyebrow', 'Telegram 158'), status), tele),
    h('p.small.mute.center', `Recovered so far: ${known.length} groups of the book.`));

  function neighbours(num) {
    let lo = null, hi = null;
    for (const e of known) { if (e[1] < num) lo = e; else if (e[1] > num && !hi) hi = e; }
    return { lo, hi };
  }

  function options(word) {
    const num = pz.book[word];
    const { lo, hi } = neighbours(num);
    const fits = DECOY_WORDS.filter((w) => (!lo || w > lo[0]) && (!hi || w < hi[0]));
    const misfits = DECOY_WORDS.filter((w) => !fits.includes(w));
    const seed = num;
    const r = (() => { let a = seed; return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; })();
    const opts = [word, ...shuffle(r, fits).slice(0, 2)];
    while (opts.length < 4) opts.push(pick(r, misfits));
    return { lo, hi, opts: shuffle(r, opts) };
  }

  function open(word, at) {
    api.event('open');
    const num = pz.book[word];
    const { lo, hi, opts } = options(word);
    const before = pz.msg.slice(Math.max(0, at - 3), at).map((w) => (hidden.has(w) ? chosen[w] || '?' : w).toLowerCase()).join(' ');
    const after = pz.msg.slice(at + 1, at + 4).map((w) => (hidden.has(w) ? chosen[w] || '?' : w).toLowerCase()).join(' ');
    const times = pz.msg.filter((w) => w === word).length;
    const s = sheet(h('div',
      h('p.eyebrow', `Group ${num}`),
      h('h2.sheet-title', 'Which word is it?'),
      h('div.cb-context', h('span.mute', before ? `…${before} ` : ''), h('b', '[ ? ]'), h('span.mute', after ? ` ${after}…` : '')),
      h('div.cb-bracket',
        h('div.cb-b', h('span.mono', lo ? lo[1] : '—'), h('span', lo ? lo[0].toLowerCase() : 'start of book')),
        h('div.cb-b.mid', h('span.mono', num), h('span', '?')),
        h('div.cb-b', h('span.mono', hi ? hi[1] : '—'), h('span', hi ? hi[0].toLowerCase() : 'end of book'))),
      times > 1 ? h('p.small.mute', `This group appears ${times} times in the telegram.`) : null,
      h('div.cb-opts', ...opts.map((o) => h('button.btn.opt', { type: 'button', class: chosen[word] === o ? 'on' : '', onclick: () => { chosen[word] = o; haptic(); sfx('key'); api.event('choose'); api.save({ chosen }); s.close(); render(); check(); } }, o.toLowerCase()))),
    ), { label: `Group ${num}` });
  }

  function check() {
    const filled = pz.hidden.every((w) => chosen[w]);
    const wrong = pz.hidden.filter((w) => chosen[w] && chosen[w] !== w).length;
    if (filled && !wrong && !done) { done = true; tele.classList.add('solved-pulse'); setTimeout(() => api.solved(), 600); return; }
    status.textContent = filled ? `${wrong} ${wrong === 1 ? 'group doesn’t' : 'groups don’t'} fit yet.` : `${pz.hidden.filter((w) => chosen[w]).length} of ${pz.hidden.length} missing words`;
  }

  function render() {
    tele.replaceChildren(...pz.msg.map((w, i) => {
      const hid = hidden.has(w);
      const c = chosen[w];
      return h(hid ? 'button.grp' : 'span.grp', { type: hid ? 'button' : null, class: hid ? (c ? 'user' : 'blank') : '', onclick: hid ? () => open(w, i) : null, 'aria-label': `Group ${pz.book[w]}: ${hid ? (c ? `you chose ${c}` : 'unknown') : w}` },
        h('span.grp-n', pz.book[w]), h('span.grp-w', hid ? (c ? c.toLowerCase() : '?') : w.toLowerCase()));
    }));
  }
  render(); check();

  function nudge() {
    const wrong = pz.hidden.filter((w) => chosen[w] && chosen[w] !== w);
    if (wrong.length) return `${wrong.length === 1 ? 'One word doesn’t' : `${wrong.length} words don’t`} belong. Read the telegram aloud, and check that each word falls between its neighbours in the book.`;
    const times = (w) => pz.msg.filter((x) => x === w).length;
    const target = pz.hidden.filter((w) => !chosen[w]).sort((a, b) => times(b) - times(a))[0];
    if (!target) return 'Every group is filled.';
    const at = pz.msg.indexOf(target);
    const say = (w) => (w == null ? '' : hidden.has(w) ? (chosen[w] || '…').toLowerCase() : w.toLowerCase());
    return `Try group ${pz.book[target]}. It reads “${[say(pz.msg[at - 2]), say(pz.msg[at - 1]), `____ (${target.length} letters)`, say(pz.msg[at + 1])].filter(Boolean).join(' ')}”${times(target) > 1 ? `, and it appears ${times(target)} times` : ''}.`;
  }

  return {
    nudge,
    hint() {
      const target = pz.hidden.find((w) => chosen[w] && chosen[w] !== w) || pz.hidden.find((w) => !chosen[w]);
      if (!target) return 'Nothing left to hint.';
      chosen[target] = target; api.save({ chosen }); render(); check();
      return `Group ${pz.book[target]} is “${target.toLowerCase()}”.`;
    },
    reveal() { for (const w of pz.hidden) chosen[w] = w; render(); },
  };
}
