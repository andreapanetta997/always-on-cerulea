// Dadi a quattro facce in pixel art: un piccolo motore 3D disegna il tetraedro a bassa risoluzione, un pixel alla volta.
// Lo stesso disegno serve per i dadi in volo (lancio, atterra) e per quelli fermi nella pagina (dado).

export const SCALA = 2;            // un pixel del disegno = 2 px dello schermo
const LATO = 40;                   // spigolo del tetraedro, in pixel del disegno
const CELLA = 56;                  // riquadro che contiene il dado in qualunque posizione
const ALT = LATO * Math.sqrt(3) / 2, RAGGIO = LATO / (2 * Math.sqrt(6));
// y in giù, z verso chi guarda; la faccia 0 guarda lo schermo con la punta in alto
const VERTICI = [[0, -2 * ALT / 3, RAGGIO], [-LATO / 2, ALT / 3, RAGGIO], [LATO / 2, ALT / 3, RAGGIO], [0, 0, -3 * RAGGIO]];
const FACCE = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [3, 2, 1]];
const LUCE = [-0.5, -0.62, 0.6];
const CONTORNO = [26, 20, 38];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Sette toni dal più scuro al più chiaro, poi colore e ombra della cifra
const ORO = ['#8a4a12', '#b06a18', '#d8921e', '#f2b430', '#ffcf4a', '#ffe68a', '#fffbe0', '#3a1c10', '#ffe68a'];

// ---------- trame delle skin ----------
// trama(u, v, bordo) lavora sulle coordinate della faccia (in pixel, dal centro) così il disegno gira col dado:
// restituisce quanto schiarire (+) o scurire (−) il pixel, oppure il nome di un colore extra della skin.
const sorte = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function cristallo(u, v, bordo) {
  // faccetta interna più chiara, un riflesso obliquo e qualche venatura
  if (bordo <= 4) return 0;
  const riga = u * 0.8 + v;
  let t = 0;
  if ((riga > -13 && riga < -9.5) || (riga > -7.6 && riga < -6.4)) t += 1;
  if (Math.abs(u * 0.55 - v + 10.5) < 0.7) t -= 0.7;
  return t;
}
const PLACCHE = [[0, -17], [-5, -8], [6, -7], [-13, 6], [0, 1], [13, 7], [-8, 11], [2, 11]];
function magma(u, v) {
  // placche di roccia: dove due placche si toccano si vede la lava
  let d1 = 99, d2 = 99;
  for (const [x, y] of PLACCHE) { const q = Math.hypot(u - x, v - y); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
  const f = d2 - d1;
  return f < 0.8 ? 'cuore' : f < 1.9 ? 'lava' : f < 2.8 ? -0.8 : 0;
}
function osso(u, v, bordo) {
  const crepa = Math.abs(u + 9 + Math.sin(v * 0.9) * 1.3 - v * 0.35);
  if (v > 1 && crepa < 0.6) return 'crepa';
  if (bordo > 3 && sorte(Math.floor(u), Math.floor(v)) < 0.045) return 'poro';
  return Math.sin(u * 0.35 + v * 0.5) > 0.75 ? -0.7 : 0;
}
function legno(u, v) {
  const nodo = Math.hypot(u - 7, (v - 7) * 1.5);
  if (nodo < 1.4) return 'nodo';
  const onda = nodo < 6 ? nodo * 2 : v * 1.5 + Math.sin(u * 0.22) * 2.4;
  return Math.sin(onda) > 0.45 ? -1.5 : 0.4;
}
function stelle(u, v, bordo) {
  const s = sorte(Math.floor(u) + 40, Math.floor(v) + 17);
  if (bordo > 2 && s < 0.03) return 'stella';
  if (bordo > 2 && s < 0.055) return 'stellina';
  const nube = Math.abs(u * 0.5 + v + 1 + Math.sin(u * 0.4) * 2.5);
  if (nube < 2.2 && s < 0.62) return 'nebula';
  return nube < 5 && s < 0.35 ? 'nebula' : 0;
}

/** Skin dei dadi: base = dado in volo e scarti, oro = il dado che conta. */
export const SKIN = {
  cristallo: { nome: 'Cristallo ceruleo', trama: cristallo, base: ['#123a78', '#1a549c', '#2470bc', '#3490dc', '#5fb4ff', '#a4dcff', '#f0fbff', '#fffbe8', '#0e2a5c'] },
  magma: {
    nome: 'Cuore di magma', trama: magma, base: ['#1c1218', '#2a1a20', '#3a252a', '#4c3236', '#6a4646', '#94645a', '#ffd8a0', '#fff6c8', '#5a1408'],
    extra: { lava: '#ff6a1e', cuore: '#ffd04a' }, extraOro: { lava: '#e0481a', cuore: '#fffbe0' },
  },
  osso: {
    nome: 'Osso antico', trama: osso, base: ['#7a6448', '#9c8460', '#bfa67c', '#d8c49a', '#ebdcb8', '#f8f0d8', '#ffffff', '#4a1c1c', '#fff8e6'],
    extra: { crepa: '#5e4a34', poro: '#a08a64' }, extraOro: { crepa: '#7a3e0e', poro: '#b87a1a' },
  },
  legno: {
    nome: 'Legno runico', trama: legno, base: ['#3a2010', '#54301a', '#704224', '#8c5830', '#aa7242', '#d09c62', '#f6d8a0', '#b8ffa0', '#1e3a16'],
    extra: { nodo: '#3a2010' }, extraOro: { nodo: '#8a4a12' },
  },
  stelle: {
    nome: 'Notte stellata', trama: stelle, base: ['#0e0c2c', '#16143e', '#201e56', '#2c2c72', '#444a9c', '#8088d8', '#ffffff', '#ffe68a', '#0a0820'],
    extra: { stella: '#ffffff', stellina: '#9ab8ff', nebula: '#8a3c9c' }, extraOro: { stella: '#ffffff', stellina: '#fff0b0', nebula: '#e07a2a' },
  },
};
const VIOLA = ['#3a2450', '#523670', '#6c4a8e', '#8862aa', '#a884c6', '#ccb0e2', '#f6ecff', '#fffbe8', '#2a1840'];
const colori = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, h]) => [k, rgb(h)]));
// STILI['magma/oro'] = { toni, trama, extra }; il dado dell'oste è sempre lo stesso
const STILI = { viola: { toni: VIOLA.map(rgb), trama: cristallo, extra: {} } };
for (const [k, s] of Object.entries(SKIN)) {
  STILI[k + '/base'] = { toni: s.base.map(rgb), trama: s.trama, extra: colori(s.extra) };
  STILI[k + '/oro'] = { toni: ORO.map(rgb), trama: s.trama, extra: colori(s.extraOro) };
}

