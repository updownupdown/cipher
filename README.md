# Cipher

Break the ciphers of history in the order history broke them. Each chapter tells a true story, hands you that era's tool, and gives you the message to read: first the historical case, then endless fresh intercepts.

Live at https://updownupdown.github.io/cipher/

1. **The Spartan scytale** (c. 405 BC): find the rod.
2. **Caesar's shift** (c. 50 BC): turn the cipher wheel, or try all 25.
3. **Al-Kindi counts letters** (c. 850): frequency analysis of a simple substitution.
4. **The Babington plot** (1586): Mary's nomenclator, with code words and nulls.
5. **Kasiski breaks the Vigenère** (1863): find the key length from repeats, then each column's shift.
6. **The Great Cipher** (1893): rebuild Louis XIV's table of numbers that stand for syllables.
7. **Playfair falls** (1914): rebuild a smudged 5 × 5 square.
8. **The Zimmermann telegram** (1917): rebuild a one-part codebook from context and alphabetical order.
9. **ADFGVX** (1918): restore the column transposition under a captured checkerboard.
10. **Enigma** (1940): set the rotors against a crib, then run the bombe.
11. **Venona** (1946): drag cribs across two messages that reused one pad.
12. **Keys in the open** (1976): agree on a secret in public, then factor a small RSA key.

Each chapter opens with a hands-on step: hide a word with that era's tool, then read one.

**Unknown cipher** deals a message with no label: test it, name it, then break it. **The Vane file** is one invented story told over five messages in five ciphers.

Plus a daily intercept (missed days stay playable), three grades of practice per chapter, a debrief after each case, seals and ranks to earn, a workshop for enciphering your own messages and studying any ciphertext, light and dark themes, and a record of your solves. Plaintexts are public-domain passages or invented dispatches, each labelled. Everything is stored on the device; export and import are on the Record page.

Installable and works offline. Plain ES modules, no build step and no dependencies. The app opens from its offline cache, so run `python3 scripts/sw-files.py` after any change: it refreshes the file list and the version that tells phones to update.

## Local preview

```
python3 -m http.server 8080
```

Fonts: Outfit and IBM Plex Mono, under the SIL Open Font License (see `fonts/`).
