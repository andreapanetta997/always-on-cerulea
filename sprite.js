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
export const energia = (piena) => pixelArt(ENERGIA, piena ? { K, G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' } : { K, G: '#3a3f66', g: '#30345a', W: '#4a5080' }, 4, 'pix');

// ---------- Sprite eroe ----------
// Disegnati a mano, uno per stirpe. Legenda: K contorno · H/I/h/j capelli (base, luce, ombra, ombra scura)
// S/t/s pelle (n naso, M bocca) · W/E occhio · C/D/c/d abiti · R/r mantello o secondo colore della stirpe
// L/l pantaloni · F/f stivali · B cintura · G oro · X/x metallo · w/v legno · A/a/O dettagli della stirpe · Z ombra
const DISEGNI = {
  Elfo: [
    '..........................',
    '............K..K..........',
    '..........KKIKKIK.K.......',
    '.........KIIHIIHHKIK......',
    '........KIHHHHHHHHHHK.....',
    '.......KIHHHHHIHHHHHhK....',
    '.......KHHHHHHHHHHHHhK....',
    '......KHHhHHHHhHHHHhhK....',
    '......KHhtShHhStSShhhK....',
    '...KK.KhtSSSSSSSSSShhKKK..',
    '...KtKKtSKKSSSSKKSShKSK...',
    '....KtKSSWESSSSWESSsKsK...',
    '....KssSSWESSSSWESSsKK....',
    '.....KKSSSSSsSSSSSssK.....',
    '.......KsSSSSSSSSSsK......',
    '.......KssSSMMSSSssK......',
    '........KKsssssssKK.......',
    '..........KKsssKK.........',
    '.........KKDDCCcKK........',
    '......KKKDDDCGCccKKK......',
    '.....KRKDDDCCCCCCcKcK.....',
    '....KRRKDDCCCCCCCcKccK....',
    '....KRKDDCCCCCCCCcKccK....',
    '...KRRKDCCCCCCCCCcKcccK...',
    '...KRRKDCCCKCCCCccKcccK...',
    '...KRRKDCCCKCCCCccKcccK...',
    '...KRrKCCCCKCCCCccKKcK.w..',
    '...KRrKBBBBBGGBBBKKSSKKw..',
    '...KRrKKSSKCCCCCcKKSsGGGG.',
    '...KRrKtSsKCCCcCccKKKKXx..',
    '...KRrrKKKCCCKcCCccK..Xx..',
    '...KRrrrKCCCcKKcCccK..Xx..',
    '...KrrrrKLLLLK.KLllK..Xx..',
    '....KrrrKLLLlK.KLllK..Xx..',
    '....KrrrKLLLlK.KLllK..Xx..',
    '.....KrrKLLLlK.KLllK..Xx..',
    '.....KrrKLLLlK.KLllK..Xx..',
    '......KKKLLLlK.KLllK...K..',
    '........KLLLlK.KLllK......',
    '........KLLLlK.KLllK......',
    '........KFFFfK.KFFfK......',
    '........KFFFfK.KFFfK......',
    '.......KFFFFfK.KFFFfK.....',
    '.......KFFFFfK.KFFFFfK....',
    '.......KKKKKKK.KKKKKKK....',
    '.....ZZZZZZZZZZZZZZZZZZ...',
  ],
  Aviano: [
    '..............K.......K...',
    '.............KIK..K..KXK..',
    '............KIHK.KIK.KXxK.',
    '.........KK.KIHKKIHK.KXxK.',
    '........KIIKKHHKHHK...KxK.',
    '.......KIHHHHHHHHHKK..KwK.',
    '......KIHHHHHHHHHHHhK.KwK.',
    '......KHHHHHHHHHHHHhK.KwK.',
    '.....KIHHHHHHHHHHHHhhKKwK.',
    '.....KHHHWWHHHHHWWHHhKKwK.',
    '.....KHHHWEHHHHHWEHhhKKwK.',
    '.....KHHHHHKAAAKHHHhhKKwK.',
    '.....KhHHHKAAAAAKHhhhKKwK.',
    '......KhHHKAAaaaKhhhK.KwK.',
    '......KhhHHKAaaKhhhhK.KwK.',
    '.......KhhhhKaKhhhhK..KwK.',
    '........KKhhhKhhhKK...KwK.',
    '..........KKhhhKK.....KwK.',
    '........KKHIHHHHhKK...KwK.',
    '......KKIHIHHHHHhhhKK.KwK.',
    '.....KHIHKDDCCCCcKhhhKKwK.',
    '....KHHKKDDCCCCCCcKhhKKwK.',
    '....KHKDDDCCCCCCCcKKhKKwK.',
    '....KKDDCCCCCCCCCcKcKKKwK.',
    '....KDKDCCCCCCCCCcKccKSSSK',
    '....KDKDCCCCCCCCCcKccKSSSK',
    '....KDKCCCCCCCCCccKcKKSSK.',
    '....KSKBBBBBGBBBBBKKK.KwK.',
    '....KSKHHIHHIHHIhhKSK.KwK.',
    '....KKKHhHHhHHhHhhKKK.KwK.',
    '......KHhKHhKHhKhK....KwK.',
    '......KKK.KK.KK.KK....KwK.',
    '.........KaK...KaK....KwK.',
    '.........KaK...KaK....KwK.',
    '.........KAK...KAK....KwK.',
    '.........KAK...KAK....KwK.',
    '.........KAaK..KAaK...KwK.',
    '.........KAaK..KAaK...KwK.',
    '........KAAK....KAAK..KwK.',
    '........KAK.....KAK...KwK.',
    '........KAK.....KAK...KwK.',
    '.......KAaK....KAaK...KwK.',
    '.....KKAAAaKK.KAAAaKK.KwK.',
    '....KAKAKKAKAKAKKAKAK.KwK.',
    '....KKKKK.KKKKKKK.KKK..K..',
    '...ZZZZZZZZZZZZZZZZZZZZZ..',
  ],
  Geone: [
    '............................',
    '......KKKKKKKKK.............',
    '....KKRRRRRRRRRKK...........',
    '...KRRRRRRrRRRRRRK..........',
    '..KRRRAAARRRRRrRRRK.........',
    '.KRRRARRRAKKKKKKKRRK........',
    '.KRRARRARKHHHHHHHKRRK.......',
    'KRRRARAKHHIHHHHHHHKRK.......',
    'KRRRRAKHHHHHHHHHHHhKRK......',
    'KRrRRRKHHhHHHHHHhHhhKK......',
    'KRRRRKHhSSSSSSSSShhhKK......',
    'KRRRRKHhSKKSSSKKSShhK.......',
    'KRRRrKHhSOKSSSOKSShhK.......',
    'KRRRRKHhSSSSSSSSSShhK.......',
    'KRRRRKHhSSSSnSSSSShhK.......',
    'KRRrRKHhhSSSSSSSShhhK..KKK..',
    'KRRRRKHhhSSMMMMSShhhK.KvwwK.',
    'KRRRKKHhhhKSSSSKhhhhK.KvwwK.',
    'KRRKSSKhhhKsssKhhhhKKKKvwwK.',
    'KRKSSSSKhhKKKKKhhhKSSSKvKwK.',
    'KRKSSSSSKhKSSSKhhKSSSSSKvwK.',
    'KRKtSSSSSKSSASSKKSSSSSsKvwK.',
    'KRKtSSSSSSSAASSSSSSSSSsKvwK.',
    'KRKtSSKSSSSSASSSSSSKSSsKKwK.',
    'KRKtSSKSSSSAASSSSSSKSssK.wK.',
    'KRKSSSKSSSSSSSSSSSsKSssK.wK.',
    'KRKSSSKSSSSSSSSSSssKKssKKwK.',
    '.KKSsSKBBBBBGGBBBBBKKSKSSSK.',
    '..KSSSKCCCCCCCCCcccKKSSSSSSK',
    '..KSSsKCCCCCCCCCCccK.KSSSSK.',
    '..KKKKKCCCCCKCCCCccK..KwvK..',
    '......KCCCCcKKCCCccK..KwvK..',
    '......KcccccK.KcccdK...KK...',
    '......KKKKKKK.KKKKKK........',
    '......KSSSSsK.KSSSsK........',
    '......KSSSSsK.KSSSsK........',
    '......KSSSSsK.KSSSsK........',
    '.....KSSSSSsK.KSSSSsK.......',
    '.....KSSSSSSK.KSSSSSK.......',
    '.....KKKKKKKK.KKKKKKK.......',
    '...ZZZZZZZZZZZZZZZZZZZZ.....',
  ],
  Acquariano: [
    '......................K.K.K.',
    '...........K.........KXKXKXK',
    '..........KAK........KXKXKXK',
    '.........KAaAK.......KXKXKXK',
    '........KHAaAHK......KXXXXXK',
    '.......KHHHAHHHK......KKXKK.',
    '......KIHHHHHHHHK......KwK..',
    '.....KIHHHHHHHHHhK.....KwK..',
    '.....KHHSSSSSSShhhK....KwK..',
    '....KHHSSSSSSSSShhK....KwK..',
    '.KK.KHtSKKSSSKKSShhK.KKKwK..',
    '.KAKKHtSWESSSWESShhKKAKKwK..',
    '..KAaKSSWESSSWESSsKaAK.KwK..',
    '..KHKKSSSSSnSSSSsKKaK..KwK..',
    '.KHHhKSSSSSSSSSssKKK...KwK..',
    '.KHhhKKsSSMMMSssKhK....KwK..',
    '.KHhhhKKKsssssKKhhK....KwK..',
    '.KHhhK...KKsKK.KhhK....KwK..',
    '.KHhKKKKKKsssKKKKhK....KwK..',
    'KHhKSSSDDCCCCCCSSSKK...KwK..',
    'KHhKSSDDCCCCCCcSSSSSK..KwK..',
    'KHKSSKSDCCCCCCcSKSSSSK.KwK..',
    'KHKSAKSSCCCCCCSSKSSSSSKKwK..',
    'KhKAaKSSSCCCCcSSSKSsSSSKSK..',
    'KhKAaKSSSSCCcSSSSKKsSSSSSK..',
    '.KKKSKSSSSSCcSSSSsKKssSSSK..',
    '...KSKSSSSSSSSSSssK.KKsSSK..',
    '...KSKBBBBBGGBBBBBK...KwK...',
    '...KKKCCCCCCCCCCccK...KwK...',
    '.....KCCCCCKCCCCccK...KwK...',
    '.....KCCCCKKKCCCccK...KwK...',
    '.....KSSSSK.KSSSsK....KwK...',
    '.....KSSSsK.KSSssK....KwK...',
    '.....KSSSsK.KSSssK....KwK...',
    '.....KSSSsK.KSSssK....KwK...',
    '....KAKSSsK.KSSsKAK...KwK...',
    '...KAaKSSsK.KSSsKaAK..KwK...',
    '....KKSSSsK.KSSssKK...KwK...',
    '.....KSSSsK.KSSssK....KKK...',
    '....KSSSSSK.KSSSSsK.........',
    '...KAASSAAK.KAASSAAK........',
    '...KKKKKKKK.KKKKKKKK........',
    '..ZZZZZZZZZZZZZZZZZZZZ......',
  ],
  Piantide: [
    '.....K.......K....K.......',
    '....KIK..K..KIK..KIK......',
    '...KIHK.KIK.KIHK.KHK..K...',
    '.K.KIHHKKIHKKHHKKHhK.KIK..',
    'KIKKKIHHKHHKHHhKHhKKKIHK..',
    'KIHHKKIHHHHHHHhHhKKIHHhK..',
    '.KIHHHKHHHHHHHHHhKHHHhK...',
    '..KKIHHHHHHHHHHHHHHhhK....',
    '.KIHHHHHHhHHHHhHHHHhhhK...',
    'KIHHhKKHhHHhHHHHhHKKhhhK..',
    'KHhK..KhSSSSSSSShhK.KKhK..',
    '.KK...KSSKKSSSKKSSK...K...',
    '......KSSWESSSWESSK.......',
    '......KtSWESSSWESsK.......',
    '......KtSsSSnSSsSsK.......',
    '......KSSSSSSSSSssK.......',
    '.......KsSSMMMSssK........',
    '........KKsssssKK.........',
    '.........KKsssKK..........',
    '.......KKDCCCCCcKK........',
    '......KDDCCRCCCCccK.......',
    '.....KSKDCCCCCCCcKSK......',
    '....KSsKDCCCCCCCcKSsK.....',
    '....KSsKDCCCCCCCcKsSK.....',
    '....KsSKCCCCCCCccKSsK.....',
    '....KtSKBBGBBBBBBKKSSK....',
    '....KSSKCCCCCCCcccKSSK....',
    '.....KKKCCCCCCcccKKGGGK...',
    '.......KCCCCKCCccK.KXxK...',
    '.......KcCcCKCcCcK.KXxK...',
    '.......KKKKKKKKKKK.KXxK...',
    '........KSsK.KSsK...KK....',
    '........KsSK.KSsK.........',
    '........KSsK.KsSK.........',
    '.......KSSsK.KSSsK........',
    '......KSSSSsKKSSSSsK......',
    '.....KsSKsSsKKsSKsSsK.....',
    '.....KKK.KKKK.KKK.KKK.....',
    '....ZZZZZZZZZZZZZZZZZZ....',
  ],
};

const TELA = { w: Math.max(...Object.values(DISEGNI).flat().map((r) => r.length)), h: Math.max(...Object.values(DISEGNI).map((d) => d.length)) };

// Colori fissi per stirpe: pelle, mantello/secondo colore, dettaglio
const STIRPI = {
  Elfo: { S: '#f2c79a', R: '#2f7a3a', A: '#f0c040' },
  Aviano: { S: '#f6e7b0', R: '#c8322e', A: '#f0a030' },
  Geone: { S: '#6b4a3a', R: '#8f8a7e', A: '#e83a4a' },
  Acquariano: { S: '#9a6ad0', R: '#2e8a6a', A: '#4ad0b0' },
  Piantide: { S: '#a8784a', R: '#3fa04a', A: '#e8b030' },
};

// Colori di capelli e abiti dalla tabella del manuale
export const TINTE = {
  Marroni: '#7a4a2a', Rossi: '#c8322e', Arancioni: '#e8772a', Gialli: '#f0c83a', Lime: '#a8e04a', Verdi: '#3fa04a',
  'Verde ottanio': '#1f7a70', Ciano: '#3ac8e0', Blu: '#2f5fd0', Indaco: '#4a3aa0', Viola: '#8a3ac0', Magenta: '#d03a9a',
  Rosa: '#f08ab0', Bianchi: '#ece8e0', Grigi: '#8a8a96', Neri: '#3a3440',
};

const tono = (hex, f) => '#' + [1, 3, 5].map((i) => {
  const v = parseInt(hex.slice(i, i + 2), 16);
  return Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f).toString(16).padStart(2, '0');
}).join('');
const scala4 = (hex) => [tono(hex, 1.3), hex, tono(hex, 0.7), tono(hex, 0.5)];

export function spriteEroe({ stirpe, capelli, abiti }, scala = 4) {
  const righe = DISEGNI[stirpe] || DISEGNI.Elfo;
  const s = STIRPI[stirpe] || STIRPI.Elfo;
  const [I, H, h, j] = scala4(TINTE[capelli] || TINTE.Marroni);
  const [D, C, c, d] = scala4(TINTE[abiti] || TINTE.Verdi);
  const colori = {
    K, I, H, h, j, D, C, c, d,
    S: s.S, t: tono(s.S, 1.2), s: tono(s.S, 0.78), n: tono(s.S, 0.78), M: tono(s.S, 0.55), W: '#ffffff', E: K,
    R: s.R, r: tono(s.R, 0.7), A: s.A, a: tono(s.A, 0.7), O: '#ffe070',
    L: '#3d3a55', l: '#2a2840', F: '#7a4a24', f: '#55301a', B: '#4a2a14', G: '#f0c040',
    X: '#e8ecf4', x: '#9aa0b8', w: '#8a5a2a', v: '#5e3a1a', Z: 'rgba(0,0,0,0.28)',
  };
  // Tutti sulla stessa tela, centrati e coi piedi a terra
  const vuota = '.'.repeat(TELA.w);
  const gw = Math.max(...righe.map((r) => r.length)), lato = '.'.repeat((TELA.w - gw) >> 1);
  const tela = righe.map((r) => (lato + r).padEnd(TELA.w, '.'));
  return pixelArt([...Array(TELA.h - tela.length).fill(vuota), ...tela], colori, scala, 'sprite');
}