// La skin scelta resta su questo dispositivo
const CHIAVE = 'skin-dadi';
let attuale = 'cristallo';
try { const s = localStorage.getItem(CHIAVE); if (Object.hasOwn(SKIN, s)) attuale = s; } catch { /* memoria non disponibile: resta il cristallo */ }
export const skinDadi = () => attuale;
export function scegliSkin(id) {
  if (!Object.hasOwn(SKIN, id)) return;
  attuale = id;
  try { localStorage.setItem(CHIAVE, id); } catch { /* vale fino alla chiusura dell'app */ }
}
const stile = (tinta, skin = attuale) => (tinta === 'viola' ? 'viola' : `${skin}/${tinta}`);

const CIFRE = [
  ['..###..', '.####..', '#####..', '..###..', '..###..', '..###..', '..###..', '#######', '#######'],
  ['.#####.', '#######', '##...##', '....###', '...###.', '..###..', '.###...', '#######', '#######'],
  ['######.', '#######', '....###', '..####.', '..####.', '....###', '....###', '#######', '######.'],
  ['...####', '..#####', '.###.##', '###..##', '##...##', '#######', '#######', '.....##', '.....##'],
];
const inCifra = (v, x, y) => CIFRE[v - 1][y]?.[x] === '#';
// Retino 4×4: sfuma tra due toni senza colori intermedi
const RETINO = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => (x + 0.5) / 16 - 0.5);

// ---------- matrici 3×3 (righe) ----------
const per = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const trasposta = (A) => [0, 1, 2].map((i) => A.map((r) => r[i]));
const applica = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
function ruota([x, y, z], a) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
}
// asse e angolo di una rotazione (per girare in modo continuo fino alla posa finale)
function asseAngolo(R) {
  const a = Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)));
  const v = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]], n = Math.hypot(...v);
  return n < 1e-4 ? [[0, 1, 0], a] : [v.map((x) => x / n), a];
}
// Posa del dado fermo: la faccia col risultato davanti, un fianco in ombra a destra
const RIPOSO = per(ruota([1, 0, 0], -0.2), ruota([0, 1, 0], -0.6));

/**
 * Disegna un dado in un riquadro CELLA×CELLA di pixel RGBA.
 * @param {number[][]} R rotazione 3×3
 * @param {number[]} valori numeri sulle quattro facce (la prima è quella del risultato)
 * @param {string} nomeStile chiave di STILI, es. 'magma/base'
 * @param {boolean} fermo cifra dritta e nitida sulla faccia davanti
 */
