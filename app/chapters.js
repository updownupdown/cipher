// The chapters, in the order history broke them. Each names its bench (the solving tool) and tells its story.

export const GRADES = ['I', 'II', 'III'];

export const CHAPTERS = [
  {
    id: 'scytale', bench: 'scytale', year: 'c. 405 BC', place: 'Sparta', title: 'The Spartan scytale', short: 'Wind the strip on the right rod',
    tool: 'The rod', toolText: 'Change the rod’s thickness: how many letters go round it in one turn. At the right thickness the lines read.',
    story: [
      'Spartan commanders carried a wooden staff called a scytale. A strip of leather was wound around it in a spiral, the message written along its length, and the strip sent on alone. Unwound, it was a column of jumbled letters. Wound on a rod of the same thickness, it read again.',
      'Plutarch’s life of the admiral Lysander tells how the ephors, Sparta’s magistrates, recalled him with a scytale message around 404 BC.',
      'Historians still argue whether the scytale hid messages or mainly proved they were genuine. Either way it is a transposition cipher: every letter is the real one, only the order has changed. And there are only so many rods to try.',
    ],
    caseIntro: 'A strip of leather has reached the admiral’s ship. Find the rod it was written on.',
    after: 'Lysander obeyed. A transposition hides nothing about which letters are present, only where they sit, and a patient reader with a few rods can always find the order. The next cipher hides the letters themselves.',
    tips: ['Every letter is already the right letter; only the order is wrong.', 'A full rod uses every row, so the right thickness usually divides the strip’s length evenly.', 'Look for common words like THE, AND or ING forming along a row.'],
    grades: ['Short strips, readable rows glow', 'Longer strips, rods up to 9 letters', 'Long strips, rods up to 12, no help'],
  },
  {
    id: 'caesar', bench: 'shift', year: 'c. 50 BC', place: 'Rome', title: 'Caesar’s shift', short: 'Turn the wheel until it reads',
    tool: 'The cipher wheel', toolText: 'Turn the inner ring. Each turn shifts every letter of the message by one. There are only 25 shifts to try.',
    story: [
      'The Roman historian Suetonius, writing about 120 AD, describes Julius Caesar’s private letters: “If he had anything confidential to say, he wrote it in cipher, that is, by so changing the order of the letters of the alphabet, that not a word could be made out.” To read them, he says, “substitute the fourth letter of the alphabet, namely D, for A, and so with the others.”',
      'Caesar’s heir Augustus used a shift of just one letter.',
      'A shift has only 25 keys, so anyone who suspects one can simply try them all: the first brute-force attack. The wheel you will use is later: Leon Battista Alberti described the first cipher disk in 1467.',
    ],
    caseIntro: 'A tablet in Caesar’s hand. Turn the wheel until the Latin historian’s own words appear.',
    after: 'Shift ciphers survived for centuries anyway, in schoolrooms, diaries and even, in 1915, the Russian army’s field messages. The fix seemed obvious: don’t shift the alphabet, shuffle it.',
    tips: ['There are only 25 shifts. “Try all 25” shows them side by side.', 'Find the commonest letter: it is probably E. Its distance from E is the shift.', 'Short words help: a one-letter word is A or I.'],
    grades: ['Short messages with spaces', 'Longer messages, any shift', 'Letters run together in fives'],
  },
  {
    id: 'kindi', bench: 'substitution', year: 'c. 850', place: 'Baghdad', title: 'Al-Kindi counts letters', short: 'Frequency analysis',
    tool: 'Frequency bars', toolText: 'Tap a cipher letter, then the plain letter you think it hides. The bars show which letters are commonest. In English that’s usually E, T, A and O.',
    story: [
      'In a simple substitution each letter is swapped for another, always the same one. There are about 4 × 10²⁶ ways to shuffle the alphabet, far too many to try.',
      'Abu Yusuf Ya‘qub ibn Ishaq al-Kindi, a ninth-century scholar of Baghdad, saw that the shuffle keeps the language’s fingerprint. In A Manuscript on Deciphering Cryptographic Messages he explains how to count each letter in a ciphertext, compare the counts with a long sample of the same language, and match the commonest with the commonest.',
      'It is the oldest known description of frequency analysis. The manuscript was found again in 1987, in the Süleymaniye Library in Istanbul.',
      'Edgar Allan Poe made the method famous in his 1843 story “The Gold-Bug”, where Legrand reads a pirate’s note by counting its symbols.',
    ],
    caseIntro: 'Legrand’s pirate note from “The Gold-Bug”, enciphered afresh. Start with the commonest letter.',
    after: 'From al-Kindi on, any simple substitution was readable by someone patient enough to count. Code makers spent the next seven centuries trying to blur the counts.',
    tips: ['Start with the tallest bar: it is usually E, then T, A, O, I, N.', 'A repeated three-letter word is often THE or AND.', 'Tap a word, then a suggestion under the bars, to try a whole word at once.', 'Doubled letters are usually LL, EE, SS, OO or TT.'],
    grades: ['Spaces kept, two letters given', 'Spaces kept, nothing given', 'No spaces: letters in fives'],
  },
  {
    id: 'babington', bench: 'nomenclator', year: '1586', place: 'Chartley Hall', title: 'The Babington plot', short: 'Symbols, code words and nulls',
    tool: 'The nomenclator', toolText: 'Symbols stand for letters, a few stand for whole words, and some are nulls that mean nothing. Mark the nulls, name the words, and count the rest.',
    story: [
      'Mary, Queen of Scots, had been Elizabeth I’s prisoner for eighteen years. In 1586 a young Catholic gentleman, Anthony Babington, wrote to her of a plan to free her and kill the queen.',
      'Their letters went in and out of Chartley Hall in a waterproof case inside a beer barrel. The courier, Gilbert Gifford, worked for Elizabeth’s spymaster, Sir Francis Walsingham, and every letter was copied for Thomas Phelippes, Walsingham’s decipherer.',
      'Mary’s cipher was a nomenclator: symbols for letters, symbols for whole words, and nulls that meant nothing, put in to spoil the counts. Phelippes broke it by frequency analysis.',
      'When Mary approved the plan in writing, Phelippes added a forged postscript asking Babington for the names of the six gentlemen who would act. Mary was executed at Fotheringhay on 8 February 1587.',
    ],
    caseIntro: 'A letter smuggled out in a beer barrel. Find the nulls first: they break up the patterns of real words.',
    after: 'A cipher that is weak gives a false sense of safety, and that can be worse than no cipher at all. Mary wrote openly because she trusted hers.',
    tips: ['A symbol alone between gaps is probably a whole word.', 'Nulls appear anywhere, even mid-word, and break up word shapes. Mark them first.', 'Once the nulls are gone, count the rest as al-Kindi would.'],
    grades: ['Two nulls, four code words', 'Four nulls, six code words', 'Five nulls, eight code words'],
  },
  {
    id: 'vigenere', bench: 'vigenere', year: '1863', place: 'Prussia', title: 'Kasiski breaks the Vigenère', short: 'Find the key length, then the shifts',
    tool: 'The spacing finder', toolText: 'Repeated fragments sit a multiple of the key length apart. Pick the length the spacings agree on, then line up each column’s letters with English.',
    story: [
      'In 1553 Giovan Battista Bellaso described a cipher that shifts each letter by a different amount, set by a keyword. Blaise de Vigenère described a stronger cousin in 1586, and his name stuck to Bellaso’s. For three centuries it was called le chiffre indéchiffrable, the indecipherable cipher.',
      'Its strength: the same letter enciphers differently depending on where it falls, so letter counts flatten out.',
      'Its weakness: the keyword repeats. When a common word lines up with the same stretch of key twice, the same ciphertext appears twice, and the gap between the repeats is a multiple of the key’s length. Charles Babbage seems to have seen this around 1854 but never published. Friedrich Kasiski, a retired Prussian infantry officer, did in 1863.',
      'Once you know the length, the message splits into columns, and each column is a plain Caesar shift.',
    ],
    caseIntro: 'Dickens, enciphered with a repeating keyword. “It was the” repeats, and so do its ciphertexts.',
    after: 'After Kasiski, any repeating key was a weakness. The next century’s ciphers either scrambled letters in pairs, or tried for keys that never repeat at all.',
    tips: ['Repeats sit a multiple of the key length apart. The length that divides most gaps is your best bet.', 'Check with the coincidence test: the right length makes every column look like English (about .067).', 'For each column, line the tall bars up with E, T and A. Watch the message: right columns make every few letters read.'],
    grades: ['Keys of 3 or 4 letters', 'Keys of 5 or 6 letters', 'Keys of 7 to 9 letters'],
  },
  {
    id: 'playfair', bench: 'playfair', year: '1914', place: 'Fort Leavenworth', title: 'Playfair falls', short: 'Rebuild the 5 × 5 square',
    tool: 'The square', toolText: 'Letters go in pairs. Same row: take the letter to the left. Same column: the one above. Otherwise: the other two corners of their rectangle. Fill the missing cells until it reads.',
    story: [
      'Charles Wheatstone invented this cipher in 1854. His friend Lyon Playfair championed it so well that it took his name. It enciphers pairs of letters with a 5 × 5 square built from a keyword, so single-letter counts tell you little.',
      'The British army used it as a field cipher in the Boer War and the First World War: quick by hand, and the key was just a remembered word.',
      'But pairs have frequencies too, and the keyword’s structure leaks: after the keyword the rest of the alphabet follows in order. In 1914 a US Army lieutenant, Joseph Mauborgne, published the first full method of solution.',
      'In August 1943 an Australian coastwatcher sent word of John F. Kennedy’s wrecked PT-109 and its crew in Playfair.',
    ],
    caseIntro: 'The PT-109 message, as it is usually quoted, under the key ROYAL NEW ZEALAND NAVY. Some cells of the square are smudged.',
    after: 'Playfair was retired from serious use long before the war ended. Enciphering by hand had hit its limits; the next steps would mix ciphers together, or hand the work to machines.',
    tips: ['Tap a pair to see which rule decodes it: row, column or rectangle.', 'After the keyword, the rest of the alphabet follows in order, skipping J. Missing letters usually fit that run.', 'Pairs that read “··” touch a smudged cell. Fill the cell that unlocks the most pairs first.'],
    grades: ['Four cells missing', 'Seven cells missing', 'Ten cells missing'],
  },
  {
    id: 'zimmermann', bench: 'codebook', year: '1917', place: 'Room 40, London', title: 'The Zimmermann telegram', short: 'Rebuild the codebook',
    tool: 'Codebook fragments', toolText: 'Each number stands for a word. In this codebook numbers run in alphabetical order, so a missing word must fall between its neighbours in the dictionary.',
    story: [
      'In January 1917 Germany’s foreign secretary, Arthur Zimmermann, sent a coded telegram to his ambassador in Mexico. If the United States entered the war, Germany would offer Mexico an alliance and help to win back Texas, New Mexico and Arizona.',
      'Britain had cut Germany’s undersea cables in 1914, so the telegram traveled on routes the British could tap. In the Admiralty’s Room 40, Nigel de Grey and the Reverend William Montgomery worked on it.',
      'It was in code, not cipher: a book of thousands of words, each with a number. Codes are not broken so much as rebuilt, group by group, from context, repetition and order. In a one-part code the numbers run in the same order as the words, so a number tells you roughly where its word sits in the dictionary.',
      'Britain published the telegram on 1 March 1917. The United States declared war on Germany on 6 April.',
    ],
    caseIntro: 'The opening of Zimmermann’s telegram, in a one-part code. Room 40 has recovered most groups; the rest are yours.',
    after: 'Room 40’s greatest success was also its most careful: Britain obtained a second copy from Mexico City so Germany would blame a leak there, not suspect its codes were read.',
    tips: ['The book is alphabetical: a missing word must fall between its neighbours’ words.', 'Read the words around the gap; grammar narrows it fast.', 'The same number always means the same word.'],
    grades: ['A few missing groups', 'About a third missing', 'Half the groups missing'],
  },
  {
    id: 'adfgvx', bench: 'adfgvx', year: '1918', place: 'Paris', title: 'ADFGVX', short: 'Put the columns back in order',
    tool: 'Column shuffler', toolText: 'Each letter became a pair of A D F G V X, then the pairs were written in rows and sent column by column in keyword order. Swap the columns until the pairs read.',
    story: [
      'In March 1918, as Germany prepared its spring offensive, its army switched to a new field cipher designed by Colonel Fritz Nebel. Each letter became a pair drawn from A, D, F, G and X, letters chosen because they sound unlike each other in Morse. In June a sixth letter, V, was added so digits could be sent too.',
      'Then the pairs were split up by a column transposition under a keyword. Two ciphers stacked, a substitution and a transposition, each hiding the other.',
      'Georges Painvin, a French artillery captain and cryptanalyst, attacked it for weeks. On 2 June 1918 he broke a message, later called the Radiogram of Victory, which helped the French expect the next German attack near Compiègne. When it came on 9 June, they were ready.',
      'Here, the checkerboard has been captured, so only the transposition is left to undo.',
    ],
    caseIntro: 'The Radiogram of Victory, in English. Painvin broke the original German. The checkerboard is in hand; put the columns in order.',
    after: 'The original read “Munitionierung beschleunigen Punkt Soweit nicht eingesehen auch bei Tag”: speed up the ammunition supply, even by day where not seen.',
    tips: ['Pairs read across rows, two letters per plain letter.', 'When two columns side by side make a good pair of letters, they likely belong together. Build outward.', 'Use the captured checkerboard to read each pair.'],
    grades: ['Four columns', 'Six columns', 'Eight columns'],
  },
  {
    id: 'enigma', bench: 'enigma', year: '1940', place: 'Bletchley Park', title: 'Enigma', short: 'A crib and the bombe',
    tool: 'The rotor bench', toolText: 'Set the rotors so the crib, a word you expect in the message, enciphers to the intercept. Every key press turns the rotors, so the same letter never enciphers the same way twice.',
    story: [
      'Arthur Scherbius patented his Enigma machine in 1918. In the German army’s version, each key press sent current through a plugboard, three rotors and a reflector, then back out to a lamp, and the rotors turned on every press. Counting plugboard settings, an operator could choose from about 158 million million million daily keys.',
      'Polish mathematicians, led by Marian Rejewski, first broke Enigma in 1932. Weeks before the war, in July 1939, they handed their methods and replica machines to Britain and France.',
      'At Bletchley Park, Alan Turing and Gordon Welchman designed the bombe, an electromechanical machine that tested rotor settings against a crib: words the analysts expected, like WETTER (weather) in daily weather reports. The first bombe began work in March 1940.',
      'One quirk made cribs easier to place: Enigma never enciphers a letter as itself.',
    ],
    caseIntro: 'A weather report, sent at 06:00 as every morning. It begins WETTER. The left and middle rotors are known; find the right one.',
    after: 'By the end of the war Bletchley Park was reading thousands of Enigma messages a day. Its work stayed secret until the 1970s.',
    tips: ['The crib must line up letter for letter. Enigma never enciphers a letter as itself, so some positions are impossible.', 'A wrong rotor scrambles every letter, so partial matches mean little.', 'With every rotor unknown, run the bombe on each possible wheel order and test its stops.'],
    grades: ['Only the right rotor unknown', 'Middle and right rotors unknown', 'All three rotors: run the bombe'],
  },
  {
    id: 'venona', bench: 'venona', year: '1946', place: 'Arlington Hall', title: 'Venona', short: 'Drag a crib across a reused pad',
    tool: 'The crib dragger', toolText: 'Two messages used the same pad. Guess a word in one, slide it along, and the other message shows through. Keep what reads as English.',
    story: [
      'A one-time pad, used properly, cannot be broken: each message is combined with a page of truly random numbers that is never used again. In 1942, under wartime pressure, the Soviet office making pads printed some pages twice.',
      'In February 1943 the US Army’s Signal Intelligence Service at Arlington Hall began studying Soviet diplomatic cables. Gene Grabeel, a former home economics teacher, started the project; the analysts found messages that had used the same pad pages.',
      'Two messages on one pad cancel the pad out. Subtract one from the other and what is left mixes the two plaintexts. Meredith Gardner and his colleagues dragged likely words across those pairs, a letter at a time.',
      'The project, later code-named Venona, helped expose spies including Klaus Fuchs and the Rosenbergs’ network. It ran until 1980 and was made public in 1995. (Real Venona messages were also in code; here the pad is all there is.)',
    ],
    caseIntro: 'Two cables on the same pad page. Try a common word, like “ the ”, in either one and slide it along.',
    after: 'The pad never failed; people did. Within a few decades the problem of sharing keys at all would get a mathematical answer.',
    tips: ['Try a common word with its spaces, like “ the ”, and slide it along.', 'Keep only places where the other cable shows real letters or words.', 'Extend fragments: guess how a word ends, and the other cable fills in too.'],
    grades: ['Short cables', 'Longer cables', 'Long cables, fewer clues'],
  },
];

export const byId = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, { ...c, n: i + 1 }]));
CHAPTERS.forEach((c, i) => { c.n = i + 1; });

export const EPILOGUE = {
  title: 'After the pad',
  year: '1976',
  paragraphs: [
    'Every cipher in this book shares one weakness: both sides need the same secret key, and the key has to travel. In 1976 Whitfield Diffie and Martin Hellman published a way for two strangers to agree on a key in the open. In 1977 Ron Rivest, Adi Shamir and Leonard Adleman published RSA, where the key that locks is public and only the key that unlocks is secret.',
    'At GCHQ, James Ellis, Clifford Cocks and Malcolm Williamson had found the same ideas a few years earlier. Their work stayed classified until 1997.',
    'Today’s ciphers are not broken by counting letters. They fail the way Venona’s did: through reused keys, careless operators and predictable messages. The old lessons hold.',
  ],
};
