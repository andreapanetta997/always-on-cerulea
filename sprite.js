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
export const segnaposto = () => pixelArt(SEGNAPOSTO, { K, R: '#e84048', W: '#ffd0d0' }, 3, 'pix');
export const energia = (piena) => pixelArt(ENERGIA, piena ? { K, G: '#3ddc84', g: '#1f9a58', W: '#d8ffe8' } : { K, G: '#3a3f66', g: '#30345a', W: '#4a5080' }, 4, 'pix');

// ---------- Sprite eroe: PNG a strati in /sprite/<stirpe>/ ----------
// corpo-<tipo>-<corporatura>.png sotto, capelli-<tipo>-<acconciatura>.png sopra: stesse dimensioni, sfondo trasparente.
// I pixel disegnati con la rampa MAGENTA (luce, base, ombra, ombra scura) prendono il Colore scelto.
export const MAGENTA = ['#ff80ff', '#ff00ff', '#b000b0', '#700070'];
const RAMPA = [1.3, 1, 0.7, 0.5];
export const ASPETTO_BASE = { tipo: 1, acconciatura: 1, corporatura: 1, colore: 1 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tonoRgb = (c, f) => c.map((v) => Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f));
const immagini = new Map();
const carica = (src) => {
  if (!immagini.has(src)) immagini.set(src, new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }));
  return immagini.get(src);
};

// Segnaposto nell'HTML: lo disegna disegnaSprite() appena il canvas è nella pagina
export function spriteEroe(h, scala = 4) {
  const dati = JSON.stringify({ stirpe: h.stirpe, ...ASPETTO_BASE, ...h.aspetto });
  return `<canvas class="sprite" data-eroe='${dati}' data-scala="${scala}" role="img" aria-label="Aspetto dell'eroe"></canvas>`;
}

export async function disegnaSprite(canvas, colori) {
  const { stirpe, tipo, acconciatura, corporatura, colore } = JSON.parse(canvas.dataset.eroe);
  const dir = `/sprite/${stirpe.toLowerCase()}`;
  const strati = await Promise.all([`${dir}/corpo-${tipo}-${corporatura}.png`, `${dir}/capelli-${tipo}-${acconciatura}.png`].map(carica));
  const { width: w, height: h } = strati[0], scala = +canvas.dataset.scala;
  Object.assign(canvas, { width: w, height: h });
  Object.assign(canvas.style, { width: `${w * scala}px`, height: `${h * scala}px` });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  strati.forEach((i) => ctx.drawImage(i, 0, 0));
  const da = MAGENTA.map(rgb), a = RAMPA.map((f) => tonoRgb(rgb(colori[stirpe][colore - 1]), f));
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const k = da.findIndex(([r, g, b]) => d[p] === r && d[p + 1] === g && d[p + 2] === b);
    if (k >= 0) [d[p], d[p + 1], d[p + 2]] = a[k];
  }
  ctx.putImageData(img, 0, 0);
}