export function rasterizza(R, valori, nomeStile = 'cristallo/base', fermo = false) {
  const { toni, trama, extra } = STILI[nomeStile], px = new Uint8ClampedArray(CELLA * CELLA * 4), m = CELLA / 2;
  const P = VERTICI.map((v) => applica(R, v));
  const metti = (x, y, c) => { const i = (y * CELLA + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; };
  const pieno = (x, y) => x >= 0 && y >= 0 && x < CELLA && y < CELLA && px[(y * CELLA + x) * 4 + 3] > 0;
  FACCE.forEach((f, k) => {
    const [A, B, C] = f.map((i) => P[i]);
    const centro = [0, 1, 2].map((i) => (A[i] + B[i] + C[i]) / 3), n = centro.map((x) => x / RAGGIO);
    if (n[2] <= 0.02) return;
    const luce = Math.max(0, n[0] * LUCE[0] + n[1] * LUCE[1] + n[2] * LUCE[2]);
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    const verso = Math.sign(area); // la cifra non deve mai apparire specchiata
    const xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]];
    for (let y = Math.floor(m + Math.min(...ys)); y <= m + Math.max(...ys); y++) {
      for (let x = Math.floor(m + Math.min(...xs)); x <= m + Math.max(...xs); x++) {
        const X = x + 0.5 - m, Y = y + 0.5 - m;
        const b = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / area;
        const c = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / area;
        const a = 1 - b - c;
        if (a < 0 || b < 0 || c < 0) continue;
        // coordinate sulla faccia, in pixel del disegno, dal centro
        const u = (c - b) * LATO / 2 * -verso, v = (1 / 3 - a) * ALT, bordo = Math.min(a, b, c) * ALT;
        let t = 0.7 + luce * 3.1 + (a - 0.4) * 1.5;
        if (bordo > 4) t += 0.5;
        else if (bordo > 2.9) t -= 0.9; // solco inciso lungo il bordo
        const segno = bordo < 1.5 ? 0 : trama(u, v, bordo);
        if (typeof segno === 'number') t += segno;
        t += RETINO[(y & 3) * 4 + (x & 3)] * 0.9;
        if (bordo < 1.5) t = luce > 0.45 ? 5.2 : luce > 0.15 ? 4 : 2.6; // spigolo smussato
        metti(x, y, extra[segno] || toni[Math.max(0, Math.min(6, Math.round(t)))]);
        if (fermo) continue;
        const cx = Math.floor(u + 3.5), cy = Math.floor(v + 4);
        if (inCifra(valori[k], cx, cy)) metti(x, y, toni[7]);
        else if (inCifra(valori[k], cx - 1, cy - 1)) metti(x, y, toni[8]);
      }
    }
    if (fermo && k === 0) {
      const ox = Math.round(m + centro[0] - 3.5), oy = Math.round(m + centro[1] - 3);
      // brillio a croce sullo spigolo illuminato
      const bx = Math.round(m + A[0] * 0.62 + B[0] * 0.38), by = Math.round(m + A[1] * 0.62 + B[1] * 0.38);
      for (let i = -2; i <= 2; i++) { metti(bx + 1 + i, by, toni[6]); metti(bx + 1, by + i, toni[6]); }
      for (const [d, colore] of [[1, toni[8]], [0, toni[7]]]) {
        for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) if (inCifra(valori[0], x, y)) metti(ox + x + d, oy + y + d, colore);
      }
    }
  });
  // contorno scuro di un pixel attorno alla sagoma
  const fuori = [];
  for (let y = 0; y < CELLA; y++) for (let x = 0; x < CELLA; x++) {
    if (!pieno(x, y) && (pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1))) fuori.push([x, y]);
  }
  fuori.forEach(([x, y]) => metti(x, y, CONTORNO));
  return px;
}

const altre = (v) => [v, ...[1, 2, 3, 4].filter((x) => x !== v)];
// Ritaglio del dado fermo dentro la sua cella (più un pixel a destra e in basso per l'ombra)
const TAGLIO = (() => {
  const px = rasterizza(RIPOSO, [1, 2, 3, 4], 'cristallo/base', true);
  let x0 = CELLA, y0 = CELLA, x1 = 0, y1 = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]) {
    const x = ((i - 3) / 4) % CELLA, y = Math.floor((i - 3) / 4 / CELLA);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x: x0, y: y0, w: x1 - x0 + 3, h: y1 - y0 + 3 };
})();

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const immagini = {};
function immagine(v, nomeStile) {
  return (immagini[nomeStile + v] ??= (() => {
    const cella = tela(CELLA, CELLA), t = tela(TAGLIO.w, TAGLIO.h), g = t.getContext('2d');
    cella.getContext('2d').putImageData(new ImageData(rasterizza(RIPOSO, altre(v), nomeStile, true), CELLA, CELLA), 0, 0);
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetX = g.shadowOffsetY = 2;
    g.drawImage(cella, -TAGLIO.x, -TAGLIO.y);
    return t.toDataURL();
  })());
}
const TINTA_CLASSE = { top: 'oro', oste: 'viola' };

/** Dado fermo da mettere nella pagina. Classi: top (quello che conta, dorato), scarto, oste, neutro. Senza skin usa quella scelta. */
export function dado(v, classe = 'top', skin = attuale) {
  return `<div class="d4 ${classe}"><img src="${immagine(v, stile(TINTA_CLASSE[classe] || 'base', skin))}" width="${TAGLIO.w * SCALA}" height="${TAGLIO.h * SCALA}" alt="${v}" decoding="sync" draggable="false"></div>`;
}

// ---------- lancio ----------
const caso = (a, b) => a + Math.random() * (b - a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GRAVITA = 900; // pixel del disegno al secondo²
const SCINTILLE = ['#fffbe0', '#ffe68a', '#ffcf4a', '#ff8a3a'], POLVERE = ['#f0fbff', '#a4dcff', '#5fb4ff', '#8a90b8'];

function spruzza(s, x, y, quante, colori, forza) {
  for (let i = 0; i < quante; i++) {
    const a = caso(0, Math.PI * 2), f = caso(0.35, 1) * forza;
    s.schegge.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f * 0.7 - forza * 0.4, eta: 0, vita: caso(0.25, 0.6), colori, grande: Math.random() < 0.35 });
  }
}

