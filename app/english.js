// What English looks like, in numbers: letter frequencies, index of coincidence, and a rough "reads like English" score.
import { A, mod } from './util.js';

/** Letter frequencies in English prose, in percent. */
export const EN = {
  A: 8.17, B: 1.49, C: 2.78, D: 4.25, E: 12.7, F: 2.23, G: 2.02, H: 6.09, I: 6.97, J: 0.15, K: 0.77, L: 4.03, M: 2.41,
  N: 6.75, O: 7.51, P: 1.93, Q: 0.1, R: 5.99, S: 6.33, T: 9.06, U: 2.76, V: 0.98, W: 2.36, X: 0.15, Y: 1.97, Z: 0.07,
};
export const EN_ORDER = Object.entries(EN).sort((a, b) => b[1] - a[1]).map((x) => x[0]).join('');
export const EN_IOC = 0.0667;
export const RANDOM_IOC = 1 / 26;

export function counts(text) {
  const c = Object.fromEntries([...A].map((l) => [l, 0]));
  for (const ch of text) if (c[ch] != null) c[ch]++;
  return c;
}
export function ioc(text) {
  const c = counts(text);
  const n = Object.values(c).reduce((s, v) => s + v, 0);
  if (n < 2) return 0;
  return Object.values(c).reduce((s, v) => s + v * (v - 1), 0) / (n * (n - 1));
}
/** Chi-squared distance from English (lower is more English). */
export function chi(text) {
  const c = counts(text);
  const n = Object.values(c).reduce((s, v) => s + v, 0) || 1;
  let x = 0;
  for (const l of A) { const e = (EN[l] / 100) * n; x += (c[l] - e) ** 2 / e; }
  return x;
}
/** The shift whose decryption of a column looks most like English. */
export function bestShift(col) {
  let best = 0, bestX = Infinity;
  for (let k = 0; k < 26; k++) {
    const x = chi([...col].map((ch) => A[mod(ch.charCodeAt(0) - 65 - k, 26)]).join(''));
    if (x < bestX) { bestX = x; best = k; }
  }
  return best;
}

// Common bigrams, roughly by frequency; used to judge fragments of text.
const BIGRAMS = 'TH HE IN ER AN RE ON AT EN ND TI ES OR TE OF ED IS IT AL AR ST TO NT NG SE HA AS OU IO LE VE CO ME DE HI RI RO IC NE EA RA CE LI CH LL BE MA SI OM UR CA EL TA LA NS DI FO HO PE EC PR NO CT US AC OT IL TR LY NC ET UT SS SO RS UN LO WA GE IE WH EE WI EM AD OL RT PO WE NA UL NI TS MO OW PA IM MI AI SH IR SU ID OS IV IA AM FI CI VI PL IG TU EV LD RY MP FE BL AB GH TY OP WO SA AY EX KE FR OO AV AG IF AP GR OD BO SP RD DO UC BU EI OV BY RM EP TT OC FA EF CU RN SC GI DA YO CR CL DU GA QU UE FF BA EY LS VA UM PP UA UP LU GO HT RU UG DS LT PI RC RR EG AU CK EW MU BR'.split(' ');
const BG = new Map(BIGRAMS.map((b, i) => [b, Math.log(1 + (BIGRAMS.length - i))]));
const RARE = /Q[^U ]|[^AEIOUY ]{5}|([A-Z])\1\1|J[^AEIOU ]|Z[^AEIOUYZ ]|X[^AEIOUYT ]|V[^AEIOUY ]|[JQXZ]{2}/;

/** A rough score for how English a run of letters (and spaces) looks. Higher is better; ~0 is noise. */
export function englishScore(s) {
  if (!s) return 0;
  let sc = 0;
  const t = s.toUpperCase();
  for (let i = 0; i < t.length - 1; i++) {
    const b = t[i] + t[i + 1];
    if (b.includes(' ')) continue;
    sc += BG.get(b) || -1.2;
  }
  for (const ch of t) if (EN[ch]) sc += Math.log(EN[ch]) * 0.35;
  if (RARE.test(t)) sc -= 6;
  const words = t.split(' ');
  for (const w of words) if (w.length > 1 && COMMON.has(w)) sc += 2 + w.length;
  return sc / Math.max(1, t.length);
}

export const COMMON = new Set(`THE OF AND TO IN IS IT THAT WAS HE FOR ON ARE AS WITH HIS THEY AT BE THIS FROM HAVE OR BY ONE HAD NOT BUT WHAT ALL WERE WHEN WE THERE CAN AN YOUR WHICH THEIR SAID IF DO WILL EACH ABOUT HOW UP OUT THEM THEN SHE MANY SOME SO THESE WOULD OTHER INTO HAS MORE HER TWO LIKE HIM SEE TIME COULD NO MAKE THAN FIRST BEEN ITS WHO NOW PEOPLE MY MADE OVER DID DOWN ONLY WAY FIND USE MAY WATER LONG LITTLE VERY AFTER WORDS CALLED JUST WHERE MOST KNOW GET THROUGH BACK MUCH BEFORE GO GOOD NEW WRITE OUR USED ME MAN TOO ANY DAY SAME RIGHT LOOK THINK ALSO AROUND ANOTHER CAME COME WORK THREE WORD MUST BECAUSE DOES PART EVEN PLACE WELL SUCH HERE TAKE WHY THINGS HELP PUT YEARS DIFFERENT AWAY AGAIN OFF WENT OLD NUMBER GREAT TELL MEN SAY SMALL EVERY FOUND STILL BETWEEN NAME SHOULD HOME BIG GIVE AIR LINE SET OWN UNDER READ LAST NEVER US LEFT END ALONG WHILE MIGHT NEXT SOUND BELOW SAW SOMETHING THOUGHT BOTH FEW THOSE ALWAYS SHOW LARGE OFTEN TOGETHER ASKED HOUSE WORLD GOING WANT SCHOOL IMPORTANT UNTIL FORM FOOD KEEP CHILDREN FEET LAND SIDE WITHOUT BOY ONCE ANIMALS LIFE ENOUGH TOOK SOMETIMES FOUR HEAD ABOVE KIND BEGAN ALMOST LIVE PAGE GOT EARTH NEED FAR HAND HIGH YEAR MOTHER LIGHT PARTS COUNTRY FATHER LET NIGHT FOLLOWING PICTURE BEING STUDY SECOND EYES SOON TIMES STORY BOYS SINCE WHITE DAYS EVER PAPER HARD NEAR SENTENCE BETTER BEST ACROSS DURING TODAY SURE KNEW ITS TRY TOLD YOUNG MILES SUN WAYS THING WHOLE HEAR EXAMPLE HEARD SEVERAL CHANGE ANSWER ROOM SEA AGAINST TOP TURNED LEARN POINT CITY PLAY TOWARD FIVE USING HIMSELF USUALLY ARMY ATTACK DAWN ENEMY SHIP SHIPS KING QUEEN WAR PEACE NORTH SOUTH EAST WEST ORDERS MEN TROOPS SEND HOLD FORCE RIVER BRIDGE MORNING EVENING TONIGHT TOMORROW MESSAGE SECRET LETTER SIR WILL SHALL UPON AM AN OR NOR YET`.split(/\s+/));
