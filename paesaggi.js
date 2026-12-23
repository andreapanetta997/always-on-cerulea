// Paesaggi in pixel art disegnati in codice: un terreno della mappa (data.js TERRENI) visto da terra, all'ora del giorno vera.
// Servono da sfondo per accesso, home, avventure, bestia, scheda e minigiochi. Un'unità = un pixel del disegno = 2 px dello schermo.
// Ogni sfondo si disegna una volta sola e diventa una classe CSS: paesaggio('F', 'notte') → "paesaggio p-F-notte-72-46".

const W = 360; // largo quanto la colonna dell'app (720 px); sui telefoni se ne vede il centro

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// numero casuale ma sempre uguale per la stessa coppia: il paesaggio non cambia a ogni apertura
const sorte = (x, y = 0) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const retino = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// cielo dall'alto all'orizzonte, poi quanto la luce colora il resto (moltiplica e aggiunge)
const ORE = {
  alba: { cielo: ['#5a6cb8', '#9a86c6', '#eaa2ac', '#ffdcb0'], per: [1, 0.86, 0.86], piu: [8, 0, 8], nuvole: ['#fff0dc', '#f8c4b8', '#c890b0'] },
  giorno: { cielo: ['#3f8fe0', '#6cb4f0', '#a4d8f8', '#dff2fc'], per: [1, 1, 1], piu: [0, 0, 0], nuvole: ['#ffffff', '#dcecf8', '#a8c8e4'] },
  tramonto: { cielo: ['#3c2f6e', '#8a3f7e', '#e0705a', '#ffc060'], per: [1, 0.76, 0.68], piu: [6, 0, 14], nuvole: ['#ffd0a0', '#e88878', '#9a4f80'] },
  notte: { cielo: ['#0c1030', '#141c48', '#223066', '#3a4e90'], per: [0.44, 0.52, 0.76], piu: [4, 8, 24], nuvole: ['#4a5c98', '#34447c', '#263468'] },
};

/** La luce di adesso, a ora italiana. */
export function oraDelGiorno(d = new Date()) {
  const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(d) % 24;
  return h < 6 || h >= 20 ? 'notte' : h < 9 ? 'alba' : h < 17 ? 'giorno' : 'tramonto';
}

const FOGLIE = ['#1f4a2c', '#2f6e38', '#4a9444', '#7cc05a', '#b4e07c'];
const PINO = ['#16382e', '#22543c', '#33744a', '#54985a'];
const PIETRA = ['#4a4658', '#6c687c', '#9490a2', '#bcbac8', '#e2e2ec'];
const ROCCIA = ['#5a3a30', '#80543e', '#a87450', '#cc9a6a', '#ecc494'];
const SUOLI = {
  prato: ['#3f7a34', '#5c9c40', '#7cb84c', '#a4d45e'], bosco: ['#2c5a30', '#3f7638', '#588f42', '#7cac50'],
  terra: ['#80543e', '#a87450', '#c08c5c', '#dcb07c'], neve: ['#9cb8d8', '#c0d6ec', '#dceaf6', '#ffffff'],
  sabbia: ['#c08c44', '#dcac58', '#eec874', '#fbe29c'], fango: ['#2c3c2c', '#40523a', '#566a44', '#74884e'],
};