function muovi(s, d, dt) {
  if (d.meta) return;
  d.x += d.vx * dt; d.y += d.vy * dt;
  d.vz -= GRAVITA * dt; d.z += d.vz * dt;
  const M = 24;
  if (d.x < M || d.x > s.w - M) { d.vx = Math.abs(d.vx) * (d.x < M ? 1 : -1); d.x = Math.max(M, Math.min(s.w - M, d.x)); }
  if (d.y < M + 20 || (d.y > s.h - M && d.vy > 0)) { d.vy = Math.abs(d.vy) * (d.y < M + 20 ? 1 : -1) * 0.8; d.y = Math.max(M + 20, Math.min(s.h - M, d.y)); }
  if (d.z <= 0) {
    d.z = 0;
    const colpo = -d.vz;
    if (colpo > 90) spruzza(s, d.x, d.y + 14, Math.min(9, Math.round(colpo / 40)), POLVERE, 60);
    // finché non arriva il risultato il dado continua a saltellare
    d.vz = Math.max(colpo * 0.62, caso(90, 130));
    d.vx *= 0.72; d.vy *= 0.72; d.giro = Math.max(5, d.giro * 0.75);
    d.asse = asseCasuale();
  }
  d.R = per(ruota(d.asse, d.giro * dt), d.R);
}
function asseCasuale() {
  const v = [caso(-1, 1), caso(-1, 1), caso(-0.5, 0.5)], n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

function plana(s, d, ora) {
  const m = d.meta, p = Math.max(0, Math.min(1, (ora - m.da) / m.ms));
  if (m.el.isConnected) { // il posto può spostarsi mentre la pagina scorre
    const b = m.el.getBoundingClientRect();
    m.x = b.x / SCALA - TAGLIO.x + CELLA / 2; m.y = b.y / SCALA - TAGLIO.y + CELLA / 2;
  }
  const e = 1 - (1 - p) ** 3;
  d.x = m.x0 + (m.x - m.x0) * e; d.y = m.y0 + (m.y - m.y0) * e;
  d.z = m.z0 * (1 - p) + Math.sin(Math.PI * p) * 34;
  d.fermo = p === 1;
  d.R = d.fermo ? RIPOSO : per(ruota(m.asse, m.angolo * (1 - e)), RIPOSO);
  if (d.fermo && !m.fatto) { m.fatto = true; spruzza(s, d.x, d.y + 14, 8, POLVERE, 55); m.arrivato(); }
}

function disegna(s) {
  const { g } = s;
  g.clearRect(0, 0, s.w, s.h);
  for (const d of s.dadi) { // ombre a terra: si stringono quando il dado è in alto
    const r = Math.max(7, 17 - d.z / 9), cx = Math.round(d.x), cy = Math.round(d.y + 15);
    g.fillStyle = 'rgba(10,8,24,.4)';
    if (!d.fermo) for (let y = -5; y <= 5; y++) {
      const l = Math.round(r * Math.sqrt(1 - (y / 5.5) ** 2));
      g.fillRect(cx - l, cy + y, l * 2, 1);
    }
  }
  for (const d of [...s.dadi].sort((a, b) => a.y - b.y)) {
    s.gc.putImageData(new ImageData(rasterizza(d.R, d.valori, d.stile, d.fermo), CELLA, CELLA), 0, 0);
    g.drawImage(s.cella, Math.round(d.x - CELLA / 2), Math.round(d.y - d.z - CELLA / 2));
  }
  const scoppiati = s.critici.filter((c) => c.partito);
  scoppiati.forEach((c) => disegnaCritico(s, c));
  for (const p of s.schegge) {
    const q = p.eta / p.vita, x = Math.round(p.x), y = Math.round(p.y);
    g.fillStyle = p.colori[Math.min(p.colori.length - 1, Math.floor(q * p.colori.length))];
    if (p.grande && q < 0.6) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } else g.fillRect(x, y, 1, 1);
  }
  for (const p of s.pezzi) figura(g, p.fx.emblema, p.fx.scheggia.righe, p.x, p.y, p.k, Math.min(1, (1 - p.eta / p.vita) * 3), (p.gira + Math.floor(p.eta * p.passo)) % 4);
  if (scoppiati.length) disegnaScritta(s, scoppiati.at(-1));
}

