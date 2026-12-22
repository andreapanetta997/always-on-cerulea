// Pixel art generata da griglie di caratteri: cuori, energie e sprite degli eroi (SVG, nessuna immagine)

import { icona } from './icone.js';
import { disegnino } from './paesaggi.js';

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

// punti vita ed energie della scheda: spenti = persi
export const cuore = (pieno) => ic('cuore', !pieno);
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
export const cespuglio = () => disegnino('cespuglio');
export const roccia = () => disegnino('roccia');
const GALLEGGIANTE = [
  '...K...',
  '..KRK..',
  '.KRWRK.',
  '.KRRRK.',
  'KWWWWWK',
  '.KWWWK.',
  '..KKK..',
];
export const luce = () => disegnino('luce');
export const galleggiante = () => pixelArt(GALLEGGIANTE, { K, R: '#e84048', W: '#f4ead2' }, 5, 'pix galleggiante');
// ---------- Scena del lago (96x56 pixel): canne, pontile e canna da pesca; acqua e cielo sono il paesaggio dietro (paesaggi.js) ----------
const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
// diagonale di pixel da (x0,y0) a (x1,y1)
const linea = (x0, y0, x1, y1, c) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  return Array.from({ length: n + 1 }, (_, i) => R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c)).join('');
};
export const LAGO_GALLEGGIANTE = { x: 62, y: 36 }; // dove cade la lenza, in pixel della scena
export function lago() {
  const { x, y } = LAGO_GALLEGGIANTE;
  const canne = [86, 88, 90, 92, 94].map((c, i) => R(c, 34 + (i % 3) * 3, 1, 22, '#3a6a2a') + R(c, 32 + (i % 3) * 3, 1, 3, '#7a4a22')).join('') + R(84, 52, 12, 4, '#2a5a22');
  const pontile = R(0, 43, 28, 1, '#d8a060') + R(0, 44, 28, 4, '#a0703a') + [5, 11, 17, 23].map((t) => R(t, 44, 1, 4, '#6a4420')).join('')
    + R(0, 48, 28, 1, '#4a2e14') + R(3, 49, 2, 7, '#5a3a1a') + R(21, 49, 2, 7, '#5a3a1a') + R(3, 49, 2, 1, '#2a1a0a');
  const secchio = R(7, 39, 5, 4, '#8a90b8') + R(7, 39, 5, 1, '#c8cce0') + R(8, 38, 3, 1, '#5a5f80');
  const canna = linea(19, 43, 40, 20, '#7a4a22') + R(18, 41, 3, 2, '#4a2e14');
  const lenza = `<g class="lenza">${linea(40, 20, x, y - 3, '#eef2ff')}</g>`;
  return `<svg class="lago-scena" viewBox="0 0 96 56" shape-rendering="crispEdges" aria-hidden="true">${canne + pontile + secchio + canna + lenza}</svg>`;
}
// Stemma dell'app (lo stesso disegno delle icone in /icons)
const STEMMA = ['.KKKKKKKKKKKKKK.', 'KYYYYYYYYYYYYYYK', 'KYBBBBBBBBBBBBYK', 'KYBLLBBBBBBBBBYK', 'KYBLBBBWWWWWBBYK', 'KYBBBBWWBBBBWBYK', 'KYBBBWWBBBBBBBYK', 'KYBBBWWBBGBBBBYK', 'KYBBBWWBGgGBBBYK', 'KYBBBWWBBGBBBBYK', 'KYBBBBWWBBBBWBYK', '.KYBBBBWWWWWBYK.', '.KYBBBBBBBBBBYK.', '..KYYBBBBBBYYK..', '...KKYYYYYYKK...', '.....KKKKKK.....'];
export const stemma = (scala = 6) => pixelArt(STEMMA, { K, Y: '#ffcf4a', B: '#247ac4', L: '#5fb4ff', W: '#f4ead2', G: '#4fd1ff', g: '#d8f6ff' }, scala, 'pix stemma');
// ---------- Icone (disegni in icone.js): stanno nel testo al posto delle emoji ----------
// Icona pixel in linea col testo; nome sconosciuto = stringa vuota
export const ic = (nome, spenta = false) => {
  const g = icona(nome);
  return g ? svgColori(spenta ? g.map((r) => r.map((c) => c && (c === K ? K : '#39427c'))) : g, 2, 'ic') : '';
};
export const segnaposto = () => pixelArt(SEGNAPOSTO, { K, R: '#e84048', W: '#ffd0d0' }, 3, 'pix');
export const energia = (piena) => ic('energia', !piena);

// ---------- Sprite eroe: sprite/<stirpe>/<tipo>.png ----------
// Un disegno per stirpe e tipo (1 = maschio, 2 = femmina), a definizione più alta dei paesaggi: il browser lo riduce in modo morbido.
// shortcut: del Piantide maschio c'è ancora solo la versione 56×66 a pixel grandi, una per corporatura; tolta quella, si toglie anche PER_CORPORATURA
const PER_CORPORATURA = ['Piantide-1'];
/** true se per questa stirpe e questo tipo la corporatura cambia il disegno. */
export const contaCorporatura = (stirpe, tipo) => PER_CORPORATURA.includes(`${stirpe}-${tipo}`);
/** Immagine dell'eroe, 56×66 punti per `scala`. */
export function spriteEroe(h, scala = 2) {
  const a = { tipo: 1, corporatura: 1, ...h.aspetto }, vecchio = contaCorporatura(h.stirpe, a.tipo);
  return `<img class="sprite eroe${vecchio ? '' : ' fine'}" src="/sprite/${h.stirpe.toLowerCase()}/${a.tipo}${vecchio ? `-${a.corporatura}` : ''}.png" alt="" width="${56 * scala}" height="${66 * scala}">`;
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
