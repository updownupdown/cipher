// A small night or dusk scene for each chapter, drawn as flat layers. 400 × 180, decorative.
const wrap = (id, sky, body) => `<svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${i / (sky.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="400" height="180" fill="url(#sky-${id})"/>${body}</svg>`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const stars = (n, seed, maxY = 80) => range(n, (i) => {
  const x = (i * 73.7 + seed * 31) % 400, y = (i * 37.3 + seed * 17) % maxY + 6;
  return `<circle class="${i % 4 ? '' : 'sc-twinkle'}" style="animation-delay:${(i % 5) * 0.7}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 3 ? 0.8 : 1.3}" fill="#fff" opacity="${i % 3 ? 0.5 : 0.85}"/>`;
});
const moon = (x, y, r, c = '#F6E9C8') => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${c}" opacity=".1"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const glints = (x, y, n, c) => range(n, (i) => `<rect class="sc-glint" style="animation-delay:${i * 0.35}s" x="${x - 26 + (i * 13) % 17 - i}" y="${y + i * 7}" width="${40 - i * 3 + (i % 2) * 14}" height="1.8" rx=".9" fill="${c}" opacity="${(0.75 - i * 0.08).toFixed(2)}"/>`);
const win = (x, y, w = 5, h = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F7C968"/>`;
const tree = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-2 0h4v-16h-4z"/><ellipse cx="0" cy="-26" rx="15" ry="16"/><ellipse cx="-9" cy="-18" rx="10" ry="10"/><ellipse cx="10" cy="-19" rx="10" ry="9"/></g>`;

export const SCENE = {
  scytale: { caption: 'The Spartan fleet, off Asia Minor', svg: wrap('scytale', ['#3A2440', '#A8483F', '#F0A35C'],
    `<circle cx="285" cy="112" r="44" fill="#FFD58A" opacity=".18"/><circle cx="285" cy="112" r="25" fill="#FFDF9E"/>
     <path d="M0 122l38-24 30 9 34-20 44 30 30 5v10H0z" fill="#6E3040"/><rect y="124" width="400" height="56" fill="#472339"/>${glints(285, 128, 7, '#FFC983')}
     <g class="sc-bob"><path d="M96 138q6 14 24 15h92q22-2 30-25l-8 3q-5 8-16 8h-104q-8 0-11-9z" fill="#1E1020"/><path d="M168 138V70" stroke="#1E1020" stroke-width="3"/><path d="M132 76h72q-9 24 0 47h-72q-9-24 0-47z" fill="#E9C99A"/><path d="M168 84l13 28h-5l-8-18-8 18h-5z" fill="#8E3329"/><circle cx="224" cy="141" r="2.4" fill="#F3DDB5"/>
     ${range(9, (i) => `<path d="M${124 + i * 10} 146l-9 17" stroke="#1E1020" stroke-width="1.8"/>`)}</g>
     <path d="M0 168q50-7 100 0t100 0 100 0 100 0v12H0z" fill="#2E1628"/>`) },
  caesar: { caption: 'A legion’s camp at dusk', svg: wrap('caesar', ['#241B3A', '#74344A', '#D9785A'],
    `${stars(14, 3, 50)}<path d="M0 118l60-30 48 18 62-40 70 44 60-22 100 36v56H0z" fill="#5A2A42"/>
     <g fill="#3D1C33"><rect y="86" width="190" height="7"/>${range(6, (i) => `<path d="M${i * 32} 92h32v48h-7v-26a9 9 0 0 0-18 0v26h-7z"/>`)}</g>
     <path d="M0 138q120-14 220-4t180-6v52H0z" fill="#2A1326"/>
     ${[[228, 146, 1], [286, 142, .85], [340, 150, 1.1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 10L0-24l26 34z" fill="#C98F68"/><path d="M0-24l26 34H6z" fill="#8F5846"/><path d="M-5 10L0-8l5 18z" fill="#2A1326"/></g>`).join('')}
     <g transform="translate(180 154)"><path class="sc-flame" d="M0 0q-9-9 0-23 9 14 0 23z" fill="#FFB44F"/><path d="M-9 2l18-4M-9-2l18 4" stroke="#150913" stroke-width="3"/><circle r="26" cy="-8" fill="#FFB44F" opacity=".13"/></g>
     <g fill="#150913"><rect x="112" y="78" width="3" height="84"/><path d="M99 90h29v24l-5-4-5 4-5-4-5 4-5-4-4 4z" fill="#A5342F"/><path d="M113 80q-10-13-20-11 5 10 20 13 15-3 20-13-10-2-20 11z"/></g><path d="M0 166q200-12 400 0v14H0z" fill="#150913"/>`) },
  kindi: { caption: 'Baghdad, on the Tigris', svg: wrap('kindi', ['#081B33', '#12506A', '#3E9C9A'],
    `${stars(34, 5, 76)}<path d="M322 24a17 17 0 1 0 17 25 14 14 0 0 1-17-25z" fill="#F6E9C8"/>
     <g fill="#0E3B51"><path d="M20 132V96a18 18 0 0 1 36 0v36zM300 132V92a22 22 0 0 1 44 0v40z"/><rect x="56" y="108" width="250" height="26"/><rect x="372" y="60" width="9" height="74"/><path d="M369 60h15l-7.5-18z"/></g>
     <g fill="#082739"><rect x="84" y="50" width="11" height="86"/><rect x="80" y="70" width="19" height="4"/><path d="M82 50h15l-7.5-20z"/><path d="M130 138v-34q-7-26 40-46 47 20 40 46v34z"/><rect x="168.5" y="44" width="3" height="16"/><rect x="104" y="112" width="146" height="28"/><path d="M226 112a15 17 0 0 1 30 0v26h-30z"/></g>
     ${win(150, 118, 8, 14)}${win(166, 114, 9, 18)}${win(183, 118, 8, 14)}${win(236, 118, 6, 10)}${win(114, 120, 5, 8)}
     <rect y="138" width="400" height="42" fill="#061A2A"/>${glints(172, 142, 5, '#F7C968')}${glints(330, 143, 4, '#CFE9E2')}
     <path d="M262 156q18 9 42 0l-4 8h-33z" fill="#030E18"/><path d="M282 156v-28q15 10 17 25z" fill="#C6DAD2"/>`) },
  babington: { caption: 'The brewer’s cart leaves Chartley', svg: wrap('babington', ['#130F26', '#3B2350', '#7B4568'],
    `${stars(22, 7, 60)}${moon(66, 42, 15)}<path d="M0 134q90-22 200-8t200-10v64H0z" fill="#2A1838"/>
     <g fill="#1B1028"><rect x="190" y="72" width="150" height="62"/><path d="M184 74l24-24 24 24zM298 74l24-24 24 24zM232 74h66l-8-14h-50z"/><rect x="176" y="62" width="18" height="74"/><rect x="336" y="62" width="18" height="74"/><path d="M174 62v-7h5v4h5v-4h5v4h5v-4h2v7zM334 62v-7h5v4h5v-4h5v4h5v-4h2v7z"/><rect x="246" y="44" width="6" height="18"/><rect x="278" y="44" width="6" height="18"/></g>
     ${win(204, 84)}${win(214, 84)}${win(262, 84)}${win(310, 84)}${win(320, 84)}${win(236, 106)}${win(292, 106)}<path d="M257 134v-16a8 8 0 0 1 16 0v16z" fill="#0C0714"/>
     <path d="M0 152q200-18 400 2v26H0z" fill="#0C0714"/>
     <g transform="translate(96 150)" fill="#0C0714"><g stroke="#8E6A8D" stroke-width="1.3"><circle cx="-16" cy="4" r="10" fill="#160D20"/><path d="M-26 4h20M-16-6v20"/><circle cx="20" cy="4" r="10" fill="#160D20"/><path d="M10 4h20M20-6v20"/></g><rect x="-34" y="-12" width="68" height="7" fill="#3E2440"/><g fill="#8A5A3C"><ellipse cx="-19" cy="-20" rx="12" ry="8.5"/><ellipse cx="6" cy="-20" rx="12" ry="8.5"/><ellipse cx="-6" cy="-34" rx="12" ry="8.5"/></g><path d="M34-9h16" stroke="#0C0714" stroke-width="2.5"/><path d="M46 14v-20q4-9 24-7l7-14 8 5-1 6 7 5-3 4-8-2-4 10v13h-4v-11h-20v11z"/></g>`) },
  vigenere: { caption: 'A Prussian garrison town, in the rain', svg: wrap('vigenere', ['#101A33', '#2C4470', '#7F97B8'],
    `<g fill="#263C63"><path d="M0 140V96l20-14 20 14V72l14-34 14 34v20l26-16 26 16v-8l12-40 12 40v14l30-18 30 18V68l16-30 16 30v26l28-18 28 18V80l20-14 24 14V60l12-28 12 28v80z"/></g>
     <g fill="#152544"><path d="M0 180v-58l26-24 26 24 24-20 24 20 28-28 28 28 26-20 26 20 30-26 30 26 24-18 24 18 28-26 28 26 28-18v78z"/></g>
     ${[[18, 118], [32, 118], [70, 126], [122, 116], [134, 116], [176, 128], [232, 118], [244, 118], [290, 126], [336, 118], [350, 118]].map(([x, y]) => win(x, y, 5, 8)).join('')}
     <rect y="158" width="400" height="22" fill="#0A1326"/>
     <g><circle cx="212" cy="98" r="34" fill="#FFD98A" opacity=".12"/><path d="M212 164v-56" stroke="#0A1326" stroke-width="4"/><path d="M204 88h16l-3 19h-10z" fill="#FFD98A"/><path d="M202 88h20l-10-9z" fill="#0A1326"/><path d="M203 164h18" stroke="#0A1326" stroke-width="5"/></g>${glints(212, 164, 2, '#FFD98A')}
     <g class="sc-rain" stroke="#C8D7EC" stroke-width=".9" opacity=".4">${range(46, (i) => { const x = (i * 57) % 430, y = (i * 41) % 200 - 20; return `<path d="M${x} ${y}l-4 13"/>`; })}</g>`) },
  playfair: { caption: 'Blackett Strait, Solomon Islands, 1943', svg: wrap('playfair', ['#0B1E22', '#24504A', '#8CA36B'],
    `${stars(26, 2, 66)}${moon(292, 48, 17, '#F4EFCF')}<path d="M0 126q36-34 78-30 30-20 62 4 36 4 60 26z" fill="#1C3E3B"/><rect y="124" width="400" height="56" fill="#10312F"/>${glints(292, 129, 6, '#EFEBC2')}
     <path d="M-6 180q40-46 128-34 34 8 52 34z" fill="#071614"/>
     ${[[56, 150, 1, -10], [92, 150, .8, 12]].map(([x, y, s, r]) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})" fill="none" stroke="#071614" stroke-linecap="round"><path d="M0 0q8-40 0-78" stroke-width="6"/><path d="M0-78q-24-14-40 10M0-78q-14-26-38-18M0-78q8-26 32-20M0-78q26-10 40 14M0-78q16 6 17 28M0-78q-16 8-15 26" stroke-width="5"/></g>`).join('')}
     <g class="sc-bob" fill="#071614"><path d="M218 146h74l12-9-6 17h-74z"/><path d="M243 146v-9h26l5 9z"/><path d="M256 138v-20" stroke="#071614" stroke-width="2"/></g>`) },
  zimmermann: { caption: 'The Admiralty listens, January 1917', svg: wrap('zimmermann', ['#17131F', '#51364A', '#C48A58'],
    `<g class="sc-beam"><path d="M150 140L96-10h34z" fill="#FFEFC2" opacity=".13"/></g><g class="sc-beam b"><path d="M246 140l74-150h-36z" fill="#FFEFC2" opacity=".13"/></g>
     <g fill="#3A2736"><path d="M0 180v-54h34v-16h40v20h36v-26h44v30h50v-16h36v20h44v-28h40v16h40v-10h36v64z"/></g>
     <g fill="#140E18"><rect x="58" y="56" width="26" height="100"/><path d="M56 56h30l-6-14h-4l-5-18-5 18h-4z"/><circle cx="71" cy="70" r="8.5" fill="#F7D994"/><path d="M71 70v-6M71 70l4 2" stroke="#140E18" stroke-width="1.6"/><rect x="0" y="132" width="180" height="48"/><rect x="176" y="112" width="224" height="68"/><path d="M196 112a22 18 0 0 1 44 0z"/></g>
     ${range(9, (i) => (i % 3 === 1 ? '' : win(256 + i * 15, 124, 6, 9)))}${range(6, (i) => (i % 2 ? win(190 + i * 14, 144, 6, 9) : ''))}
     <g stroke="#140E18" fill="none"><path d="M286 112V26M352 112V26" stroke-width="2.5"/><path d="M276 40h20M342 40h20" stroke-width="2"/><path d="M286 30q33 12 66 0M286 40q33 12 66 0M352 30l48 26M286 30l-46 72" stroke-width="1"/></g>
     <g class="sc-wave" fill="none" stroke="#FFD98A" stroke-width="1.5"><path d="M309 22a14 14 0 0 1 20 0M303 14a23 23 0 0 1 32 0"/></g>`) },
  adfgvx: { caption: 'The Eiffel Tower’s wireless station, 1918', svg: wrap('adfgvx', ['#0D0F22', '#2F2F5B', '#8B7196'],
    `${stars(24, 9, 70)}<g fill="#25264A"><path d="M0 180v-44l30-8h40v-10h50v14h60v-8h60v12h40v-16h50v10h40v-8h30v58z"/></g>
     <g fill="#0B0C1A"><path d="M200 18l4 50 8 38 26 60h-18q-4-24-20-24t-20 24h-18l26-60 8-38z"/><path d="M184 103h32v5h-32zM174 128h52v5h-52z"/><path d="M200 18V6" stroke="#0B0C1A" stroke-width="2"/></g>
     <path d="M194 74l14 24M206 74l-14 24M188 108l22 20M212 108l-22 20" stroke="#3A3B66" stroke-width="1.2"/>
     <g class="sc-wave" fill="none" stroke="#C9C4F4" stroke-width="1.6"><path d="M190 12a10 10 0 0 0 0-12M210 12a10 10 0 0 1 0-12M181 17a20 20 0 0 1 0-22M219 17a20 20 0 0 0 0-22" transform="translate(0 8)"/></g>
     <path d="M0 166q200-10 400 0v14H0z" fill="#0B0C1A"/>${tree(40, 170, 1, '#0B0C1A')}${tree(84, 172, .8, '#0B0C1A')}${tree(330, 172, .9, '#0B0C1A')}${tree(374, 170, 1.1, '#0B0C1A')}
     <g fill="#0B0C1A"><path d="M270 168v-16h22v16z"/></g>${win(278, 156, 6, 6)}`) },
  enigma: { caption: 'The huts at Bletchley Park, on a night shift', svg: wrap('enigma', ['#071512', '#163B34', '#4A7565'],
    `${stars(28, 4, 70)}${moon(338, 38, 13)}<g fill="#12302A"><path d="M112 134V88l18-20 18 20 14-16 16 16h22l16-18 18 18 14-14 16 14v46z"/><path d="M196 90V66a13 13 0 0 1 26 0v24z"/><rect x="134" y="54" width="7" height="20"/><rect x="246" y="58" width="7" height="22"/></g>
     <path d="M0 136q200-16 400 0v44H0z" fill="#0A1F1A"/>
     ${[[18, 126, 128], [246, 124, 136]].map(([x, y, w]) => `<path d="M${x - 6} ${y}l14-17h${w - 16}l14 17z" fill="#050F0D"/><rect x="${x}" y="${y}" width="${w}" height="32" fill="#0D2620"/>${range(4, (i) => `<rect x="${x + 11 + i * 29}" y="${y + 8}" width="17" height="13" fill="#050F0D"/>`)}`).join('')}
     <rect x="48" y="134" width="2" height="13" fill="#F7C968"/><rect x="286" y="132" width="17" height="2" fill="#F7C968"/><path d="M325 156v-20h13v20z" fill="#F7C968"/><path d="M325 156h13l22 24h-52z" fill="#F7C968" opacity=".16"/>
     <path d="M0 158q200-8 400 0v22H0z" fill="#050F0D"/>${tree(178, 164, 1.15, '#050F0D')}${tree(212, 166, .85, '#050F0D')}
     <g fill="#050F0D"><path d="M300 178v-15q0-7 6-7t6 7v15z"/><circle cx="306" cy="151" r="4.2"/></g>`) },
  greatcipher: { caption: 'The palace archives, by lamplight', svg: wrap('greatcipher', ['#14182E', '#3B3560', '#8A6A86'],
    `${stars(20, 8, 50)}${moon(60, 40, 12)}
     <g fill="#221C3C"><rect x="20" y="86" width="360" height="66"/><path d="M20 86h360l-8-10H28z"/><rect x="150" y="66" width="100" height="86"/><path d="M144 66h112l-56-24z"/></g>
     <g fill="#2F2850"><rect x="146" y="64" width="108" height="4"/>${range(4, (i) => `<rect x="${156 + i * 27}" y="70" width="7" height="82"/>`)}</g>
     ${range(6, (i) => `<rect x="${32 + i * 19}" y="98" width="8" height="18" rx="4" fill="${i === 3 ? '#F7C968' : '#352D58'}"/>`)}${range(6, (i) => `<rect x="${264 + i * 19}" y="98" width="8" height="18" rx="4" fill="${i === 1 || i === 4 ? '#F7C968' : '#352D58'}"/>`)}
     ${range(3, (i) => `<rect x="${171 + i * 24}" y="84" width="10" height="24" rx="5" fill="#F7C968"/>`)}<rect x="193" y="124" width="14" height="28" rx="7" fill="#F7C968"/>
     <path d="M0 150h400v30H0z" fill="#151126"/>${range(7, (i) => `<path d="M${24 + i * 26 + (i > 3 ? 172 : 0)} 168l9-26 9 26z" fill="#0D0A1A"/>`)}
     <path d="M186 152h28l24 28h-76z" fill="#3B3258"/>`) },
  publickey: { caption: 'Stanford, California, 1976', svg: wrap('publickey', ['#1E1B3A', '#7C3F63', '#F0A27A'],
    `${stars(12, 6, 40)}<circle cx="96" cy="118" r="40" fill="#FFD9A0" opacity=".2"/><circle cx="96" cy="118" r="22" fill="#FFE1AE"/>
     <path d="M0 128q70-34 150-16t130-14 120 18v64H0z" fill="#6A3A5C"/>
     <g fill="#3A2144"><rect x="286" y="50" width="34" height="96"/><rect x="291" y="36" width="24" height="16"/><path d="M291 37a12 12 0 0 1 24 0z"/><rect x="301.5" y="16" width="3" height="12"/></g>${win(297, 62, 4, 8)}${win(306, 78, 4, 8)}${win(297, 94, 4, 8)}
     <path d="M110 118h196l10 14H100z" fill="#A6483C"/><path d="M174 96h64l12 24h-88z" fill="#A6483C"/><rect x="106" y="131" width="204" height="35" fill="#D9A877"/>${range(8, (i) => `<path d="M${114 + i * 24.5} 166v-18a8.5 8.5 0 0 1 17 0v18z" fill="#3A2144"/>`)}
     <path d="M0 164h400v16H0z" fill="#1E1230"/>
     ${[[36, 168, 1], [72, 170, .75], [350, 168, 1.05], [382, 170, .8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#1E1230" fill="none" stroke-linecap="round"><path d="M0 0v-74" stroke-width="5"/><path d="M0-74q-14-10-24 6M0-74q-6-18-20-14M0-74q6-18 20-14M0-74q14-10 24 6M0-74q-10 2-10 18M0-74q10 2 10 18" stroke-width="4.5"/></g>`).join('')}`) },
  venona: { caption: 'Arlington Hall, Virginia, in winter', svg: wrap('venona', ['#141A2B', '#3A4866', '#A08E9E'],
    `<path d="M0 126q110-26 210-10t190-12v76H0z" fill="#29344D"/>
     <g fill="#DED9DC"><rect x="112" y="90" width="176" height="56"/><path d="M152 80h96v66h-96z"/></g><path d="M144 82l56-26 56 26z" fill="#F4F0EF"/><path d="M106 91h46v-5h-42zM248 91h46l-4-5h-42z" fill="#F4F0EF"/>
     <g fill="#8D8794"><rect x="152" y="84" width="96" height="62"/></g>${range(6, (i) => `<rect x="${155 + i * 16.6}" y="84" width="6.5" height="62" fill="#F4F0EF"/>`)}
     ${[120, 134, 260, 274].map((x) => win(x, 100, 6, 10) + win(x, 122, 6, 10)).join('')}${win(180, 118, 6, 12)}${win(214, 98, 5, 9)}<rect x="196" y="122" width="9" height="24" fill="#2A2230"/>
     <path d="M0 148q200-10 400 0v32H0z" fill="#E8E6EA"/><path d="M194 146h12l22 34h-56z" fill="#C3BECB"/>
     ${[[50, 158], [346, 160], [88, 154]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="#1B1E2E" fill="none" stroke-linecap="round"><path d="M0 0v-60" stroke-width="4"/><path d="M0-26l-17-20M0-34l18-22M0-46l-12-17M0-50l11-18" stroke-width="2.2"/></g>`).join('')}
     <g class="sc-snow" fill="#fff">${range(44, (i) => `<circle cx="${(i * 61) % 400}" cy="${(i * 47) % 200 - 20}" r="${1 + (i % 3) * 0.5}" opacity=".75"/>`)}</g>`) },
};