// ---------- critico: un 4 esplode, e ogni 4 in più fa la stessa cosa più in grande ----------
const CRITICO = {
  pausa: 0.42,          // secondi tra un 4 e il successivo
  durata: 0.75,         // onda e raggi
  scritta: 1.25,        // quanto resta la scritta
  massimo: 5,           // oltre questo livello non cresce più (la scritta continua a contare)
  stella: [26, 13],     // raggio dello scoppio: base, più tanto per livello
  onda: [40, 24],       // raggio finale dell'onda d'urto
  scintille: [22, 18],
  pezzi: [5, 5],        // pezzetti della skin che volano via
  scossa: 2,            // px di scossa per livello
};
const LETTERE = {
  C: ['.###.', '##.##', '##...', '##...', '##...', '##.##', '.###.'], R: ['####.', '##.##', '##.##', '####.', '###..', '##.#.', '##.##'],
  I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '####'], T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
  O: ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'], '!': ['##', '##', '##', '##', '##', '..', '##'],
  '×': ['.....', '.....', '##.##', '.###.', '.###.', '##.##', '.....'], 0: ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
  1: ['.##.', '###.', '.##.', '.##.', '.##.', '.##.', '####'], 2: ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
  3: ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'], 4: ['...##', '..###', '.#.##', '##.##', '#####', '...##', '...##'],
  5: ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'], 6: ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  7: ['#####', '...##', '...##', '..##.', '..##.', '.##..', '.##..'], 8: ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
  9: ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
};
// Ogni skin ha il suo critico:
//   colori/seconda = scintille e onde d'urto (dal chiaro allo scuro), scoppio = quattro toni dal centro all'orlo,
//   scritta = sfumatura delle lettere, bordo = il loro contorno,
//   orlo(a, punte, giro, t) = sagoma dello scoppio (0..1), onda(a, t) = sagoma dell'onda (0 = tratto vuoto), raggi(q, a, t) = luci dal terzo 4 in poi,
//   ampio = quanto si allarga lo scoppio (1 se manca), emblema = figura che appare sul dado e si dissolve, scheggia = pezzetti che volano via (caduta = quanto pesano)
const punta = (a, n, giro) => Math.abs((((a / Math.PI / 2 + 0.5) * n + giro) % 1) * 2 - 1);
const EFFETTI = {
  cristallo: {
    colori: ['#ffffff', '#d8f6ff', '#5fb4ff', '#247ac4'], seconda: ['#f0fbff', '#a4f0ff', '#4fd1ff', '#2a8ac0'], scoppio: ['#ffffff', '#d8f6ff', '#7cc8ff', '#247ac4'],
    scritta: ['#ffffff', '#ffffff', '#d8f6ff', '#a4dcff', '#7cc8ff', '#4a9ce8', '#3490dc'], bordo: '#0e2a5c',
    orlo: (a, n, giro) => 0.32 + 0.68 * punta(a, n, giro) ** 2.6, // aghi di ghiaccio
    onda: (a) => 0.87 / Math.cos((((a + Math.PI) % (Math.PI / 3)) - Math.PI / 6)), // esagono
    raggi: (q, a, t) => Math.cos(a * 6 + t) > 0.86,
    emblema: { L: '#ffffff', B: '#7cc8ff', D: '#247ac4', K: '#0e2a5c', righe: ['..KKKKKKKKK..', '.KLLBBBBBDDK.', 'KLLBBLBBDDDDK', 'KKKKKKKKKKKKK', 'KLLBBLBBBDDDK', '.KLLBLBBBDDK.', '..KLLBLBDDK..', '...KLBLBDK...', '....KLBDK....', '.....KBK.....', '......K......'] },
    scheggia: { caduta: 220, righe: ['...LL', '..LBB', '.LBBD', 'LBBD.', 'BDD..'] },
  },
  magma: {
    colori: ['#fff6c8', '#ffd04a', '#ff6a1e', '#a82818'], seconda: ['#ffa83a', '#ff6a1e', '#c83a18', '#5a1408'], scoppio: ['#fffbe0', '#ffd04a', '#ff6a1e', '#c02a14'],
    scritta: ['#fff6c8', '#ffe68a', '#ffd04a', '#ffa83a', '#ff6a1e', '#e0481a', '#c02a14'], bordo: '#2a0a08',
    orlo: (a, n, giro, t) => 0.72 + 0.17 * Math.sin(a * n + giro * 6 + t * 9) + 0.11 * Math.sin(a * 9 - t * 26), // palla di fuoco che ribolle
    onda: (a, t) => 0.9 + 0.06 * Math.sin(a * 11 + t * 18) + 0.04 * Math.sin(a * 23 - t * 11),
    raggi: (q, a, t) => Math.sin(a * 7 + Math.sin(q * 0.16 - t * 16) * 0.7) > 0.45, // lingue di fuoco
    emblema: { L: '#fff6c8', B: '#ffd04a', D: '#ff6a1e', R: '#c02a14', K: '#2a0a08', righe: ['......K......', '.....KRK.....', '....KRRK..K..', '..K.KRDRKKRK.', '.KRKRDDRRKRK.', '.KRRRDBDRRRK.', 'KRRDDBBDDRRRK', 'KRDDBBLBBDDRK', 'KRDBBLLLBBDRK', 'KRDBBLLLBBDRK', '.KRDBBLBBDRK.', '..KRRDDDRRK..', '...KKKKKKK...'] },
    scheggia: { caduta: 420, righe: ['..R..', '.RDR.', 'RDBDR', 'RDLDR', '.RRR.'] },
  },
  osso: {
    colori: ['#ffffff', '#f8f0d8', '#d8c49a', '#7a6448'], seconda: ['#ffb0a0', '#e84048', '#a8323a', '#4a1c1c'], scoppio: ['#ffffff', '#f8f0d8', '#d8c49a', '#8a2a2a'],
    scritta: ['#ffffff', '#fff8e6', '#f8f0d8', '#ebdcb8', '#d8c49a', '#bfa67c', '#a08a64'], bordo: '#4a1c1c',
    orlo: (a, n, giro) => { const p = (a / Math.PI / 2 + 0.5) * n; return 0.3 + (0.35 + 0.35 * sorte(Math.floor(p % n), Math.round(giro * 9))) * (1 - Math.abs((p % 1) * 2 - 1)); }, // schegge irregolari
    onda: (a) => (sorte(Math.floor((a + Math.PI) * 5.09), 3) < 0.3 ? 0 : 0.94 + 0.06 * sorte(Math.floor((a + Math.PI) * 5.09), 8)), // anello spezzato
    raggi: (q, a) => Math.abs(Math.sin(a * 4.5 + (sorte(Math.floor(q / 9), 1) - 0.5) * 0.55)) < 0.13, // crepe
    emblema: { L: '#ffffff', B: '#ebdcb8', D: '#bfa67c', R: '#e84048', K: '#4a1c1c', righe: ['...KKKKKKK...', '.KKLLLLBBBKK.', 'KLLLLLBBBBBDK', 'KLLLLLBBBBBDK', 'KLKKKLBKKKBDK', 'KLKRKLBKRKBDK', 'KLKKKLBKKKBDK', 'KBLLLKKBBBDDK', '.KKBLLBBBDKK.', '..KLKLKBKDK..', '..KLKLKBKDK..', '..KBBBBDDDK..', '...KKKKKKK...'] },
    scheggia: { caduta: 380, righe: ['...LL', '...LB', '..L..', 'LB...', 'BB...'] },
  },
  legno: {
    colori: ['#f0ffe0', '#b8ffa0', '#5fc84a', '#2a7a3a'], seconda: ['#fff0b0', '#f6d8a0', '#d09c62', '#704224'], scoppio: ['#fbfff0', '#d0ffb0', '#6cd458', '#2a7a3a'],
    scritta: ['#fbfff0', '#e0ffc8', '#b8ffa0', '#8cec70', '#5fc84a', '#46a848', '#2a7a3a'], bordo: '#2a1808',
    orlo: (a, n, giro) => 0.42 + 0.58 * Math.sqrt(1 - punta(a, n, giro)), // petali
    onda: (a, t) => (Math.sin(a * 16 + t * 7) > 0.72 ? 0 : 1), // cerchio di rune che gira
    raggi: (q, a, t) => Math.sin(a * 5 + q * 0.09 - t * 4) > 0.72, // viticci
    emblema: { L: '#e0ffc8', B: '#6cd458', D: '#2a7a3a', K: '#17301a', righe: ['.........KKK.', '......KKKBBK.', '....KKBBBLBK.', '...KBBBBLBBK.', '..KBBBBLBBBK.', '..KBBLBLBBK..', '.KBBBLLBBDK..', '.KBBBLBBDDK..', '.KBBLLLDDK...', '.KDBLDDDK....', '..KLKKKK.....', '.KLK.........', 'KKK..........'] },
    scheggia: { caduta: 60, righe: ['..LB.', '.LBBB', 'LBLBD', 'BLBD.', 'L.D..'] },
  },
  stelle: {
    colori: ['#ffffff', '#ffe68a', '#d08aff', '#6a4ac8'], seconda: ['#ffffff', '#ffb0e8', '#c050c0', '#5a2a8a'], scoppio: ['#ffffff', '#fff0b0', '#e0a0ff', '#6a4ac8'],
    scritta: ['#ffffff', '#fff6d0', '#ffe68a', '#ffc0d8', '#e0a0ff', '#a878f0', '#7a5ae0'], bordo: '#160e3c',
    orlo: (a) => Math.max(1 / (Math.sqrt(Math.abs(Math.cos(a))) + Math.sqrt(Math.abs(Math.sin(a)))) ** 2, 0.62 / (Math.sqrt(Math.abs(Math.cos(a + Math.PI / 4))) + Math.sqrt(Math.abs(Math.sin(a + Math.PI / 4)))) ** 2), // supernova: punte lunghe e sottili
    ampio: 1.6,
    onda: (a, t) => 0.55 / Math.sqrt(1 - 0.7 * Math.cos(a + 0.5 + t * 2) ** 2), // orbita inclinata
    raggi: (q, a, t) => Math.sin(a * 2 + Math.log(q) * 4.2 - t * 6) > 0.5, // bracci di galassia
    emblema: { L: '#ffffff', B: '#ffe68a', D: '#d08aff', K: '#160e3c', righe: ['......K......', '.....KBK.....', '.....KLK.....', '....KBLBK....', 'KKKKKLLLKKKKK', 'KDBBLLLLLBBDK', '.KDBLLLLLBDK.', '..KDBLLLBDK..', '..KBLLLLLBK..', '.KDBLBBBLBDK.', '.KBBDKKKDBBK.', 'KDDKK...KKDDK', 'KKK.......KKK'] },
    scheggia: { caduta: 0, righe: ['..B..', '..L..', 'BLLLB', '..L..', '..B..'] },
  },
};
const largaScritta = (t, k) => [...t].reduce((s, c) => s + (LETTERE[c][0].length + 1) * k, -k);
function scrivi(g, testo, cx, y, k, fx) {
  const x0 = Math.round(cx - largaScritta(testo, k) / 2);
  for (const [bordo, dx, dy] of [[1, 0, k], [1, -1, 0], [1, 1, 0], [1, 0, -1], [1, 0, 1], [0, 0, 0]]) {
    let x = x0;
    for (const c of testo) {
      LETTERE[c].forEach((riga, j) => {
        g.fillStyle = bordo ? fx.bordo : fx.scritta[j];
        for (let i = 0; i < riga.length; i++) if (riga[i] === '#') g.fillRect(x + i * k + dx, y + j * k + dy, k, k);
      });
      x += (LETTERE[c][0].length + 1) * k;
    }
  }
}
// Riempie i pixel entro il raggio R col colore dato da f(distanza, angolo, x, y); null = trasparente
function forma(s, cx, cy, R, f) {
  const y1 = Math.min(s.h - 1, Math.ceil(cy + R)), x1 = Math.min(s.w - 1, Math.ceil(cx + R));
  for (let y = Math.max(0, Math.floor(cy - R)); y <= y1; y++) {
    let da = 0, prima = null;
    for (let x = Math.max(0, Math.floor(cx - R)); x <= x1 + 1; x++) {
      const dx = x - cx, dy = y - cy, q = Math.hypot(dx, dy);
      const c = x <= x1 && q <= R ? f(q, Math.atan2(dy, dx), x, y) : null;
      if (c === prima) continue;
      if (prima) { s.g.fillStyle = prima; s.g.fillRect(da, y, x - da, 1); }
      da = x; prima = c;
    }
  }
}
const retino = (x, y, quanto) => quanto >= 1 || RETINO[(y & 3) * 4 + (x & 3)] + 0.5 < quanto;