// tela su cui si disegna un pixel alla volta, con i pennelli comuni a paesaggi e disegnini
function tela(W, H) {
  const px = new Uint8ClampedArray(W * H * 4);
  const memo = new Map();
  const col = (h) => memo.get(h) || (memo.set(h, rgb(h)), memo.get(h));
  const p = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4, k = col(c);
    px[i] = k[0]; px[i + 1] = k[1]; px[i + 2] = k[2]; px[i + 3] = 255;
  };
  const rett = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, c); };
  // tono di una scala di colori: v da 0 a 1, solo il passaggio tra due toni è retinato
  const tono = (scala, v, x, y) => scala[Math.max(0, Math.min(scala.length - 1, Math.floor(v * (scala.length - 1) + 0.5 + (retino(x, y) - 0.5) * 0.5)))];

  // massa tondeggiante illuminata da in alto a sinistra: chiome, cespugli, massi, nuvole
  function massa(cx, cy, rx, ry, scala, { contorno, grana = 0.25, seme = 1 } = {}) {
    for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
      const bordo = 1 + (sorte(Math.round((x + cx) / 2) + seme, Math.round((y + cy) / 2)) - 0.5) * grana;
      const d = Math.hypot(x / rx, y / ry) / bordo;
      if (d > 1) { if (contorno && Math.hypot(x / (rx + 1), y / (ry + 1)) / bordo <= 1) p(cx + x, cy + y, contorno); continue; }
      const v = 0.55 - (x / rx) * 0.3 - (y / ry) * 0.45 + (sorte(x + cx, y + cy + seme) - 0.5) * grana;
      p(cx + x, cy + y, tono(scala, v, x + cx, y + cy));
    }
  }
  function albero(x, y, s, scala = FOGLIE) {
    const h = Math.round(s * 0.9);
    ombra(x, y, s * 0.9);
    for (let j = 0; j < h; j++) { const w = Math.max(2, Math.round(s * 0.2)) + (j < 2 ? 1 : 0); for (let i = -w; i <= w; i++) p(x + i, y - j, i === -w || i === w ? '#2a1a1c' : i < 0 ? '#8a5a38' : '#5c3826'); }
    const c = '#142a24';
    const palle = [[-0.55, 1.1, 0.55], [0.55, 1.1, 0.55], [0, 1.0, 0.6], [0, 1.65, 0.62], [-0.35, 1.45, 0.5], [0.4, 1.45, 0.45]];
    for (const [dx, dy, r] of palle) massa(Math.round(x + dx * s), Math.round(y - dy * s), Math.round(r * s) + 1, Math.round(r * s * 0.85) + 1, [c], { seme: x });
    for (const [dx, dy, r] of palle) massa(Math.round(x + dx * s), Math.round(y - dy * s), Math.round(r * s), Math.round(r * s * 0.85), scala, { seme: x });
  }
  function ombra(x, y, r) {
    for (let i = -Math.round(r); i <= r; i++) for (let j = 0; j < 2; j++) if (retino(x + i, y + j) < 0.75) scurisci(Math.round(x + i + 1), y + j, 0.7);
  }
  function scurisci(x, y, k) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; px[i] *= k; px[i + 1] *= k; px[i + 2] *= k; }
  function masso(x, y, s, scala = PIETRA) {
    ombra(x, y, s * 1.2);
    massa(x, y - Math.round(s * 0.5), Math.round(s), Math.round(s * 0.7), scala, { contorno: '#241c2c', grana: 0.3, seme: x });
    for (let i = 0; i < s * 0.7; i++) p(x + Math.round(i * 0.4), y - Math.round(s * 0.7) + i, scala[0]);
  }
  return { px, p, rett, tono, massa, albero, ombra, masso };
}

