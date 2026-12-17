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
export const segnaposto = () => pixelArt(SEGNAPOSTO, { K, R: '#e84048', W: '#ffd0d0' }, 3, 'pix');
export const energia = (piena) => pixelArt(ENERGIA, piena ? { K, G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' } : { K, G: '#3a3f66', g: '#30345a', W: '#4a5080' }, 4, 'pix');

// ---------- Sprite eroe: sprite/<stirpe>/<tipo>-<corporatura>.png ----------
// shortcut: un'immagine per Tipo × Corporatura (6 per stirpe); acconciatura e colore non cambiano lo sprite finché non arrivano gli strati
export function spriteEroe(h, altezza = 120) {
  const a = { tipo: 1, corporatura: 1, ...h.aspetto };
  return `<img class="sprite eroe" src="/sprite/${h.stirpe.toLowerCase()}/${a.tipo}-${a.corporatura}.png" alt="" style="height:${altezza}px">`;
}