function esplodi(s, c) {
  const l = c.livello;
  c.partito = true;
  spruzza(s, c.x, c.y, CRITICO.scintille[0] + CRITICO.scintille[1] * l, c.fx.colori, 90 + 45 * l);
  for (let i = 0; i < CRITICO.pezzi[0] + CRITICO.pezzi[1] * l; i++) {
    const a = caso(0, Math.PI * 2), f = caso(0.4, 1) * (70 + 38 * l);
    s.pezzi.push({ x: c.x, y: c.y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 30, eta: 0, vita: caso(0.5, 1), fx: c.fx, gira: Math.floor(caso(0, 4)), passo: caso(5, 11), k: l > 2 && Math.random() < 0.3 ? 2 : 1 });
  }
  if (!c.el.isConnected) return;
  const colpo = 1.2 + 0.12 * l, a = CRITICO.scossa * l;
  c.el.animate([{ scale: 1, filter: 'brightness(2.2)' }, { scale: colpo, filter: 'brightness(1.5)', offset: 0.25 }, { scale: 1, filter: 'none' }], { duration: 380, easing: 'ease-out' });
  // trema solo il riquadro del tiro, non tutta la pagina
  c.el.closest('.box, #dialog > *')?.animate([[0, 0], [-a, a / 2], [a, -a / 2], [-a / 2, -a / 2], [a / 2, a / 2], [0, 0]].map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: 200 + 40 * l });
}
function disegnaCritico(s, c) {
  const t = c.eta, l = c.livello, fx = c.fx, [R, dR] = CRITICO.stella, [O, dO] = CRITICO.onda, vivo = t / CRITICO.durata;
  const x = Math.round(c.x), y = Math.round(c.y);
  if (vivo >= 1) return;
  if (l >= 3) { // luci dietro il dado
    const L = (O + dO * l) * 1.25;
    forma(s, x, y, L, (q, a, i, j) => (q > 27 && fx.raggi(q, a, t) && retino(i, j, 0.75 * (1 - vivo) * (1.1 - q / L)) ? fx.colori[1] : null));
  }
  // onda d'urto; dal secondo 4 ne parte anche una seconda
  for (const [ritardo, scala, colori] of [[0, 1, fx.colori], ...(l > 1 ? [[0.09, 0.8, fx.seconda]] : [])]) {
    const p = Math.min(1, (t - ritardo) / 0.5);
    if (p <= 0 || p >= 1) continue;
    const r = 20 + (1 - (1 - p) ** 3) * (O + dO * l - 20) * scala, spesso = (3 + l * 1.4) * (1 - p) + 1.2, tono = colori[Math.min(3, Math.floor(p * 4))];
    forma(s, x, y, r * 1.02, (q, a, i, j) => { const qui = r * fx.onda(a, t); return qui && q <= qui && q > qui - spesso && retino(i, j, 1.5 - p) ? tono : null; });
  }
  // scoppio: pieno per un attimo, poi si svuota dal centro
  if (t < 0.32) {
    const cresce = Math.min(1, 0.55 + t * 6), grande = (R + dR * l) * cresce * (fx.ampio || 1), vuoto = t < 0.07 ? 0 : 22 + (t - 0.07) * 4 * (R + dR * l - 14);
    forma(s, x, y, grande, (q, a) => {
      const orlo = grande * fx.orlo(a, 7 + l, c.giro, t);
      if (q > orlo || q < vuoto) return null;
      const f = q / orlo;
      return fx.scoppio[f < 0.6 ? 0 : f < 0.82 ? 1 : f < 0.94 ? 2 : 3];
    });
  }
  // emblema della skin: appare sul dado, cresce e si dissolve lasciando vedere il numero
  const e = (t - 0.05) / 0.5;
  if (e > 0 && e < 1) figura(s.g, fx.emblema, fx.emblema.righe, x, y - Math.round(e * 10), l + (e < 0.15 ? 1 : 2), e < 0.45 ? 1 : 1 - (e - 0.45) / 0.55);
}
// Figura a caratteri centrata in x, y; resta = quanta parte dei pixel si vede ancora, gira = quarti di giro
function figura(g, colori, righe, x, y, k, resta = 1, gira = 0) {
  const h = righe.length, w = righe[0].length, x0 = Math.round(x - w * k / 2), y0 = Math.round(y - h * k / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = colori[gira === 0 ? righe[j][i] : gira === 1 ? righe[w - 1 - i][j] : gira === 2 ? righe[h - 1 - j][w - 1 - i] : righe[i][h - 1 - j]];
    if (c && retino(i, j, resta)) { g.fillStyle = c; g.fillRect(x0 + i * k, y0 + j * k, k, k); }
  }
}
function disegnaScritta(s, c) {
  const l = c.livello, p = c.eta / CRITICO.scritta;
  if (p >= 1 || (p > 0.8 && Math.floor(c.eta * 24) % 2)) return; // alla fine lampeggia e sparisce
  const k = l > 1 ? 3 : 2, balzo = c.eta < 0.07 && largaScritta('CRITICO!', k + 1) < s.w - 6 ? 1 : 0, conta = `×${l === CRITICO.massimo ? c.numero : l}`, kc = Math.min(6, l + 2);
  const alto = 7 * k + (l > 1 ? 7 * kc + 5 : 0), mezzo = largaScritta('CRITICO!', k + balzo) / 2 + 3;
  // sopra i dadi, senza coprire i numeri e senza uscire dallo schermo
  const x = Math.max(mezzo, Math.min(s.w - mezzo, l > 1 ? c.cx : c.x));
  const y = Math.round(Math.max(6, Math.min(s.h - alto - 6, c.cima - alto - 8 - Math.min(1, c.eta * 5) * 5)));
  if (l > 1) scrivi(s.g, conta, x, y - balzo * 3, kc + balzo, c.fx);
  scrivi(s.g, 'CRITICO!', x, y + alto - 7 * k, k + balzo, c.fx);
}
function aggiornaCritici(s, dt) {
  for (const c of s.critici) {
    if (c.el.isConnected) {
      const b = c.el.getBoundingClientRect(), g = c.el.parentElement.getBoundingClientRect();
      c.x = (b.x + b.width / 2) / SCALA; c.y = (b.y + b.height / 2) / SCALA; c.cx = (g.x + g.width / 2) / SCALA; c.cima = (c.livello > 1 ? g.y : b.y) / SCALA;
    }
    c.eta += dt;
    if (c.eta >= 0 && !c.partito) esplodi(s, c);
  }
  s.critici = s.critici.filter((c) => c.eta < CRITICO.scritta);
}

