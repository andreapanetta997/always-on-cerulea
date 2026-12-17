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
// ---------- Icone piccole (stanno nel testo, alte 1em) al posto delle emoji ----------
const ICONE = {
  gemma: [['..KKK..', '.KWGGK.', 'KWGGGgK', 'KGGGggK', '.KGggK.', '..KgK..', '...K...'], { G: '#4fd1ff', g: '#2a8ac0', W: '#d8f6ff' }],
  chiave: [['.KKK.....', 'KYWYKKKKK', 'KY.YYYYYK', 'KYYYKYKYK', '.KKK.K.K.'], { Y: '#ffcf4a', W: '#fff0b0' }],
  mela: [['...Kg..', '..KgK..', '.KRKRK.', 'KRWRRRK', 'KRRRRRK', 'KRRRRrK', '.KRrrK.', '..KKK..'], { g: '#4fae4a', R: '#e84048', r: '#a8323a', W: '#ffd0d0' }],
  carne: [['..w...w..', '...w.w...', '.KKKKKKK.', 'KMCMgMCMK', 'KBBBBBBBK', '.KBBBbBK.', '..KBbbK..', '...KKK...'], { w: '#c8cce0', M: '#c0703a', C: '#ff8a3a', g: '#4fae4a', B: '#b07a40', b: '#7a4a22' }],
  dado: [['...K...', '..KWK..', '..KWK..', '.KWWWK.', '.KWKWK.', 'KWWWWWK', 'KKKKKKK'], { W: '#f4ead2' }],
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
