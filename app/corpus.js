// Plaintexts. Real passages from public-domain books and speeches, and invented dispatches in each era's voice.
import { pick, randInt } from './util.js';

export const PASSAGES = [
  { id: 'dickens-two-cities', by: 'Charles Dickens', work: 'A Tale of Two Cities', year: 1859, text: 'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair.' },
  { id: 'austen-pride', by: 'Jane Austen', work: 'Pride and Prejudice', year: 1813, text: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.' },
  { id: 'melville-ishmael', by: 'Herman Melville', work: 'Moby-Dick', year: 1851, text: 'Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.' },
  { id: 'dickens-carol', by: 'Charles Dickens', work: 'A Christmas Carol', year: 1843, text: 'Marley was dead: to begin with. There is no doubt whatever about that.' },
  { id: 'carroll-alice', by: 'Lewis Carroll', work: "Alice's Adventures in Wonderland", year: 1865, text: 'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it.' },
  { id: 'carroll-walrus', by: 'Lewis Carroll', work: 'Through the Looking-Glass', year: 1871, text: 'The time has come, the Walrus said, to talk of many things: of shoes and ships and sealing-wax, of cabbages and kings.' },
  { id: 'bronte-eyre', by: 'Charlotte Brontë', work: 'Jane Eyre', year: 1847, text: 'There was no possibility of taking a walk that day.' },
  { id: 'doyle-bohemia', by: 'Arthur Conan Doyle', work: 'A Scandal in Bohemia', year: 1891, text: 'To Sherlock Holmes she is always the woman. I have seldom heard him mention her under any other name.' },
  { id: 'doyle-four', by: 'Arthur Conan Doyle', work: 'The Sign of the Four', year: 1890, text: 'How often have I said to you that when you have eliminated the impossible, whatever remains, however improbable, must be the truth?' },
  { id: 'poe-goldbug', by: 'Edgar Allan Poe', work: 'The Gold-Bug', year: 1843, text: "A good glass in the bishop's hostel in the devil's seat forty-one degrees and thirteen minutes northeast and by north main branch seventh limb east side shoot from the left eye of the death's-head a bee-line from the tree through the shot fifty feet out." },
  { id: 'poe-raven', by: 'Edgar Allan Poe', work: 'The Raven', year: 1845, text: 'Once upon a midnight dreary, while I pondered, weak and weary, over many a quaint and curious volume of forgotten lore.' },
  { id: 'lincoln-gettysburg', by: 'Abraham Lincoln', work: 'The Gettysburg Address', year: 1863, text: 'Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.' },
  { id: 'declaration', by: 'Thomas Jefferson and the Continental Congress', work: 'The Declaration of Independence', year: 1776, text: 'We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.' },
  { id: 'shakespeare-romans', by: 'William Shakespeare', work: 'Julius Caesar', year: 1599, text: 'Friends, Romans, countrymen, lend me your ears; I come to bury Caesar, not to praise him.' },
  { id: 'shakespeare-hamlet', by: 'William Shakespeare', work: 'Hamlet', year: 1600, text: "To be, or not to be, that is the question: whether 'tis nobler in the mind to suffer the slings and arrows of outrageous fortune, or to take arms against a sea of troubles." },
  { id: 'shakespeare-breach', by: 'William Shakespeare', work: 'Henry V', year: 1599, text: 'Once more unto the breach, dear friends, once more; or close the wall up with our English dead.' },
  { id: 'shakespeare-macbeth', by: 'William Shakespeare', work: 'Macbeth', year: 1606, text: 'Tomorrow, and tomorrow, and tomorrow, creeps in this petty pace from day to day, to the last syllable of recorded time.' },
  { id: 'thoreau-walden', by: 'Henry David Thoreau', work: 'Walden', year: 1854, text: 'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.' },
  { id: 'darwin-origin', by: 'Charles Darwin', work: 'On the Origin of Species', year: 1859, text: 'There is grandeur in this view of life, with its several powers, having been originally breathed into a few forms or into one.' },
  { id: 'wells-worlds', by: 'H. G. Wells', work: 'The War of the Worlds', year: 1898, text: "No one would have believed in the last years of the nineteenth century that this world was being watched keenly and closely by intelligences greater than man's and yet as mortal as his own." },
  { id: 'twain-huck', by: 'Mark Twain', work: 'Adventures of Huckleberry Finn', year: 1884, text: "You don't know about me without you have read a book by the name of The Adventures of Tom Sawyer; but that ain't no matter." },
  { id: 'kipling-if', by: 'Rudyard Kipling', work: 'If—', year: 1910, text: 'If you can keep your head when all about you are losing theirs and blaming it on you.' },
  { id: 'wordsworth-cloud', by: 'William Wordsworth', work: 'I Wandered Lonely as a Cloud', year: 1807, text: "I wandered lonely as a cloud that floats on high o'er vales and hills, when all at once I saw a crowd, a host, of golden daffodils." },
  { id: 'dickens-pip', by: 'Charles Dickens', work: 'Great Expectations', year: 1861, text: "My father's family name being Pirrip, and my Christian name Philip, my infant tongue could make of both names nothing longer or more explicit than Pip. So, I called myself Pip, and came to be called Pip." },
  { id: 'grahame-mole', by: 'Kenneth Grahame', work: 'The Wind in the Willows', year: 1908, text: 'The Mole had been working very hard all the morning, spring-cleaning his little home.' },
  { id: 'shelley-ozymandias', by: 'Percy Bysshe Shelley', work: 'Ozymandias', year: 1818, text: 'Look on my works, ye Mighty, and despair! Nothing beside remains. Round the decay of that colossal wreck, boundless and bare, the lone and level sands stretch far away.' },
  { id: 'caesar-gaul', by: 'Julius Caesar', work: 'The Gallic War, translated by McDevitte and Bohn', year: 1869, text: 'All Gaul is divided into three parts, one of which the Belgae inhabit, the Aquitani another, those who in their own language are called Celts, in ours Gauls, the third.' },
  { id: 'austen-emma', by: 'Jane Austen', work: 'Emma', year: 1815, text: 'Emma Woodhouse, handsome, clever, and rich, with a comfortable home and happy disposition, seemed to unite some of the best blessings of existence.' },
  { id: 'tolstoy-anna', by: 'Leo Tolstoy', work: 'Anna Karenina, translated by Constance Garnett', year: 1901, text: 'Happy families are all alike; every unhappy family is unhappy in its own way.' },
  { id: 'dickens-copperfield', by: 'Charles Dickens', work: 'David Copperfield', year: 1850, text: 'Whether I shall turn out to be the hero of my own life, or whether that station will be held by anybody else, these pages must show.' },
  { id: 'keats-beauty', by: 'John Keats', work: 'Endymion', year: 1818, text: 'A thing of beauty is a joy for ever: its loveliness increases; it will never pass into nothingness.' },
  { id: 'blake-tyger', by: 'William Blake', work: 'The Tyger', year: 1794, text: 'Tyger Tyger, burning bright, in the forests of the night; what immortal hand or eye could frame thy fearful symmetry?' },
  { id: 'dickinson-death', by: 'Emily Dickinson', work: 'Because I could not stop for Death', year: 1890, text: 'Because I could not stop for Death, he kindly stopped for me; the carriage held but just ourselves and Immortality.' },
  { id: 'whitman-captain', by: 'Walt Whitman', work: 'O Captain! My Captain!', year: 1865, text: 'O Captain! my Captain! our fearful trip is done, the ship has weathered every rack, the prize we sought is won.' },
  { id: 'stevenson-treasure', by: 'Robert Louis Stevenson', work: 'Treasure Island', year: 1883, text: "Fifteen men on the dead man's chest, yo-ho-ho, and a bottle of rum!" },
  { id: 'shelley-frankenstein', by: 'Mary Shelley', work: 'Frankenstein', year: 1818, text: 'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.' },
  { id: 'shakespeare-sonnet18', by: 'William Shakespeare', work: 'Sonnet 18', year: 1609, text: "Shall I compare thee to a summer's day? Thou art more lovely and more temperate: rough winds do shake the darling buds of May, and summer's lease hath all too short a date." },
  { id: 'shakespeare-tempest', by: 'William Shakespeare', work: 'The Tempest', year: 1611, text: 'We are such stuff as dreams are made on, and our little life is rounded with a sleep.' },
  { id: 'dickens-bleak', by: 'Charles Dickens', work: 'Bleak House', year: 1853, text: "London. Michaelmas term lately over, and the Lord Chancellor sitting in Lincoln's Inn Hall. Implacable November weather." },
  { id: 'doyle-observe', by: 'Arthur Conan Doyle', work: 'A Scandal in Bohemia', year: 1891, text: 'You see, but you do not observe. The distinction is clear.' },
  { id: 'lincoln-malice', by: 'Abraham Lincoln', work: 'Second Inaugural Address', year: 1865, text: 'With malice toward none, with charity for all, with firmness in the right as God gives us to see the right, let us strive on to finish the work we are in.' },
  { id: 'poe-telltale', by: 'Edgar Allan Poe', work: 'The Tell-Tale Heart', year: 1843, text: 'True! nervous, very, very dreadfully nervous I had been and am; but why will you say that I am mad?' },
  { id: 'carroll-king', by: 'Lewis Carroll', work: "Alice's Adventures in Wonderland", year: 1865, text: 'Begin at the beginning, the King said, very gravely, and go on till you come to the end: then stop.' },
  { id: 'wilde-truth', by: 'Oscar Wilde', work: 'The Importance of Being Earnest', year: 1895, text: 'The truth is rarely pure and never simple.' },
  { id: "wells-time", by: "H. G. Wells", work: "The Time Machine", year: 1895, text: "The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us. His grey eyes shone and twinkled, and his usually pale face was flushed and animated." },
  { id: "wells-invisible", by: "H. G. Wells", work: "The Invisible Man", year: 1897, text: "The stranger came early in February, one wintry day, through a biting wind and a driving snow, the last snowfall of the year, over the down, walking from Bramblehurst railway station, and carrying a little black portmanteau in his thickly gloved hand." },
  { id: "barrie-peter", by: "J. M. Barrie", work: "Peter and Wendy", year: 1911, text: "All children, except one, grow up. They soon know that they will grow up, and the way Wendy knew was this. One day when she was two years old she was playing in a garden, and she plucked another flower and ran with it to her mother." },
  { id: "baum-oz", by: "L. Frank Baum", work: "The Wonderful Wizard of Oz", year: 1900, text: "Dorothy lived in the midst of the great Kansas prairies, with Uncle Henry, who was a farmer, and Aunt Em, who was the farmer's wife. Their house was small, for the lumber to build it had to be carried by wagon many miles." },
  { id: "london-wild", by: "Jack London", work: "The Call of the Wild", year: 1903, text: "Buck did not read the newspapers, or he would have known that trouble was brewing, not alone for himself, but for every tide-water dog, strong of muscle and with warm, long hair, from Puget Sound to San Diego." },
  { id: "london-fang", by: "Jack London", work: "White Fang", year: 1906, text: "Dark spruce forest frowned on either side the frozen waterway. The trees had been stripped by a recent wind of their white covering of frost, and they seemed to lean towards each other, black and ominous, in the fading light." },
  { id: "conrad-darkness", by: "Joseph Conrad", work: "Heart of Darkness", year: 1899, text: "The Nellie, a cruising yawl, swung to her anchor without a flutter of the sails, and was at rest. The flood had made, the wind was nearly calm, and being bound down the river, the only thing for it was to come to and wait for the turn of the tide." },
  { id: "burnett-garden", by: "Frances Hodgson Burnett", work: "The Secret Garden", year: 1911, text: "When Mary Lennox was sent to Misselthwaite Manor to live with her uncle everybody said she was the most disagreeable-looking child ever seen. It was true, too." },
  { id: "bronte-heights", by: "Emily Brontë", work: "Wuthering Heights", year: 1847, text: "I have just returned from a visit to my landlord, the solitary neighbour that I shall be troubled with. This is certainly a beautiful country!" },
  { id: "wilde-dorian", by: "Oscar Wilde", work: "The Picture of Dorian Gray", year: 1891, text: "The studio was filled with the rich odour of roses, and when the light summer wind stirred amidst the trees of the garden, there came through the open door the heavy scent of the lilac, or the more delicate perfume of the pink-flowering thorn." },
  { id: "grahame-boats", by: "Kenneth Grahame", work: "The Wind in the Willows", year: 1908, text: "Believe me, my young friend, there is nothing, absolute nothing, half so much worth doing as simply messing about in boats." },
  { id: "carroll-queen", by: "Lewis Carroll", work: "Through the Looking-Glass", year: 1871, text: "Now, here, you see, it takes all the running you can do, to keep in the same place. If you want to get somewhere else, you must run at least twice as fast as that!" },
  { id: "paine-crisis", by: "Thomas Paine", work: "The American Crisis", year: 1776, text: "These are the times that try men's souls. The summer soldier and the sunshine patriot will, in this crisis, shrink from the service of their country; but he that stands by it now, deserves the love and thanks of man and woman." },
  { id: "stoker-dracula", by: "Bram Stoker", work: "Dracula", year: 1897, text: "Welcome to my house. Come freely. Go safely; and leave something of the happiness you bring!" },
  { id: "doyle-tangled", by: "Arthur Conan Doyle", work: "A Study in Scarlet", year: 1887, text: "There's the scarlet thread of murder running through the colourless skein of life, and our duty is to unravel it, and isolate it, and expose every inch of it." },
  { id: "twain-saturday", by: "Mark Twain", work: "The Adventures of Tom Sawyer", year: 1876, text: "Saturday morning was come, and all the summer world was bright and fresh, and brimming with life. There was a song in every heart; and if the heart was young the music issued at the lips." },
  { id: "alcott-women", by: "Louisa May Alcott", work: "Little Women", year: 1868, text: "Christmas won't be Christmas without any presents, grumbled Jo, lying on the rug. It's so dreadful to be poor! sighed Meg, looking down at her old dress." },
  { id: "swift-gulliver", by: "Jonathan Swift", work: "Gulliver's Travels", year: 1726, text: "My father had a small estate in Nottinghamshire: I was the third of five sons. He sent me to Emanuel College in Cambridge at fourteen years old, where I resided three years, and applied myself close to my studies." },
  { id: "defoe-crusoe", by: "Daniel Defoe", work: "Robinson Crusoe", year: 1719, text: "It happened one day, about noon, going towards my boat, I was exceedingly surprised with the print of a man's naked foot on the shore, which was very plain to be seen on the sand." },
  { id: "carroll-mad", by: "Lewis Carroll", work: "Alice's Adventures in Wonderland", year: 1865, text: "But I don't want to go among mad people, Alice remarked. Oh, you can't help that, said the Cat: we're all mad here. I'm mad. You're mad." },
];
export const passageById = Object.fromEntries(PASSAGES.map((p) => [p.id, p]));

// ---------- Invented dispatches, by era ----------
const ERAS = {
  sparta: {
    label: 'An invented Spartan dispatch',
    slots: {
      who: ['the ephors', 'the council', 'the admiral', 'the harmost', 'the king'],
      ships: ['ten ships', 'twenty ships', 'the fleet', 'three triremes', 'every hull you have'],
      place: ['Sestos', 'the Hellespont', 'Lampsacus', 'Byzantium', 'the harbour at Gytheion', 'Aegospotami', 'Samos', 'Ephesus'],
      when: ['before the new moon', 'at first light', 'within ten days', 'before the festival', 'when the wind turns'],
      act: ['come home at once', 'hold your position', 'sail north', 'send the silver', 'trust no Athenian', 'burn the grain stores'],
    },
    forms: [
      '{who} order you to {act} {when}', 'bring {ships} to {place} {when}', '{who} say {act}; the Athenians watch {place}',
      'the enemy gathers at {place}; {act}', 'send {ships} to {place} and {act}', 'you are recalled by {who}; {act} {when}',
    ],
  },
  rome: {
    label: 'An invented Roman dispatch',
    slots: {
      unit: ['the tenth legion', 'the cavalry', 'the auxiliaries', 'the ninth legion', 'two cohorts', 'the archers', 'the scouts'],
      place: ['the river', 'the forest road', 'the hill fort', 'Alesia', 'the Rhine', 'the northern ford', 'the marsh', 'the bridge'],
      when: ['at dawn', 'at the third hour', 'before nightfall', 'on the ides', 'after the storm', 'when the signal fires are lit'],
      act: ['hold the ford', 'burn the bridge', 'march north', 'make camp', 'wait for my signal', 'take the high ground', 'send grain'],
      who: ['Labienus', 'Pompey', 'the senate', 'Vercingetorix', 'Cicero', 'the tribune', 'Brutus'],
    },
    forms: [
      '{unit} will cross {place} {when}', 'tell {who} to {act} {when}', 'do not trust {who}; {act}', '{unit} must {act} {when}',
      'the Gauls are massing near {place}; {act}', 'march {unit} to {place} and {act}', '{who} is at {place}; {act} {when}',
    ],
  },
  tudor: {
    label: 'An invented letter in the style of 1586',
    slots: {
      who: ['the six gentlemen', 'our friends in the north', 'the Spanish ambassador', 'Master Babington', 'the priest', 'Ballard'],
      place: ['Chartley', 'the brewer at Burton', 'London', 'the port at Dover', 'Fotheringhay', 'the house in Holborn'],
      act: ['burn this letter', 'trust the brewer with your reply', 'wait for word from Paris', 'speak to no one', 'send horses', 'make ready the men'],
      when: ['before midsummer', 'within the week', 'upon the signal', 'when the barrels come', 'after Michaelmas'],
    },
    forms: [
      '{who} are ready; {act} {when}', 'send your answer by {place}; {act}', 'I pray you {act} {when}', 'letters will come by {place} {when}',
      'the plot goes forward; {who} wait {when}', 'deliver this to {who} at {place} and {act}',
    ],
  },
  field: {
    label: 'An invented field message from the First World War',
    slots: {
      unit: ['second battalion', 'the artillery', 'the reserve', 'third company', 'the cavalry', 'the machine gun section', 'the sappers'],
      place: ['hill one nine two', 'the crossroads', 'the old mill', 'the wood north of the canal', 'the railway cutting', 'the ridge', 'the farm at the bend', 'the church tower'],
      when: ['at dawn', 'at zero hour', 'tonight', 'at five', 'before noon', 'after the barrage', 'at first light'],
      act: ['attack', 'withdraw', 'hold', 'advance', 'dig in', 'shell', 'cut the wire before'],
      what: ['ammunition', 'stretchers', 'water', 'reinforcements', 'rations', 'flares', 'signal wire'],
    },
    forms: [
      '{unit} will {act} {place} {when}', 'enemy battery at {place}; shell it {when}', 'send {what} to {place} {when}',
      '{unit} to {act} {when}; hold {place} at all costs', 'gas reported at {place}; {unit} {act} {when}', 'no {what} left at {place}; send more {when}',
    ],
  },
  network: {
    label: 'An invented message from the early days of computer networks',
    slots: {
      who: ['the lab', 'the night operator', 'Stanford', 'the professor', 'my office', 'the other terminal'],
      what: ['the new program', 'the budget', 'the tape', 'the test results', 'the key', 'the list of names'],
      when: ['after midnight', 'before the demo', 'on Monday', 'when the line is free', 'by noon'],
      act: ['change your password', 'log off now', 'trust no one on this line', 'send the file again', 'print nothing', 'call me first'],
    },
    forms: ['send {what} to {who} {when}', '{who} has {what}; {act}', '{act} {when}', 'do not mail {what} to {who}', '{who} will move {what} {when}'],
  },
  coldwar: {
    label: 'An invented intercept in the style of the 1940s',
    slots: {
      who: ['the source', 'the courier', 'our friend', 'the engineer', 'the new contact', 'the agent'],
      place: ['the station', 'the bridge', 'the museum', 'the cafe on the corner', 'the park', 'the library', 'the hotel lobby'],
      when: ['on friday', 'at noon', 'next week', 'on the first of the month', 'tonight', 'at nine'],
      what: ['the plans', 'the report', 'the films', 'the money', 'the new address', 'the photographs', 'the letter'],
      act: ['meet', 'pay', 'warn', 'watch', 'call off the meeting with'],
    },
    forms: [
      '{act} {who} at {place} {when}', '{who} will bring {what} to {place} {when}', 'do not contact {who}; use {place} {when}',
      'pass {what} to {who} {when}', '{who} has {what}; {act} him at {place}', 'the center asks you to {act} {who} {when}',
    ],
  },
};

/** One invented dispatch: a sentence or two from an era's templates. */
export function dispatch(rng, era, minLetters = 40) {
  const e = ERAS[era];
  let text = '';
  let guard = 0;
  while (text.replace(/[^a-z]/gi, '').length < minLetters && guard++ < 8) {
    const f = pick(rng, e.forms);
    const s = f.replace(/\{(\w+)\}/g, (_, k) => pick(rng, e.slots[k]));
    const sentence = s.charAt(0).toUpperCase() + s.slice(1) + '.';
    text += (text ? ' ' : '') + sentence;
  }
  return { id: `${era}-${Math.floor(rng() * 1e9)}`, text, by: null, work: e.label, year: null, invented: true };
}

/** A plaintext for a puzzle: a real passage (not recently used) or an era dispatch. */
export function plaintextFor(rng, { era, used = [], realShare = 0.6, minLetters = 40, maxLetters = 400 }) {
  const fits = PASSAGES.filter((p) => {
    const n = p.text.replace(/[^a-z]/gi, '').length;
    return n >= minLetters && n <= maxLetters;
  });
  const fresh = fits.filter((p) => !used.includes(p.id));
  if (era && (rng() > realShare || !fits.length)) return dispatch(rng, era, minLetters);
  const pool = fresh.length ? fresh : fits;
  return pool[randInt(rng, pool.length)];
}

/** "Charles Dickens, A Tale of Two Cities, 1859" or the dispatch label. */
export function sourceLine(p) {
  if (!p) return '';
  if (p.invented) return p.work;
  return [p.by, p.work, p.year].filter(Boolean).join(', ');
}