/**
 * Lancia n dadi (due se n < 1) in uno strato sopra la pagina e aspetta ms.
 * Restituisce lo strato: va passato ad atterra(), oppure tolto con remove() se il tiro fallisce.
 */
export async function lancio(n, ms, tinte = []) {
  document.querySelector('.lancio.finito')?.remove(); // un critico ancora in corso lascia il posto al nuovo tiro
  const strato = document.createElement('div');
  strato.className = 'lancio';
  document.body.append(strato);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return strato;
  const w = Math.ceil(innerWidth / SCALA), h = Math.ceil(innerHeight / SCALA), cv = tela(w, h), cella = tela(CELLA, CELLA);
  cv.style.width = w * SCALA + 'px'; cv.style.height = h * SCALA + 'px';
  strato.append(cv);
  const quanti = n > 0 ? n : 2;
  const s = { w, h, g: cv.getContext('2d'), cella, gc: cella.getContext('2d'), schegge: [], dadi: [], critici: [], pezzi: [] };
  for (let i = 0; i < quanti; i++) {
    s.dadi.push({
      x: w * (i + 0.5) / quanti, y: h + 30 + caso(0, 20), z: caso(10, 40),
      vx: caso(-140, 140), vy: -caso(0.75, 1.25) * h, vz: caso(180, 300),
      R: ruota(asseCasuale(), caso(0, 6)), asse: asseCasuale(), giro: caso(13, 19),
      valori: altre(1 + Math.floor(caso(0, 4))), stile: stile(tinte[i] || 'base'), fermo: false, meta: null,
    });
  }
  strato.stato = s;
  let prima = performance.now();
  const passo = (ora) => {
    if (!strato.isConnected) return;
    const dt = Math.min(0.04, Math.max(0, ora - prima) / 1000);
    prima = ora;
    s.dadi.forEach((d) => (d.meta ? plana(s, d, ora) : muovi(s, d, dt)));
    s.schegge.forEach((p) => { p.eta += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; });
    s.schegge = s.schegge.filter((p) => p.eta < p.vita);
    s.pezzi.forEach((p) => { p.eta += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.4 * dt; p.vy += p.fx.scheggia.caduta * dt; });
    s.pezzi = s.pezzi.filter((p) => p.eta < p.vita);
    aggiornaCritici(s, dt);
    if (s.finito && !s.schegge.length && !s.pezzi.length && !s.critici.length) return strato.remove();
    disegna(s);
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  await sleep(ms);
  return strato;
}

/** Ogni dado vola al suo posto dentro `dove` girando fino a mostrare il risultato, poi lascia il posto al dado fermo. */
export async function atterra(strato, dove) {
  const gruppo = dove?.querySelector('.dadi.attesa'), finali = gruppo ? [...gruppo.children] : [], s = strato.stato;
  if (s) {
    s.dadi = s.dadi.slice(0, finali.length);
    await Promise.all(s.dadi.map((d, i) => new Promise((arrivato) => {
      const [asse, angolo] = asseAngolo(per(d.R, trasposta(RIPOSO)));
      d.valori = altre(+finali[i].querySelector('img').alt);
      d.meta = { el: finali[i], da: performance.now() + i * 90, ms: 650, x0: d.x, y0: d.y, z0: d.z, x: d.x, y: d.y, asse, angolo: angolo + Math.PI * 2, arrivato };
    })));
    // i dadi che contano si accendono; ogni 4 che conta è un critico, uno dopo l'altro e sempre più grande
    const quattro = [];
    s.dadi.forEach((d, i) => {
      if (!finali[i].classList.contains('top')) return;
      if (d.valori[0] === 4) quattro.push(finali[i]); else spruzza(s, d.x, d.y, 8, SCINTILLE, 70);
    });
    s.critici = quattro.map((el, i) => ({ el, fx: EFFETTI[attuale], numero: i + 1, livello: Math.min(CRITICO.massimo, i + 1), eta: -i * CRITICO.pausa, giro: Math.random(), x: 0, y: 0, cx: 0, cima: 0, partito: false }));
    s.dadi = []; s.finito = true;
    strato.classList.add('finito'); // restano solo gli effetti: si può già ritirare
  } else strato.remove();
  gruppo?.classList.replace('attesa', 'mostra');
}
