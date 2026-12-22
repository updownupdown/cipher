// Three questions per chapter. The first option is the right one; the page shuffles them.
export const DEBRIEF = {
  scytale: [
    { q: 'What does a transposition cipher change?', o: ['The order of the letters', 'The letters themselves', 'Both at once'], why: 'Every letter of the message is still there. That’s why letter counts look like ordinary English.' },
    { q: 'A strip has 35 letters and fills its rod evenly. Which rod is worth trying first?', o: ['5 letters per turn', '6 letters per turn', '8 letters per turn'], why: '35 = 5 × 7, so a rod of 5 or 7 leaves no gaps. 6 and 8 would leave an uneven edge.' },
    { q: 'An intercept’s commonest letters are E, T and A, but it reads as nonsense. What is it?', o: ['Probably a transposition', 'Probably a Caesar shift', 'Probably a one-time pad'], why: 'Normal counts with jumbled words mean the letters are right and only the order is wrong.' },
  ],
  caesar: [
    { q: 'Why is a shift cipher so weak?', o: ['It has only 25 keys to try', 'It leaves the vowels alone', 'It keeps the letters in A to Z order'], why: 'Trying every key is called brute force. A cipher needs far too many keys for that to work.' },
    { q: 'With a shift of 3, what does A become?', o: ['D', 'C', 'X'], why: 'Count three on from A: B, C, D. X is where you land going three the other way.' },
    { q: 'The commonest letter in a long shifted message is H. What’s your first guess at the shift?', o: ['3, because H would be E', '7, because H would be A', '8, because H is the 8th letter'], why: 'E is usually the commonest letter in English, and H is three places after E.' },
  ],
  kindi: [
    { q: 'There are about 4 × 10²⁶ substitution alphabets. Why does counting still win?', o: ['Each letter keeps its own frequency', 'Most of those alphabets are never used', 'Short words are left out'], why: 'A substitution renames the letters but not how often they appear, so the language’s fingerprint survives.' },
    { q: 'A cipher word reads XYYZ. Which plain word could it be?', o: ['BOOK', 'THAT', 'COLD'], why: 'The middle letters repeat. BOOK has that shape. THAT repeats its first and last letters, and COLD repeats none.' },
    { q: 'When does frequency analysis work least well?', o: ['On very short messages', 'On very long messages', 'On messages about war'], why: 'Counts need room to settle. In a dozen letters, E may not even appear.' },
  ],
  babington: [
    { q: 'What was a null for?', o: ['To spoil the letter counts', 'To mark the end of a word', 'To stand for the queen’s name'], why: 'Nulls mean nothing. They are there to waste a codebreaker’s time and blur the frequencies.' },
    { q: 'How did Walsingham learn the plotters’ names?', o: ['A forged postscript asked for them', 'Babington confessed by letter', 'They were hidden in the nulls'], why: 'Phelippes added a line in Mary’s own cipher asking Babington to name the six gentlemen.' },
    { q: 'What lesson does the plot leave?', o: ['A weak cipher can be worse than none', 'More symbols make a cipher unbreakable', 'Codes should never use words'], why: 'Mary wrote things in cipher that she would never have written openly.' },
  ],
  vigenere: [
    { q: 'The same fragment appears twice, 24 letters apart. What does that suggest?', o: ['The key length divides 24', 'The key is 24 letters long', 'The shift is 24'], why: 'The key had to be at the same point both times, so a whole number of keys fits in the gap: 2, 3, 4, 6, 8, 12 or 24.' },
    { q: 'Once you know the key length, what is each column?', o: ['A plain Caesar shift', 'A transposition', 'Random letters'], why: 'Every letter in a column was shifted by the same key letter, so counting works again.' },
    { q: 'Why do letter counts look flat in a Vigenère message?', o: ['One plain letter becomes several cipher letters', 'The commonest letters are removed', 'The message is written backwards'], why: 'An E can turn into a different letter at each key position, so its tall bar is shared out.' },
  ],
  greatcipher: [
    { q: 'What did each number in the Great Cipher usually stand for?', o: ['A syllable', 'A letter', 'A whole word'], why: 'There were 587 numbers: too many for letters, too few for a dictionary. About right for syllables.' },
    { q: 'How did Bazeries get his first way in?', o: ['He guessed that a repeated run meant “the enemies”', 'He found the codebook in an archive', 'He counted single letters'], why: 'Guessing a phrase the writer must have used is called a crib. Bletchley Park used the same idea on Enigma.' },
    { q: 'What was a trap number for?', o: ['To make a codebreaker misread what came before', 'To mark the end of the letter', 'To name the sender'], why: 'It told the real reader to ignore the number before it. Anyone else would try to make sense of a stray syllable.' },
  ],
  playfair: [
    { q: 'What does Playfair encipher at a time?', o: ['Pairs of letters', 'Single letters', 'Whole words'], why: 'There are only 26 letters but hundreds of pairs, so counts are far thinner and harder to use.' },
    { q: 'Two plain letters sit at opposite corners of a rectangle. What replaces each?', o: ['The corner in its own row', 'The letter below it', 'The letter to its right'], why: 'Each letter keeps its row and takes the other’s column. The row and column rules cover the other cases.' },
    { q: 'Why did a keyword make the square easier to rebuild?', o: ['The leftover letters follow in alphabetical order', 'Keywords are always short', 'The keyword is sent with the message'], why: 'After the keyword the rest of the alphabet runs in order, so a gap between R and T is probably S.' },
  ],
  zimmermann: [
    { q: 'In a one-part code, what does a group’s number tell you?', o: ['Roughly where its word sits in the dictionary', 'How many letters its word has', 'How often its word is used'], why: 'Numbers and words both run in order, so known neighbours hem an unknown word in.' },
    { q: 'What is the difference between a code and a cipher?', o: ['A code swaps words, a cipher works on letters', 'A code is secret, a cipher is public', 'A code uses numbers, a cipher never does'], why: 'Codes replace words or phrases from a book. Ciphers follow a rule, letter by letter.' },
    { q: 'Why did Britain get a second copy of the telegram in Mexico City?', o: ['To hide that it could read German codes', 'Because the first copy was lost', 'Because the first copy was in Spanish'], why: 'Germany could then blame a leak in Mexico and go on using codes Britain could read.' },
  ],
  adfgvx: [
    { q: 'Why were the letters A, D, F, G, V and X chosen?', o: ['They sound unlike each other in Morse', 'They are the commonest in German', 'They spell the keyword'], why: 'Distinct Morse signals meant fewer mistakes by tired radio operators.' },
    { q: 'ADFGVX stacks two ciphers. Which two?', o: ['A substitution, then a transposition', 'Two transpositions', 'A shift, then a code'], why: 'The checkerboard turns each letter into a pair, and the column shuffle then splits the pairs up.' },
    { q: 'What does splitting the pairs achieve?', o: ['Pair counts vanish until the columns are back in order', 'The message gets shorter', 'The checkerboard is no longer needed'], why: 'Half of each letter ends up far from the other half, so there is nothing whole to count.' },
  ],
  enigma: [
    { q: 'Which letter can Enigma never turn an E into?', o: ['E', 'T', 'X'], why: 'The reflector sends current back by a different wire, so no letter enciphers to itself. That helped analysts place cribs.' },
    { q: 'What is a crib?', o: ['A word you expect in the message', 'A captured codebook', 'A copy of the machine'], why: 'Predictable messages, like a daily weather report, gave the bombe something to test against.' },
    { q: 'Who first broke the German army’s Enigma?', o: ['Polish mathematicians, in 1932', 'Alan Turing, in 1940', 'Room 40, in 1918'], why: 'Marian Rejewski and his colleagues did, and in 1939 they shared their work with Britain and France.' },
  ],
  venona: [
    { q: 'When is a one-time pad unbreakable?', o: ['When the key is random, secret and never reused', 'When the message is short', 'When it is sent in groups of five'], why: 'Then every possible message is equally likely, and there is nothing to work from.' },
    { q: 'What happens if two messages use the same pad page?', o: ['Subtracting one from the other cancels the pad', 'Both become random', 'The second erases the first'], why: 'What is left mixes only the two plain messages, and both of those are language you can guess at.' },
    { q: 'You try “ the ” in cable A and cable B shows “XQJKZ”. What does that mean?', o: ['The guess is wrong at that place', 'Cable B uses a different pad', 'You have found the key'], why: 'A right guess in one cable makes readable text in the other. Gibberish rules the place out.' },
  ],
  publickey: [
    { q: 'What problem do public keys solve?', o: ['Sharing a key without meeting first', 'Making messages shorter', 'Hiding that a message was sent'], why: 'Every earlier cipher needed both sides to hold the same secret beforehand. Here the locking key can be printed in a magazine.' },
    { q: 'Why is RSA hard to break?', o: ['Undoing a multiplication of two big primes is very slow', 'The public key is kept secret', 'It changes key with every letter'], why: 'Multiplying two primes is quick. Finding them again from the product is not, once they are hundreds of digits long.' },
    { q: 'You and Bob agree on a number in the open. What does an eavesdropper never hear?', o: ['How many times each of you multiplied', 'The size of the clock', 'The numbers you send each other'], why: 'The clock, the multiplier and both results are public. The two secret counts never leave home.' },
  ],
};

/** Ranks, by seals earned out of 72. */
export const RANKS = [
  [0, 'Recruit'], [1, 'Junior clerk'], [4, 'Cipher clerk'], [9, 'Decipherer'], [16, 'Cryptanalyst'],
  [26, 'Senior cryptanalyst'], [38, 'Head of section'], [50, 'Chief codebreaker'], [72, 'Master of the Black Chamber'],
];
export function rankFor(seals) {
  let i = 0;
  while (i + 1 < RANKS.length && seals >= RANKS[i + 1][0]) i++;
  return { i, name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1] || null };
}
