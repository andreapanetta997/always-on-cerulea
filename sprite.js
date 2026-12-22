// Pixel art generata da griglie di caratteri: cuori, energie e sprite degli eroi (SVG, nessuna immagine)

const K = '#1a1426'; // contorno

// Disegna una griglia di colori (null = trasparente), unendo i pixel uguali di una riga
function svgColori(griglia, scala, classe) {
  const h = griglia.length, w = griglia[0].length;
  let r = '';
  griglia.forEach((riga, y) => {
    for (let x = 0; x < w; ) {
      let n = 1;
      while (x + n < w && riga[x + n] === riga[x]) n++;
      if (riga[x]) r += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${riga[x]}"/>`;
      x += n;
    }
  });
  return `<svg class="${classe}" viewBox="0 0 ${w} ${h}" width="${w * scala}" height="${h * scala}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}

// Ogni carattere è un pixel, '.' è trasparente
export const pixelArt = (righe, colori, scala = 4, classe = '') =>
  svgColori(righe.map((r) => [...r].map((c) => colori[c] || null)), scala, classe);

const CUORE = [
  '.KK.KK.',
  'KRRKRRK',
  'KRWRRRK',
  'KRRRRRK',
  '.KRRRK.',
  '..KRK..',
  '...K...',
];
const ENERGIA = [
  '...K...',
  '..KGK..',
  '.KGWGK.',
  'KGGGGGK',
  '.KGgGK.',
  '..KgK..',
  '...K...',
];
export const cuore = (pieno) => pixelArt(CUORE, pieno ? { K, R: '#e84048', W: '#ffd0d0' } : { K, R: '#3a3f66', W: '#4a5080' }, 4, 'pix');
const SEGNAPOSTO = [
  '..KKK..',
  '.KRRRK.',
  'KRRWRRK',
  'KRWRRRK',
  'KRRRRRK',
  '.KRRRK.',
  '..KRK..',
  '..KRK..',
  '...K...',
];
const CESPUGLIO = [
  '...KKK....',
  '..KGGGKKK.',
  '.KGgGGGGGK',
  'KGGGGgGWGK',
  'KGWGGGGGgK',
  'KGGGgGGGGK',
  '.KGGGGgGK.',
  '..KKbbKK..',
  '....bb....',
];
const ROCCIA = [
  '...KKKK...',
  '..KWSSSK..',
  '.KWSSSSSK.',
  '.KSSSsSSK.',
  'KSSSSSSsSK',
  'KSsSSSSSSK',
  'KSSSSsSSSK',
  '.KKKKKKKK.',
];
export const cespuglio = () => pixelArt(CESPUGLIO, { K, G: '#4fae4a', g: '#2f7a35', W: '#9be07a', b: '#7a4a24' }, 5, 'pix');
export const roccia = () => pixelArt(ROCCIA, { K, S: '#9a9aa8', s: '#6e6e80', W: '#d4d4de' }, 5, 'pix');
const LUCE = [
  '...aaa...',
  '..aBBBa..',
  '.aBWWWBa.',
  '.aBWWWBa.',
  '..aBBBa..',
  '...aBa...',
  '....a....',
];
const GALLEGGIANTE = [
  '...K...',
  '..KRK..',
  '.KRWRK.',
  '.KRRRK.',
  'KWWWWWK',
  '.KWWWK.',
  '..KKK..',
];
export const luce = () => pixelArt(LUCE, { a: '#3a8a8a', B: '#7af0e0', W: '#f0fff8' }, 6, 'pix');
export const galleggiante = () => pixelArt(GALLEGGIANTE, { K, R: '#e84048', W: '#f4ead2' }, 5, 'pix galleggiante');
// ---------- Scena del lago (96x56 pixel): cielo, colline, acqua a fasce, ninfee, canne, pontile e canna da pesca ----------
const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
// diagonale di pixel da (x0,y0) a (x1,y1)
const linea = (x0, y0, x1, y1, c) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  return Array.from({ length: n + 1 }, (_, i) => R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c)).join('');
};
export const LAGO_GALLEGGIANTE = { x: 62, y: 36 }; // dove cade la lenza, in pixel della scena
export function lago() {
  const { x, y } = LAGO_GALLEGGIANTE;
  const cielo = R(0, 0, 96, 6, '#7ab8ec') + R(0, 6, 96, 5, '#9ad0f4') + R(0, 11, 96, 5, '#c4e4f8');
  const sole = R(81, 2, 4, 6, '#fff0b0') + R(80, 3, 6, 4, '#fff0b0') + R(82, 3, 2, 2, '#ffffff');
  const nuvole = R(10, 5, 11, 2, '#fff') + R(13, 4, 5, 1, '#fff') + R(48, 8, 13, 2, '#fff') + R(51, 7, 6, 1, '#fff') + R(48, 10, 13, 1, '#d8ecf8');
  const colline = R(0, 13, 34, 4, '#6aa87a') + R(8, 12, 18, 1, '#6aa87a') + R(52, 13, 44, 4, '#6aa87a') + R(62, 12, 22, 1, '#6aa87a');
  const alberi = R(0, 16, 96, 2, '#2f6a3a') + [3, 9, 14, 22, 29, 37, 44, 53, 58, 66, 73, 79, 86, 92].map((t, i) => R(t, 14 + (i % 2), 3, 2, '#2f6a3a') + R(t + 1, 13 + (i % 2), 1, 1, '#2f6a3a')).join('');
  const riva = R(0, 18, 96, 1, '#d8c088');
  const acqua = R(0, 19, 96, 7, '#6ab4ec') + R(0, 26, 96, 10, '#4a98da') + R(0, 36, 96, 20, '#3478bc');
  const riflessi = [[30, 21, '#b8dcff'], [70, 23, '#b8dcff'], [8, 29, '#8cc6f4'], [44, 31, '#8cc6f4'], [80, 33, '#8cc6f4'], [34, 41, '#5a9ad4'], [72, 52, '#5a9ad4'], [50, 50, '#5a9ad4']]
    .map(([a, b, c]) => R(a, b, 4, 1, c) + R(a + 5, b, 2, 1, c)).join('');
  const ninfee = R(72, 45, 6, 2, '#4fae4a') + R(74, 45, 1, 1, '#3478bc') + R(73, 44, 3, 1, '#6ac860') + R(81, 49, 4, 2, '#4fae4a') + R(76, 44, 1, 1, '#f4a0c0');
  const canne = [86, 88, 90, 92, 94].map((c, i) => R(c, 34 + (i % 3) * 3, 1, 22, '#3a6a2a') + R(c, 32 + (i % 3) * 3, 1, 3, '#7a4a22')).join('') + R(84, 52, 12, 4, '#2a5a22');
  const pontile = R(0, 43, 28, 1, '#d8a060') + R(0, 44, 28, 4, '#a0703a') + [5, 11, 17, 23].map((t) => R(t, 44, 1, 4, '#6a4420')).join('')
    + R(0, 48, 28, 1, '#4a2e14') + R(3, 49, 2, 7, '#5a3a1a') + R(21, 49, 2, 7, '#5a3a1a') + R(3, 49, 2, 1, '#2a1a0a');
  const secchio = R(7, 39, 5, 4, '#8a90b8') + R(7, 39, 5, 1, '#c8cce0') + R(8, 38, 3, 1, '#5a5f80');
  const canna = linea(19, 43, 40, 20, '#7a4a22') + R(18, 41, 3, 2, '#4a2e14');
  const lenza = `<g class="lenza">${linea(40, 20, x, y - 3, '#eef2ff')}</g>`;
  return `<svg class="lago-scena" viewBox="0 0 96 56" shape-rendering="crispEdges" aria-hidden="true">${cielo + sole + nuvole + colline + alberi + riva + acqua + riflessi + ninfee + canne + pontile + secchio + canna + lenza}</svg>`;
}
// Stemma dell'app (lo stesso disegno delle icone in /icons)
const STEMMA = ['.KKKKKKKKKKKKKK.', 'KYYYYYYYYYYYYYYK', 'KYBBBBBBBBBBBBYK', 'KYBLLBBBBBBBBBYK', 'KYBLBBBWWWWWBBYK', 'KYBBBBWWBBBBWBYK', 'KYBBBWWBBBBBBBYK', 'KYBBBWWBBGBBBBYK', 'KYBBBWWBGgGBBBYK', 'KYBBBWWBBGBBBBYK', 'KYBBBBWWBBBBWBYK', '.KYBBBBWWWWWBYK.', '.KYBBBBBBBBBBYK.', '..KYYBBBBBBYYK..', '...KKYYYYYYKK...', '.....KKKKKK.....'];
export const stemma = (scala = 6) => pixelArt(STEMMA, { K, Y: '#ffcf4a', B: '#247ac4', L: '#5fb4ff', W: '#f4ead2', G: '#4fd1ff', g: '#d8f6ff' }, scala, 'pix stemma');
// ---------- Icone piccole (stanno nel testo, alte 1em) al posto delle emoji ----------
const ICONE = {
  gemma: [['..KKK..', '.KWGGK.', 'KWGGGgK', 'KGGGggK', '.KGggK.', '..KgK..', '...K...'], { G: '#4fd1ff', g: '#2a8ac0', W: '#d8f6ff' }],
  chiave: [['.KKK.....', 'KYWYKKKKK', 'KY.YYYYYK', 'KYYYKYKYK', '.KKK.K.K.'], { Y: '#ffcf4a', W: '#fff0b0' }],
  mela: [['...Kg..', '..KgK..', '.KRKRK.', 'KRWRRRK', 'KRRRRRK', 'KRRRRrK', '.KRrrK.', '..KKK..'], { g: '#4fae4a', R: '#e84048', r: '#a8323a', W: '#ffd0d0' }],
  carne: [['..w...w..', '...w.w...', '.KKKKKKK.', 'KMCMgMCMK', 'KBBBBBBBK', '.KBBBbBK.', '..KBbbK..', '...KKK...'], { w: '#c8cce0', M: '#c0703a', C: '#ff8a3a', g: '#4fae4a', B: '#b07a40', b: '#7a4a22' }],
  dado: [['.....KK.....', '....KLBK....', '....KLBbK...', '...KLBLBbK..', '...KLBBLbbK.', '..KLBWBBLbK.', '..KLWWBBLbbK', '.KLBBWBBBLbK', '.KLBBWBBBLbK', 'KLBBWWWBBBLK', 'KLLLLLLLLLLK', '.KKKKKKKKKK.'], { L: '#d8f0ff', B: '#5fb4ff', b: '#1a549c', W: '#fffbe8' }],
  fiamma: [['...K...', '..KRK..', '.KRRK..', '.KROYK.', 'KROYYRK', 'KRYYYRK', '.KRYRK.', '..KKK..'], { R: '#e84048', O: '#ff8a3a', Y: '#ffcf4a' }],
  frammento: [['....K....', '...KWK...', '...KYK...', '..KWYOK..', '..KYYOK..', '.KYYYOOK.', '.KYYOOOK.', 'KKKKKKKKK'], { Y: '#ffcf4a', O: '#c8901a', W: '#fff6c8' }],
  cuore: [['.KK.KK.', 'KRRKRRK', 'KRWRRRK', 'KRRRRRK', '.KRRRK.', '..KRK..', '...K...'], { R: '#e84048', W: '#ffd0d0' }],
  energia: [['...K...', '..KGK..', '.KGWGK.', 'KGGGGGK', '.KGgGK.', '..KgK..', '...K...'], { G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' }],
  cuore_max: [['.YY.YY.', 'YRRYRRY', 'YRWRRRY', 'YRRRRRY', '.YRRRY.', '..YRY..', '...Y...'], { Y: '#ffcf4a', R: '#e84048', W: '#ffd0d0' }],
  energia_max: [['...Y...', '..YGY..', '.YGWGY.', 'YGGGGGY', '.YGgGY.', '..YgY..', '...Y...'], { Y: '#ffcf4a', G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' }],
  campana: [['...K...', '..KYK..', '.KYWYK.', '.KYYYK.', '.KYYYK.', 'KYYYYYK', 'KKKKKKK', '...K...'], { Y: '#ffcf4a', W: '#fff0b0' }],
  scintilla: [['...Y...', '..YWY..', 'YYWWWYY', '..YWY..', '...Y...'], { Y: '#ffcf4a', W: '#fffbe0' }],
  legna: [['.KKKKKK.', 'KBBBBBWK', 'KBBBBWwK', 'KBBBBBWK', '.KKKKKK.'], { B: '#8a5a2a', W: '#e0b878', w: '#b08848' }],
  freccia: [['.....KK', '....KWK', '...KBK.', '..KBK..', '.KBK...', 'KRK....', 'RK.....'], { B: '#8a5a2a', W: '#d4d4de', R: '#e84048' }],
  luna: [['..KKK..', '.KYYKK.', 'KYYK...', 'KYYK...', 'KYYK...', '.KYYKK.', '..KKK..'], { Y: '#fff0b0' }],
  amo: [['...K...', '..KRK..', '.KRWRK.', '.KRRRK.', 'KWWWWWK', '.KWWWK.', '..KKK..'], { R: '#e84048', W: '#f4ead2' }],
  boccale: [['.WWWWW...', 'KWWWWWK..', 'KYYYYYKKK', 'KYOYYYK.K', 'KYOYYYK.K', 'KYOYYYKKK', 'KYYYYYK..', '.KKKKK...'], { W: '#fffbe0', Y: '#ffcf4a', O: '#c8901a' }],
  tenda: [['....K....', '...KBK...', '..KBbBK..', '..KBKBK..', '.KBKKKBK.', '.KBKKKBK.', 'KBBKKKBBK', 'KKKKKKKKK'], { B: '#c8a060', b: '#e8c890' }],
  pergamena: [['.KKKKKK.', 'KWPPPPWK', '.KPKKPK.', '.KPPPPK.', '.KPKKPK.', '.KPPPPK.', 'KWPPPPWK', '.KKKKKK.'], { P: '#f4ead2', W: '#c9b994' }],
  mappa: [['KKKKKKKK', 'KGGBBGGK', 'KGRBBGGK', 'KGGGBBGK', 'KYGGBGGK', 'KGGGGBBK', 'KKKKKKKK'], { G: '#9ccc5a', B: '#3a7ec8', R: '#e84048', Y: '#e6c36a' }],
  ingranaggio: [['...KK...', '.KKGGKK.', '.KGGGGK.', 'KGGKKGGK', 'KGGKKGGK', '.KGGGGK.', '.KKGGKK.', '...KK...'], { G: '#c8cce0' }],
  libro: [['KKKKKKK.', 'KRRRRRWK', 'KRYRRRWK', 'KRRRRRWK', 'KRRRRRWK', 'KRRRRRWK', 'KKKKKKKK'], { R: '#247ac4', Y: '#ffcf4a', W: '#f4ead2' }],
  elmo: [['..KKKK..', '.KGGGGK.', 'KGWGGGGK', 'KGGGGGGK', 'KKKKKKKK', 'KGGKKGGK', '.KGGGGK.', '..KKKK..'], { G: '#c8cce0', W: '#ffffff' }],
  bomba: [['.....Y.', '....KO.', '..KKK..', '.KBWBBK', 'KBWBBBK', 'KBBBBBK', 'KBBBBbK', '.KBBbK.', '..KKK..'], { B: '#3a4070', b: '#262a4a', W: '#8a90b8', Y: '#ffcf4a', O: '#ff8a3a' }],
  bottega: [['RWRWRWRWR', 'RWRWRWRWR', '.KKKKKKK.', '.KBBBBBK.', '.KBGBYBK.', '.KBBBBBK.', 'KKKKKKKKK', 'KMMMMMMMK', 'KKKKKKKKK'], { R: '#e84048', W: '#f4ead2', B: '#3a2c5e', G: '#4fd1ff', Y: '#ffcf4a', M: '#a0703a' }],
  pozione: [['..KKK..', '..KWK..', '.KWRRK.', 'KRRWRRK', 'KRRRRRK', 'KRRRRrK', '.KRRrK.', '..KKK..'], { W: '#ffd0d0', R: '#e84048', r: '#a8323a' }],
  pozione_verde: [['..KKK..', '..KWK..', '.KWGGK.', 'KGGWGGK', 'KGGGGGK', 'KGGGGgK', '.KGGgK.', '..KKK..'], { W: '#d8ffe8', G: '#3ddc84', g: '#1f9a58' }],
  pozione_viola: [['..KKK..', '..KWK..', '.KWVVK.', 'KVVWVVK', 'KVVVVVK', 'KVVVVvK', '.KVVvK.', '..KKK..'], { W: '#f0d8ff', V: '#a860e8', v: '#6a34a8' }],
  bottiglia: [['..KKK..', '..KWK..', '.KW..K.', 'KW....K', 'K.....K', 'K....wK', '.K..wK.', '..KKK..'], { W: '#ffffff', w: '#c8cce0' }],
  vespa: [['.WW.WW.', '.WWKWW.', '..KYK..', '.KYKYK.', 'KYKYKYK', '.KYKYK.', '..KKK..'], { W: '#d8f6ff', Y: '#ffcf4a' }],
  fatina: [['W.....W', 'WW.P.WW', '.WWPWW.', '..PPP..', '.WWPWW.', 'WW...WW', 'W.....W'], { W: '#d8f6ff', P: '#f4a0c0' }],
  borsa: [['..KKK..', '.K...K.', 'KKKKKKK', 'KBBYBBK', 'KBBBBBK', 'KBBBBbK', '.KKKKK.'], { B: '#a0703a', b: '#7a4a22', Y: '#ffcf4a' }],
  scrigno: [['.KKKKKK.', 'KBBBBBBK', 'KBBBBBBK', 'KKKYYKKK', 'KBBYYBBK', 'KBBBBBBK', 'KKKKKKKK'], { B: '#a0703a', Y: '#ffcf4a' }],
  pala: [['....KKK', '....KWK', '...KBK.', '..KBK..', '.KGK...', 'KGGGK..', 'KGGK...', '.KK....'], { B: '#8a5a2a', W: '#e0b878', G: '#c8cce0' }],
  amuleto: [['K.....K', '.K...K.', '..KKK..', '.KBGBK.', 'KBGGGBK', '.KBGBK.', '..KKK..'], { B: '#8a5a2a', G: '#3ddc84' }],
  saldi: [['..KKKKK', '.KYYYYK', 'KYYKYYK', 'KYYYYYK', 'KYYYYK.', 'KYYYK..', 'KKKK...'], { Y: '#ffcf4a' }],
  croce: [['K...K', '.K.K.', '..K..', '.K.K.', 'K...K'], { K: '#c0303a' }],
};
// Icona pixel in linea col testo; nome sconosciuto = stringa vuota
export const ic = (nome) => {
  const d = ICONE[nome];
  return d ? pixelArt(d[0], { K, ...d[1] }, 2, 'ic') : '';
};
export const segnaposto = () => pixelArt(SEGNAPOSTO, { K, R: '#e84048', W: '#ffd0d0' }, 3, 'pix');
export const energia = (piena) => pixelArt(ENERGIA, piena ? { K, G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' } : { K, G: '#3a3f66', g: '#30345a', W: '#4a5080' }, 4, 'pix');

// ---------- Sprite eroe: sprite/<stirpe>/<tipo>-<corporatura>.png ----------
// shortcut: un'immagine per Tipo × Corporatura (6 per stirpe); acconciatura e colore non cambiano lo sprite finché non arrivano gli strati
export function spriteEroe(h, altezza = 120) {
  const a = { tipo: 1, corporatura: 1, ...h.aspetto };
  return `<img class="sprite eroe" src="/sprite/${h.stirpe.toLowerCase()}/${a.tipo}-${a.corporatura}.png" alt="" style="height:${altezza}px">`;
}

// il nome scelto dal master decide il disegno; altrimenti uno fisso per quella bestia
const BESTIE = ['lupo', 'cinghiale', 'vedova', 'drago', 'golem']; // PNG in sprite/bestie/
// c'è un disegno adatto a questo nome? (per i boss dei dungeon: senza disegno niente ritratto, meglio di un lupo sbagliato)
export const haRitratto = (nome = '') => BESTIE.some((b) => nome.toLowerCase().replace('ragno', 'vedova').includes(b));
export const ritrattoBestia = (nome = '', id = '') => {
  const n = nome.toLowerCase().replace('ragno', 'vedova');
  const tipo = BESTIE.find((b) => n.includes(b)) ?? BESTIE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % BESTIE.length];
  return `<img class="ritratto" src="/sprite/bestie/${tipo}.png" alt="">`;
};

// ---------- Sprite dei mostri dei dungeon: sprite/mostri/<nome>.png (pixel art 32×32 o 48×48) ----------
// Il nome del mostro o del boss sceglie il disegno con la prima parola chiave che contiene ("Goblin gigante" → goblin).
// Ordine: le parole più specifiche prima ("ragno regina" prima di "ragno").
export const SPRITE_MOSTRI = [
  // boss prima dei mostri: "Drago del Teschio" è un drago
  [['ragno regina', 'regina'], 'ragno_regina'], [['cavaliere'], 'cavaliere'], [['strega'], 'strega'], [['serpente'], 'serpente'], [['gufo'], 'gufo'],
  [['granchio'], 'granchio'], [['scorpione'], 'scorpione'], [['spettro', 'fantasma'], 'spettro'], [['verme'], 'verme'], [['falena'], 'falena'],
  [['rospo'], 'rospo'], [['arpia'], 'arpia'], [['golem'], 'golem'], [['drago'], 'drago'], [['lupo'], 'lupo'],
  [['ratto'], 'ratto'], [['teschio'], 'teschio'], [['pipistrell'], 'pipistrello'], [['medusa'], 'medusa'], [['slime'], 'slime'],
  [['saltator'], 'saltatore'], [['polpo', 'polpi'], 'polpo'], [['masticatric', 'pianta'], 'masticatrice'], [['goblin'], 'goblin'],
  [['scheletr'], 'scheletro'], [['warlock', 'stregone'], 'warlock'], [['ragno', 'ragni'], 'ragno'], [['lucerto'], 'lucertoloide'],
  [['sentinell', 'armatura'], 'sentinella'],
];
const slugMostro = (nome = '') => {
  const n = nome.toLowerCase();
  return SPRITE_MOSTRI.find(([chiavi]) => chiavi.some((c) => n.includes(c)))?.[1] ?? null;
};
export const spriteMostro = (nome, altezza = 40) => {
  const s = slugMostro(nome);
  return s ? `<img class="sprite-mostro" src="/sprite/mostri/${s}.png" alt="" style="height:${altezza}px">` : '';
};