function disegna(terreno, ora, H, oriz) {
  const { px, p, rett, tono, massa, albero, ombra, masso } = tela(W, H);
  const luci = []; // finestre e fuochi: si accendono dopo aver steso la luce dell'ora
  const O = ORE[ora];
  function pino(x, y, s, neve = false) {
    ombra(x, y, s * 0.5);
    rett(x - 1, y - 3, 3, 4, '#5c3826'); rett(x + 1, y - 3, 1, 4, '#3a2220');
    const h = Math.round(s * 2);
    for (let j = 0; j < h; j++) {
      const piano = h / 4, giro = (j % piano) / piano, w = Math.max(0, Math.round((j / h) * s * 0.62 + giro * s * 0.2));
      const yy = y - 3 - h + j;
      for (let i = -w; i <= w; i++) {
        const orlo = Math.abs(i) === w || (giro > 0.86 && sorte(x + i, yy) > 0.35);
        const v = 0.5 - (i / (w + 1)) * 0.4 - giro * 0.35 + (sorte(x + i, yy) - 0.5) * 0.4;
        p(x + i, yy, orlo ? '#102824' : neve && giro < 0.42 && i < w * 0.6 ? tono(['#b8d0e8', '#ffffff'], v + 0.3, x + i, yy) : tono(PINO, v, x + i, yy));
      }
    }
  }
  // montagne: ogni punto appartiene alla cima più alta in quella colonna; il versante a sinistra prende luce
  function monti(cime, base, scala, neve = 0) {
    for (let x = 0; x < W; x++) {
      let alta = 0, cima = null;
      for (const c of cime) { const h = c[1] * (1 - Math.abs(x - c[0]) / c[2]); if (h > alta) { alta = h; cima = c; } }
      if (!cima) continue;
      const top = Math.round(base - alta - (sorte(x >> 1, cima[0]) - 0.5) * 3);
      for (let y = top; y <= base; y++) {
        const giu = (y - (base - cima[1])) / cima[1];
        const cresta = cima[0] + Math.sin(y * 0.55 + cima[0]) * 2 + (y - base + cima[1]) * 0.18;
        const luce = x < cresta, venatura = Math.sin((x - cima[0]) * 0.5 + (luce ? 1 : -1) * y * 0.42 + cima[0]) > 0.72;
        if (neve && giu < neve + Math.sin(x * 0.9) * 0.05 + (sorte(x, cima[0]) - 0.5) * 0.08) p(x, y, luce ? (venatura ? '#dce8f6' : '#ffffff') : venatura ? '#8ea8cc' : '#b0c6e2');
        else p(x, y, tono(scala, (luce ? 0.72 : 0.26) + (venatura ? -0.2 : 0) - giu * 0.12, x, y));
      }
    }
  }
  function colline(alt, base, scala, seme, passo = 0.02) {
    for (let x = 0; x < W; x++) {
      const f = Math.sin(x * passo + seme) * 0.5 + Math.sin(x * passo * 2.3 + seme * 2) * 0.3;
      const top = Math.round(base - alt * (0.6 + f * 0.5)), pend = Math.cos(x * passo + seme);
      for (let y = top; y <= base; y++) p(x, y, y === top ? scala.at(-1) : tono(scala, 0.6 + pend * 0.2 - (y - top) / (alt * 1.6), x, y));
    }
  }
  function boschetto(base, n, r, scala, seme) {
    for (let i = 0; i < n; i++) massa(Math.round(sorte(i, seme) * W), base - Math.round(sorte(i, seme + 1) * r * 0.5), r + Math.round(sorte(i, seme + 2) * 2), r, scala, { seme: i });
  }
  // terreno in prospettiva: ciuffi e sassolini più grandi verso chi guarda
  function suolo(scala, tipo) {
    for (let y = oriz; y < H; y++) {
      const v = (y - oriz) / (H - oriz);
      for (let x = 0; x < W; x++) {
        const onda = Math.sin(x * 0.045 + y * 0.5) * 0.1 + Math.sin(x * 0.11 - y * 0.23) * 0.08;
        p(x, y, tono(scala.slice(0, 3), 0.78 - v * 0.4 + onda, x, y));
      }
    }
    const quanti = Math.round((H - oriz) * 9);
    for (let i = 0; i < quanti; i++) {
      const v = Math.sqrt(sorte(i, 5)), y = oriz + 2 + Math.floor(v * (H - oriz)), x = Math.floor(sorte(i, 9) * W), g = v > 0.55 ? 2 : 1;
      if (tipo === 'erba') {
        p(x, y, scala[0]); p(x + 1, y - g, scala[3]); p(x + 1, y, scala[0]); p(x + 2, y, scala[0]); p(x + 3, y - 1, scala[3]);
        if (g > 1) { p(x, y - 1, scala[3]); p(x + 1, y - 1, scala[2]); }
        if (i % 17 === 0) { const f = ['#ffffff', '#ffd84a', '#f08ab0'][i % 3]; p(x + 5, y - 1, f); p(x + 4, y, f); p(x + 6, y, f); p(x + 5, y + 1, f); p(x + 5, y, '#f0a030'); }
      } else if (tipo === 'sassi') {
        if (i % 3) { p(x, y, scala[0]); p(x + 1, y, scala[0]); } else { rett(x, y - 1, 2 + g, 1, scala[3]); rett(x, y, 3 + g, 1, scala[0]); }
      } else if (tipo === 'neve') {
        if (i % 3) p(x, y, '#ffffff'); else rett(x, y, 3 + g * 2, 1, scala[0]);
      } else if (tipo === 'sabbia') { rett(x, y, 3 + g * 3, 1, i % 2 ? scala[0] : scala[3]); }
    }
  }
  function sentiero(c, scala) {
    for (let y = oriz; y < H; y++) {
      const v = (y - oriz) / (H - oriz), x0 = c + Math.sin(v * 3.4) * 26 * (1 - v * 0.3), w = 2 + v * 20;
      for (let x = Math.round(x0 - w); x <= x0 + w; x++) {
        const orlo = Math.abs(x - x0) > w - 1.5;
        if (orlo && sorte(x, y) > 0.6) continue;
        p(x, y, orlo ? scala[0] : tono(scala.slice(1), 0.6 + (sorte(x >> 1, y) - 0.5) * 0.5, x, y));
      }
    }
  }
  function acqua(da, a) {
    for (let y = da; y < a; y++) for (let x = 0; x < W; x++) {
      const v = (y - da) / (a - da), onda = Math.sin(x * 0.22 + y * 1.7) + Math.sin(x * 0.07 - y * 0.9);
      p(x, y, onda > 1.45 ? '#c4ecff' : tono(['#1f5a9a', '#2f7cc0', '#4c9edc', '#7cc4f0'], 0.85 - v * 0.7 + onda * 0.07, x, y));
    }
  }
  function casa(x, y, w, h, tetto) {
    ombra(x + w / 2, y, w * 0.7);
    rett(x - 1, y - h, w + 2, h + 1, '#241c2c');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y - h + j, i % 7 === 0 || j === h - 1 ? '#6b4430' : tono(['#c8a878', '#e4cc9c', '#f6e6c0'], 0.8 - i / w * 0.6, x + i, y + j));
    const th = Math.round(w * 0.55);
    for (let j = 0; j <= th; j++) { const r = Math.round((j / th) * (w / 2 + 3)); for (let i = -r - 1; i <= r + 1; i++) p(x + w / 2 + i, y - h - th + j + 1, Math.abs(i) > r || j === th ? '#241c2c' : (j % 3 === 2) || (i + j) % 6 === 0 ? tetto[0] : i < 0 ? tetto[2] : tetto[1]); }
    const m = Math.round(x + w / 2);
    rett(m - 2, y - 7, 5, 8, '#241c2c'); rett(m - 1, y - 6, 3, 7, '#80543e'); p(m + 1, y - 3, '#ffcf4a');
    finestra(x + 3, y - h + 3); if (w > 16) finestra(x + w - 6, y - h + 3);
    rett(x + w - 5, y - h - th + 2, 4, 7, '#241c2c'); rett(x + w - 4, y - h - th + 3, 2, 6, '#8a7a80');
  }
  function finestra(x, y, w = 3, h = 4) { rett(x - 1, y - 1, w + 2, h + 2, '#241c2c'); rett(x, y, w, h, '#7cc4f0'); p(x, y, '#e8f8ff'); luci.push([x, y, w, h, '#ffd86a']); }
  function torre(x, y, w, h, guglia) {
    rett(x - 1, y - h, w + 2, h + 1, '#241c2c');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const giunto = j % 4 === 3 || (i + ((j >> 2) % 2) * 3) % 6 === 0;
      p(x + i, y - h + j, tono(PIETRA, 0.86 - (i / w) * 0.55 - (giunto ? 0.16 : 0), x + i, y + j));
    }
    if (guglia) {
      const g = Math.round(w * 1.1);
      for (let j = 0; j <= g; j++) { const r = Math.round((j / g) * (w / 2 + 2)); for (let i = -r; i <= r; i++) p(x + w / 2 + i - 0.5, y - h - g + j, Math.abs(i) === r || j === g ? '#241c2c' : j % 3 === 2 ? guglia[0] : i < 0 ? guglia[2] : guglia[1]); }
      rett(x + (w >> 1) - 1, y - h - g - 6, 1, 6, '#241c2c'); rett(x + (w >> 1), y - h - g - 6, 5, 2, '#ffcf4a'); rett(x + (w >> 1), y - h - g - 4, 3, 1, '#d8921e');
    } else for (let i = -2; i < w + 2; i += 4) { rett(x + i - 1, y - h - 4, 4, 5, '#241c2c'); rett(x + i, y - h - 3, 2, 4, '#bcbac8'); }
    if (w > 7) finestra(x + (w >> 1) - 1, y - h + 6, 2, 4);
  }
  const BLU = ['#1a4478', '#2a68a8', '#4c94d8'], ROSSO = ['#6e2430', '#a83c3c', '#d8604c'], VERDE = ['#24504a', '#38786a', '#5ca48c'];
  function castello(x, y) {
    torre(x - 34, y, 11, 26, BLU); torre(x + 24, y, 11, 26, BLU);
    torre(x - 24, y, 48, 15, null);
    torre(x - 15, y - 2, 9, 34, BLU); torre(x + 7, y - 2, 9, 34, BLU); torre(x - 7, y, 15, 27, null);
    rett(x - 4, y - 10, 9, 11, '#241c2c'); rett(x - 3, y - 11, 7, 1, '#241c2c'); rett(x - 3, y - 9, 7, 10, '#6b4430'); for (let i = -2; i < 4; i += 2) rett(x + i, y - 9, 1, 10, '#4a2c22');
  }
  function cactus(x, y, h) {
    ombra(x, y, 5);
    const t = (a, b, w, k) => { rett(a - 1, b - 1, w + 2, k + 2, '#1c3428'); rett(a, b, w, k, '#4a9450'); rett(a, b, 1, k, '#84c870'); rett(a + w - 1, b, 1, k, '#2f6e40'); };
    t(x - 5, y - h + 4, 2, 6); t(x - 4, y - h + 9, 4, 2); t(x + 5, y - h + 2, 2, 6); t(x + 2, y - h + 7, 4, 2); t(x - 1, y - h, 4, h);
  }
  function secco(x, y, h) {
    for (let j = 0; j < h; j++) { const w = j < 3 ? 3 : j < h * 0.6 ? 2 : 1; for (let i = -w; i <= w; i++) p(x + i + Math.sin(j * 0.3) * 1.5, y - j, i === -w ? '#7a6a62' : i === w ? '#1c1820' : '#443a40'); }
    for (const [da, dir, l] of [[0.5, -1, 9], [0.65, 1, 10], [0.82, -1, 7], [0.9, 1, 6]]) for (let i = 0; i < l; i++) { const yy = y - h * da - i * 0.7; p(x + dir * (i + 1), yy, '#443a40'); p(x + dir * (i + 1), yy + 1, '#1c1820'); if (i === l - 3) p(x + dir * (i + 1), yy - 2, '#443a40'); }
  }
  function canne(x, y) { for (let i = 0; i < 6; i++) { const h = 8 + Math.round(sorte(x, i) * 8), a = x + i * 2; rett(a, y - h, 1, h, i % 2 ? '#74884e' : '#40523a'); rett(a, y - h - 3, 1, 4, '#80543e'); } }

  // ---------- cielo ----------
  const fondo = Math.max(oriz, 8);
  for (let y = 0; y < fondo + 2; y++) for (let x = 0; x < W; x++) p(x, y, tono(O.cielo, (y / fondo) ** 0.9, x, y));
  const cielo = px.slice(); // il cielo ha già i suoi colori: la luce dell'ora non lo tocca
  if (ora === 'notte') {
    for (let i = 0; i < 110; i++) { const x = Math.floor(sorte(i, 1) * W), y = Math.floor(sorte(i, 2) * fondo * 0.8); p(x, y, i % 4 ? '#8aa0e0' : '#ffffff'); if (i % 19 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p(x + a, y + b, '#6a80c8'); }
    const lx = 236, ly = Math.max(9, Math.round(fondo * 0.27));
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d <= 7.4) p(lx + x, ly + y, Math.hypot(x - 2.5, y + 2) < 1.8 || Math.hypot(x + 3, y - 2.5) < 1.5 ? '#d0c898' : x + y > 5 ? '#e0d8a8' : '#fff8d8'); }
  } else {
    const [lx, ly] = ora === 'giorno' ? [242, Math.round(fondo * 0.3)] : [236, Math.round(fondo * 0.68)];
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const d = Math.hypot(x, y); if (d <= 7.4) p(lx + x, ly + y, d < 5 ? '#fffbe0' : '#ffe68a'); else if (d < 12 && retino(x + 16, y + 16) < (12 - d) / 7) p(lx + x, ly + y, '#ffeaa8'); }
  }
  const nubi = [[30, 0.3, 11], [112, 0.42, 9], [176, 0.16, 8], [292, 0.44, 12], [338, 0.18, 9]];
  for (const [x, k, r] of nubi) {
    const y = Math.round(fondo * k), n = [...O.nuvole].reverse();
    for (const [dx, dy, q] of [[-r * 1.2, 2, 0.5], [r * 1.3, 2, 0.55], [-r * 0.4, 0, 0.75], [r * 0.5, -1, 0.7]]) massa(Math.round(x + dx), y + dy, Math.round(r * q) + 2, Math.max(2, Math.round(r * q * 0.55)), n, { grana: 0.12, seme: x });
  }
  // ciò che sta in cielo non prende la luce dell'ora: lo si salva e lo si rimette dove niente lo copre
  const sopra = px.slice();
  px.set(cielo); // riparto dal cielo pulito e segno cosa viene coperto
  const coperto = new Uint8Array(W * H);
  const prima = px.slice();
  px.fill(0);

  // ---------- terre lontane ----------
  const lontane = ['#5a74a0', '#7490b8', '#94b0d0', '#b8cee4'];
  const alto = oriz;
  if (terreno !== 'D') monti([[20, alto * 0.5, 70], [92, alto * 0.62, 60], [150, alto * 0.38, 60], [216, alto * 0.46, 62], [282, alto * 0.66, 70], [346, alto * 0.5, 60]], oriz, lontane, terreno === 'N' ? 0.6 : 0.3);

  // ---------- il terreno ----------
  const T = {
    G() {
      colline(oriz * 0.24, oriz, ['#4a8a58', '#62a45e', '#80bc68', '#a4d47c'], 1.2); boschetto(oriz, 26, 3, FOGLIE.slice(0, 4), 3);
      suolo(SUOLI.prato, 'erba'); sentiero(180, SUOLI.terra);
      albero(100, oriz + 9, 13); albero(262, oriz + 7, 11); albero(46, oriz + 14, 15); albero(320, oriz + 12, 15); albero(8, oriz + 6, 11);
    },
    F() {
      boschetto(oriz, 44, 8, ['#1c4434', '#28583c', '#386e44'], 4);
      for (let x = 4; x < W; x += 15) pino(x + Math.round(sorte(x, 3) * 6), oriz + 2, 11 + Math.round(sorte(x, 4) * 5));
      suolo(SUOLI.bosco, 'erba'); sentiero(180, SUOLI.terra);
      albero(104, oriz + 9, 16); albero(256, oriz + 8, 15); pino(128, oriz + 5, 15); pino(232, oriz + 4, 14); albero(58, oriz + 13, 18); albero(306, oriz + 13, 18); pino(24, oriz + 9, 19); pino(340, oriz + 10, 19);
    },
    M() {
      monti([[60, oriz * 0.8, 66], [122, oriz * 0.62, 52], [180, oriz * 0.42, 50], [250, oriz * 0.84, 68], [318, oriz * 0.66, 58], [2, oriz * 0.6, 50]], oriz, ['#4a3440', '#744c4a', '#a46e5a', '#d09a78'], 0.26);
      suolo(['#5c3c3a', '#80543e', '#a47050', '#d0a078'], 'sassi');
      masso(104, oriz + 10, 9, ROCCIA); masso(120, oriz + 12, 5, ROCCIA); masso(262, oriz + 9, 11, ROCCIA); pino(84, oriz + 6, 12); pino(284, oriz + 7, 13); pino(50, oriz + 10, 15); masso(320, oriz + 13, 9, ROCCIA); pino(20, oriz + 7, 13);
    },
    R() {
      const mesa = (x, w, h) => { for (let j = 0; j <= h; j++) { const r = w / 2 + (j / h) * 6 + Math.sin(j * 0.9) * 1.2; for (let i = Math.round(-r); i <= r; i++) p(x + i, oriz - h + j, j < 2 ? '#8cb45a' : tono(ROCCIA, 0.8 - (i + r) / (2 * r) * 0.5 - (j % 6 === 0 ? 0.22 : 0) + (sorte((x + i) >> 1, 7) - 0.5) * 0.3, x + i, j)); } };
      mesa(108, 38, oriz * 0.44); mesa(256, 50, oriz * 0.52); mesa(30, 46, oriz * 0.36); mesa(336, 40, oriz * 0.4); mesa(180, 30, oriz * 0.2);
      suolo(SUOLI.terra, 'sassi');
      masso(110, oriz + 10, 10, ROCCIA); masso(248, oriz + 8, 8, ROCCIA); masso(264, oriz + 11, 11, ROCCIA); albero(86, oriz + 8, 8, ['#4a5a2c', '#6e7c38', '#98a048', '#c4c468']); masso(40, oriz + 12, 9, ROCCIA); masso(322, oriz + 13, 10, ROCCIA);
    },
    N() {
      monti([[104, oriz * 0.7, 62], [180, oriz * 0.42, 50], [258, oriz * 0.78, 66], [30, oriz * 0.7, 60], [334, oriz * 0.66, 60]], oriz, ['#5a6c94', '#7c90b4', '#a0b4d0', '#c8d8ea'], 0.62);
      suolo(SUOLI.neve, 'neve');
      pino(100, oriz + 9, 16, true); pino(120, oriz + 5, 12, true); pino(262, oriz + 8, 16, true); pino(240, oriz + 4, 11, true); masso(82, oriz + 11, 7, ['#6c7c9c', '#94a8c8', '#c4d4e8', '#ffffff']); pino(56, oriz + 11, 18, true); pino(306, oriz + 11, 18, true); pino(20, oriz + 6, 14, true); pino(342, oriz + 7, 15, true);
    },
    D() {
      const dune = (alt, base, seme, passo, k) => { for (let x = 0; x < W; x++) { const f = Math.abs(((x * passo + seme) % 2) - 1), top = Math.round(base - alt * (0.3 + 0.7 * (1 - f) ** 1.3)); const luce = ((x * passo + seme) % 2) < 1; for (let y = top; y <= base; y++) p(x, y, tono(SUOLI.sabbia, (luce ? 0.86 : 0.34) * k - (y - top) / (alt * 5), x, y)); } };
      dune(oriz * 0.36, oriz, 0.3, 0.013, 0.86); dune(oriz * 0.24, oriz + 1, 1.1, 0.019, 1);
      suolo(SUOLI.sabbia, 'sabbia');
      cactus(106, oriz + 9, 20); cactus(262, oriz + 7, 16); masso(246, oriz + 11, 6, ROCCIA); cactus(50, oriz + 13, 23); masso(84, oriz + 12, 5, ROCCIA); cactus(318, oriz + 12, 22);
    },
    P() {
      boschetto(oriz, 34, 7, ['#24382f', '#30483a', '#405a44'], 6); suolo(SUOLI.fango, 'erba');
      for (const [x, y, rx] of [[150, 0.3, 40], [228, 0.62, 52], [40, 0.6, 44], [330, 0.34, 34], [110, 0.86, 40]]) { const cy = oriz + (H - oriz) * y, ry = rx * 0.13; for (let j = -ry - 1; j <= ry + 1; j++) for (let i = -rx; i <= rx; i++) { const d = Math.hypot(i / rx, j / ry); if (d < 1) p(x + i, cy + j, Math.sin(i * 0.3 + j * 2) > 0.86 ? '#9cc49c' : tono(['#22403c', '#2f5850', '#467468'], 0.5 - j / ry * 0.4, x + i, Math.round(cy + j))); else if (d < 1.12) p(x + i, cy + j, '#2c3c2c'); } }
      secco(104, oriz + 9, 34); secco(260, oriz + 7, 30); canne(122, oriz + 12); canne(236, oriz + 9); secco(48, oriz + 13, 36); secco(316, oriz + 12, 36); canne(70, oriz + 14); canne(286, oriz + 13);
    },
    W() {
      colline(oriz * 0.22, oriz, ['#3f7a50', '#549458', '#70ac60', '#98c874'], 2.1); boschetto(oriz, 34, 3, FOGLIE.slice(0, 4), 8);
      acqua(oriz, H);
      for (let y = H - Math.round((H - oriz) * 0.34); y < H; y++) for (let x = 0; x < W; x++) { const orlo = H - (H - oriz) * (0.2 + 0.1 * Math.sin(x * 0.03 + 1)); if (y >= orlo) p(x, y, y < orlo + 1 ? '#e8f8ff' : tono(SUOLI.sabbia, 0.75 - (y - orlo) * 0.05, x, y)); }
      canne(98, H - 4); canne(250, H - 5); albero(76, H - 5, 13); albero(284, H - 5, 14); canne(40, H - 5); albero(334, H - 5, 14); albero(18, H - 5, 14);
    },
    V() {
      colline(oriz * 0.24, oriz, ['#4a8a58', '#62a45e', '#80bc68', '#a4d47c'], 0.4); boschetto(oriz, 26, 4, FOGLIE.slice(0, 4), 5);
      suolo(SUOLI.prato, 'erba'); sentiero(180, SUOLI.terra);
      casa(130, oriz + 3, 16, 9, VERDE); casa(214, oriz + 3, 17, 9, BLU); casa(94, oriz + 9, 23, 12, ROSSO); casa(244, oriz + 9, 24, 13, ROSSO); albero(78, oriz + 10, 11); casa(28, oriz + 11, 25, 13, BLU); casa(304, oriz + 11, 25, 13, VERDE); albero(288, oriz + 11, 10);
    },
    C() {
      colline(oriz * 0.2, oriz, ['#4a8a58', '#62a45e', '#80bc68', '#a4d47c'], 0.9); castello(180, oriz + 2);
      suolo(SUOLI.prato, 'erba'); castello(180, oriz + 2); sentiero(180, ['#6c687c', '#9490a2', '#bcbac8', '#d8d6e0']);
      casa(116, oriz + 7, 19, 11, ROSSO); casa(230, oriz + 7, 19, 11, BLU); casa(88, oriz + 11, 22, 12, VERDE); casa(258, oriz + 11, 22, 12, ROSSO); casa(40, oriz + 10, 23, 12, BLU); casa(308, oriz + 10, 23, 12, VERDE);
    },
  };
  (T[terreno] || T.G)();

  // ---------- la luce dell'ora sulle terre, il cielo dietro, le finestre accese ----------
  for (let i = 0; i < W * H; i++) {
    const j = i * 4;
    coperto[i] = px[j + 3];
    if (!coperto[i]) { const da = i < (fondo + 2) * W ? sopra : prima; for (let k = 0; k < 4; k++) px[j + k] = da[j + k]; continue; }
    for (let k = 0; k < 3; k++) px[j + k] = px[j + k] * O.per[k] + O.piu[k];
  }
  if (ora !== 'giorno') for (const [x, y, w, h, c] of luci) rett(x, y, w, h, c);
  return px;
}

