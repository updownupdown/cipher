// The Vane file: one invented story told over five messages. Each answer opens the next.
import { seeded } from './util.js';

const src = (id, text, work) => ({ id: `vane-${id}`, text, work: `${work}, from the Vane file (fiction)`, invented: true });

export const SUSPECTS = [
  { id: 'pym', name: 'Harold Pym', job: 'Keeps the archive' },
  { id: 'marsh', name: 'Edith Marsh', job: 'Wireless operator' },
  { id: 'calder', name: 'Tom Calder', job: 'Duty officer, nights only' },
  { id: 'lenz', name: 'Ruth Lenz', job: 'Translates from German' },
];

export const PARTS = [
  {
    ch: 'scytale', title: 'The strip on the pencil',
    text: 'Agnes Vane has run the Chamber for eleven years. On Monday her chair is empty. On her desk is a pencil, and a strip of paper that has been wound round something thicker.',
    brief: 'Vane left this for you. Find the rod she wound it on.',
    make: (m) => m.custom(src(1, 'Someone here sells our keys to a buyer. I have gone where the thief cannot find me. Look behind the clock.', 'Agnes Vane’s note'), 7, 1),
    q: { q: 'Where do you look?', o: ['Behind the clock', 'In the archive safe', 'Under the stairs'], why: 'Folded into the back of the office clock is a letter in a hand you don’t know.' },
  },
  {
    ch: 'vigenere', title: 'Behind the clock',
    text: 'It isn’t Vane’s writing. The thief has been using the clock as a letterbox. Four people have a key to this room.',
    brief: 'The thief’s letter to the buyer. The keyword repeats, so find its length.',
    make: (m) => m.custom(src(2, 'I can copy the new keys for you, but only while the office is busy. I work by day and I am never here after six, so do not come to the window at night again. Pay me the rest on Friday at the usual bench. Next time write back to me in pairs. Our square is built on the words copper kettle.', 'The thief’s letter'), 'RIVER', 1),
    q: { q: 'Who does this letter clear?', o: ['Tom Calder', 'Edith Marsh', 'Harold Pym'], why: 'The thief works by day and is never in the office after six. Calder works only nights.' }, clears: 'calder',
  },
  {
    ch: 'playfair', title: 'The buyer answers',
    text: 'On Friday you watch the bench. The buyer leaves a newspaper, and the crossword has been filled in with nonsense, two letters to a square.',
    brief: 'The thief said the square is built on COPPER KETTLE. Write the keyword in first, without repeats, then the rest of the alphabet in order, with no J.',
    make: (m) => m.custom(seeded(1947), src(3, 'The German papers you copied were no use. You told me you could not read a word of them. Send only English ones. Next time use columns under the word hospital.', 'The buyer’s reply'), 'COPPER KETTLE', 13, 1),
    q: { q: 'Who does this clear?', o: ['Ruth Lenz', 'Harold Pym', 'Edith Marsh'], why: 'The thief can’t read a word of German. Lenz translates it for a living.' }, clears: 'lenz',
  },
  {
    ch: 'adfgvx', title: 'Six letters',
    text: 'A telegram goes out from the post office across the road, paid for in coins. Only six letters appear in it. Two names are left.',
    brief: 'The key is HOSPITAL. Its letters in alphabetical order are A H I L O P S T, and the columns were sent in that order. So the first column sent belongs under the A, in seventh place.',
    make: (m) => ({ ...m.custom(seeded(1948), src(4, 'From now on I use the machine. Left wheel N, middle wheel O. Every message will open with urgent.', 'The thief’s telegram'), 'HOSPITAL', 'From now on I use the machine. Left wheel N, middle wheel O. Every message will open with urgent.'), grade: 2 }),
    q: { q: 'You have the thief’s crib now. How will the next message begin?', o: ['URGENT', 'WETTER', 'HOSPITAL'], why: 'A word you know is coming is a crib. With two wheels given away as well, only the right wheel is left.' },
  },
  {
    ch: 'enigma', title: 'The machine',
    text: 'The stores book shows an old Enigma signed out in Vane’s name, in a hand that isn’t hers. That evening the wireless picks up a short message.',
    brief: 'The thief gave away two wheels: left N, middle O. Set those, then find the right wheel. The message opens with URGENT.',
    make: (m) => {
      const text = 'URGENT THE WIRELESS OPERATOR FOUND OUR CLOCK AND TOLD VANE MEET ME AT THE STATION AT SIX';
      return { ...m.custom(['I', 'II', 'III'], [13, 14, 19], [text, ''], [false, false, false], null, 0), crib: 'URGENT', clue: 'The telegram gave you two wheels: left at N, middle at O. With those set, step the right wheel through its 26 positions until all six letters of URGENT match.', source: src(5, text, 'The thief’s last message') };
    },
    q: { q: 'Who does this clear?', o: ['Edith Marsh', 'Harold Pym', 'Agnes Vane'], why: 'The wireless operator is the one who found the clock and warned Vane.' }, clears: 'marsh',
  },
];

export const THIEF = 'pym';
export const ENDING = [
  'Harold Pym is on platform two at six o’clock, with a suitcase full of the Chamber’s keys. So is Agnes Vane, on the bench behind him, reading a newspaper upside down.',
  '“Five ciphers,” she says as the constables lead him off, “and the ciphers were never the trouble. He told us his hours. He told us he had no German. He told us how his messages would start.”',
  'She hands you the pencil. “People give themselves away long before their ciphers do. Remember that, and you can have my chair.”',
];