const fatti = new Set();
let foglio;
/**
 * Classe CSS con il paesaggio come sfondo.
 * @param {string} terreno lettera di data.js TERRENI (se manca: prateria)
 * @param {string} ora alba, giorno, tramonto o notte (se manca: adesso)
 * @param {number} alto altezza del disegno in pixel (2 px di schermo l'uno)
 * @param {number} orizzonte riga dell'orizzonte
 */
export function paesaggio(terreno = 'G', ora = oraDelGiorno(), alto = 72, orizzonte = Math.round(alto * 0.64)) {
  const nome = `p-${terreno}-${ora}-${alto}-${orizzonte}`;
  if (!fatti.has(nome)) {
    fatti.add(nome);
    const c = document.createElement('canvas');
    c.width = W; c.height = alto;
    c.getContext('2d').putImageData(new ImageData(disegna(terreno, ora, alto, orizzonte), W, alto), 0, 0);
    foglio ||= document.head.appendChild(document.createElement('style'));
    foglio.append(`.${nome}{background-image:url(${c.toDataURL()});}\n`);
  }
  return `paesaggio ${nome}`;
}

// ---------- disegnini dei minigiochi: cespugli, rocce e luci fatue ----------
const DISEGNINI = {
  cespuglio: [32, 26, ({ massa, p, ombra }) => {
    ombra(16, 23, 13);
    const palle = [[8, 16, 7, 6], [24, 16, 7, 6], [16, 17, 9, 6], [12, 10, 7, 6], [20, 10, 7, 6], [16, 8, 6, 5]];
    for (const [x, y, a, b] of palle) massa(x, y, a + 1, b + 1, ['#142a24'], { seme: 3 });
    for (const [x, y, a, b] of palle) massa(x, y, a, b, FOGLIE, { seme: 3 });
    for (const [x, y] of [[9, 12], [21, 9], [25, 17], [14, 18], [6, 18], [18, 14]]) { p(x, y, '#ff8a80'); p(x + 1, y, '#e8404c'); p(x, y + 1, '#e8404c'); p(x + 1, y + 1, '#a3203c'); }
  }],
  roccia: [32, 26, ({ masso, p }) => {
    masso(10, 23, 8); masso(20, 23, 11);
    for (const [x, y, c] of [[17, 12, '#b8f0ff'], [18, 12, '#4cb4f4'], [17, 13, '#4cb4f4'], [18, 13, '#2468b4'], [25, 17, '#b8f0ff'], [26, 17, '#4cb4f4'], [9, 17, '#a6ec7c'], [10, 17, '#4cb85c'], [6, 21, '#a6ec7c']]) p(x, y, c);
  }],
  luce: [24, 28, ({ p }) => {
    for (let y = 0; y < 28; y++) for (let x = 0; x < 24; x++) {
      const coda = y > 13 ? Math.sin(y * 0.6) * 1.6 * ((y - 13) / 14) : 0, d = Math.hypot(x - 11.5 - coda, y > 11 ? (y - 11) * 0.55 : y - 11);
      if (d < 2.6) p(x, y, '#ffffff'); else if (d < 4.4) p(x, y, '#c8fff0'); else if (d < 6) p(x, y, '#6af0dc'); else if (d < 9.5 && retino(x, y) < (9.5 - d) / 4.4) p(x, y, '#2f9a98');
    }
  }],
};
// falò: tre fotogrammi della stessa fiamma, con pietre e ceppi in basso
for (let f = 0; f < 3; f++) DISEGNINI['falo' + f] = [44, 50, ({ masso, p }) => {
  for (const [x, y, r] of [[8, 45, 5], [36, 45, 5], [16, 48, 5], [28, 48, 5], [22, 49, 5]]) masso(x, y, r);
  for (let i = 0; i < 26; i++) for (let k = 0; k < 4; k++) { // due ceppi incrociati
    const c = ['#d8a060', '#a06838', '#6a4028', '#3a2218'][k], y = Math.round(i * 0.3);
    p(9 + i, 34 + y + k, c); p(35 - i, 34 + y + k, c);
  }
  // tre lingue di fuoco [centro, base, altezza, larghezza]: più si è dentro, più è chiaro
  for (const [cx, base, alta, larga, fase] of [[14, 38, 20, 6, 2], [30, 38, 23, 6, 4], [22, 41, 37, 11, 0]]) {
    const h = alta + [0, 3, -2][(f + fase) % 3];
    for (let y = 0; y < h; y++) {
      const t = y / h, onda = Math.sin(y * 0.33 + f * 2.1 + fase) * 2.6 * t, semi = larga * Math.sqrt(Math.min(1, (y + 3) / 9)) * (1 - t) ** 0.75;
      for (let x = Math.floor(cx - larga - 4); x <= cx + larga + 4; x++) {
        const d = Math.abs(x + 0.5 - cx - onda) / Math.max(semi, 0.01) + t * 0.35;
        if (Math.abs(x + 0.5 - cx - onda) > semi) continue;
        p(x, base - y, d < 0.3 ? '#fffbe0' : d < 0.52 ? '#ffe878' : d < 0.76 ? '#ffb838' : d < 1 ? '#f47a28' : '#d23a2c');
      }
    }
  }
  for (const [x, y] of [[[10, 12], [33, 6], [27, 2]], [[12, 7], [35, 11], [18, 2]], [[8, 16], [31, 3], [36, 15]]][f]) { p(x, y, '#ffe878'); p(x, y + 1, '#f47a28'); }
}];
const immagini = {};
export function disegnino(nome) {
  if (!immagini[nome]) {
    const [w, h, fn] = DISEGNINI[nome], t = tela(w, h), c = document.createElement('canvas');
    fn(t);
    c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(t.px, w, h), 0, 0);
    immagini[nome] = `<img class="pix disegnino" src="${c.toDataURL()}" width="${w * 2}" height="${h * 2}" alt="">`;
  }
  return immagini[nome];
}
