// Mappa illustrata dei dungeon: ogni stanza è una scenetta in pixel art vista dall'alto, nello stile delle mappe dei PDF.
// Il disegno nasce dal testo della stanza (nome, descrizione, sfida): le parole di OGGETTI e FONDI diventano statue,
// bracieri, pozze… così funziona per i dungeon pronti, per quelli generati e per quelli scritti nell'editor.
// Segue anche lo stato: bracieri accesi, tronchi spostati, forzieri aperti, vasi rotti, porte aperte.
// Le stanze stanno su un canvas (1 unità = 1 pixel del disegno) ingrandito dal CSS; mostri ed eroi sono immagini sopra.
import { spriteMostro, spriteEroe } from './sprite.js';

const L = 50, H = 46, M = 3;      // interno di una stanza e spessore dei muri, in unità
const PORTA = 10;                 // larghezza di una porta
const SCALA_MAPPA = 2, SCALA_STANZA = 5; // px dello schermo per unità
const K = '#1a1426';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- colori: un tema per dungeon, scelto dal suo nome (come i PDF, ognuno con il suo colore) ----------
// muro, bordo chiaro del muro, le due piastrelle, buio attorno alle stanze, colore dei simboli
const tema = (muro, luce, a, b, vuoto, segno) => ({ muro, luce, a, b, vuoto, segno });
const TEMI = [
  [/luna|tempesta|ombra|oscurit|buio|spirito|fantasma|maledizion|sventura/, tema('#3b2a5c', '#6a4f9a', '#c9bde0', '#b8aad4', '#1d1530', '#6b3fa0')],
  [/palud|pantano|forest|giungla|albero/, tema('#2f3f2c', '#55704a', '#a9b88a', '#98a878', '#141d16', '#3f7a3a')],
  [/vento|aria|cielo|nuvol/, tema('#2f4468', '#5a7cae', '#c4d4e6', '#b2c4da', '#141d33', '#3a6ab0')],
  [/ghiaccio|neve|gelo/, tema('#33587c', '#6fa0cc', '#d8ecf6', '#c4deee', '#14263a', '#3f8ac8')],
  [/fuoco|fiamm|vulcan|lava/, tema('#4a2020', '#8a3e30', '#cfa08a', '#c08e78', '#200e10', '#b8402a')],
  [/acqua|oceano|lago|mare|nave|fogna|pozzo/, tema('#1f4a50', '#3f7f82', '#b0cfc8', '#9dbfb8', '#0d2226', '#1f7a88')],
  [/sabbia|desert|duna|sole|luce/, tema('#5a3a22', '#94683c', '#e8d2a0', '#dcc28c', '#2a1a10', '#b8742a')],
  [/sogno|illusion/, tema('#5a2850', '#94508a', '#f0cfe0', '#e6bdd4', '#2a1026', '#b0488a')],
  [/morte|teschio|tomba|cript|sepolt/, tema('#34363e', '#5e626e', '#b8b4a8', '#a8a498', '#15161c', '#6a4a7a')],
];
const PIETRA = tema('#44342c', '#735a4a', '#c0a988', '#b19a7a', '#1e1614', '#7a4a24');
const temaDi = (nome = '') => TEMI.find(([re]) => re.test(nome.toLowerCase()))?.[1] || PIETRA;

// ---------- oggetti: ogni carattere è un pixel, il contorno scuro si aggiunge da solo ----------
const COLORI = {
  S: '#d4d4de', s: '#a4a4b4', d: '#6e6e80', e: '#3c3a4c', x: '#1a1426', W: '#c08a50', w: '#9a6236', v: '#6b3f22',
  Y: '#fff0a0', y: '#ffcf4a', o: '#f08a30', r: '#c8323a', R: '#f06a60', m: '#7a1f2c', G: '#8ed06a', g: '#4f9a44', n: '#2f6632',
  B: '#a8e4ff', b: '#4f9ed8', q: '#2a5e94', h: '#ffffff', c: '#efe2c4', C: '#cdb98e', P: '#c79af0', p: '#7d4bb8', t: '#b87848', E: '#6b3fa0',
};
const ARTE = {
  statua: ['..SSSs..', '..SxSx..', '..SSSs..', '...sd...', '.SSSSss.', 'SSSEEsss', 'SsEESsds', 'S.SEEs.s', 's.SSss.d', '..SSss..', '..Ssds..', '.sssddd.', 'SSSSSsss', 'ssssdddd'],
  statua_rotta: ['...S....', '...sd...', '.SSSSss.', 'SSSSSsss', 'SsSxSsds', 'S.SxSs.s', 's.SSxs..', '..SSss..', '..Ssds..', '.sssddd.', 'SSSSSsss', 'ssssdddd'],
  colonna: ['SSSSSsss', 'ssssdddd', '.SSssd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SsSsd..', '.SSssd..', 'SSSSSsss', 'ssssdddd'],
  colonna_storta: ['...SSSSs', '...ssssd', '...SSsd.', '...SsSd.', '..SSsd..', '..SsSd..', '..SsSd..', '.SSsd...', '.SsSd...', '.SsSd...', 'SSsd....', 'SsSd....', 'SSSSSsss', 'ssssdddd'],
  braciere: ['', '', '', '', 'dssssssd', 'deexxeed', '.dssssd.', '..dssd..', '...sd...', '..dssd..', '.dddddd.'],
  braciere_acceso: ['...y....', '..yo.o..', '.oyYyo..', '.oYYYyo.', 'droYYord', 'dorrrrod', '.dssssd.', '..dssd..', '...sd...', '..dssd..', '.dddddd.'],
  candele: ['.y......', '.Y....y.', '.c..y.Y.', '.c..Y.c.', '.c..c.c.', '.C..c.C.', 'cCc.CcCc'],
  vaso: ['.tttt.', '..vv..', '.tWtt.', 'tWtttv', 'tWtttv', '.tttv.', '..vv..'],
  scrigno: ['.wWWWWw.', 'wWWWWWww', 'wwwwwwww', 'yyyxxyyy', 'wWWyyWww', 'wWWWWWww', 'vvvvvvvv'],
  scrigno_aperto: ['.vvvvvv.', 'vxxxxxxv', 'vxxxxxxv', 'yyyyyyyy', 'wWWyyWww', 'wWWWWWww', 'vvvvvvvv'],
  botte: ['..wWWw..', '.wWWWWw.', 'dddddddd', 'wWWWWWww', 'wWWWWWww', 'wWWWWWwv', 'dddddddd', '.wWWwwv.', '..wwvv..'],
  sacco: ['...vv...', '..cCCv..', '...CC...', '..ccCC..', '.cccCCC.', 'ccccCCCv', 'cccCCCCv', '.cCCCCv.'],
  masso: ['..SSs...', '.SSSsss.', 'SSssssdd', 'Ssssssdd', 'sssdsddd', '.dddddd.'],
  sassi: ['.....Ss.', '.Ss..sd.', 'Sssd....', '.dd..Ssd'],
  blocco: ['SSSSSSSs', 'SssssssD', 'SsEEEssd', 'SsEssEsd', 'SsEssEsd', 'SsEEEssd', 'Sssssssd', 'sddddddd'].map((r) => r.replace('D', 'd')),
  leve: ['r...r...', '.s...s..', '.s...s..', '..s.s...', 'eeeeeeee', 'esddddse', 'eeeeeeee'],
  bozzolo: ['...S....', '...S....', '..hSs...', '.hhSSs..', '.hShSs..', 'hhSSSSs.', 'hShSSss.', 'hhSShss.', 'hSSSSss.', '.hShss..', '.hSsss..', '..Sss...'],
  piedistallo: ['SSSSSSss', 'ssssssdd', '.SSssd..', '.SSssd..', '.SSssd..', 'SSSSSsss', 'ssssdddd'],
  fuoco: ['....y...', '..y.oy..', '..oyYo..', '.oyYYyo.', '.oYYYYo.', 'rroYYorr', 'wvWwvWwv', '.vwwvwv.'],
  secchio: ['.ssssss.', 's......s', 'wbBbbBbw', 'WWwwwwwv', 'dddddddd', '.WWwwwv.', '.Wwwwwv.', '..vvvv..'],
  scopa: ['......W.', '.....w..', '.....w..', '....W...', '....w...', '...w....', '.yyy....', 'yyoyy...', 'yoyoy...', 'y.y.y...'],
  arco: ['..WWw...', '.S..Ww..', '.S...Ww.', 'S.....w.', 'S.....w.', 'S.....w.', '.S...Ww.', '.S..Ww..', '..WWw...'],
  tronco: ['..wwwwwwwwwwwwwwwwww....', '.wWWWWWwWWWWWWWWwWWWCCc.', 'wWWwWWWWWWWwWWWWWWWCcwcC', 'wWWWWWWwWWWWWWWwWWWCwcwC', 'wwwwWwwwwwwwwWwwwwwCcwcC', '.vvvvvvvvvvvvvvvvvvvCCc.'],
  letto: ['wwwwwwwwwwwwww', 'whhhhhhhhhhhhw', 'whhhhhhhhhhhhw', 'wSSSSSSSSSSSSw', 'wrrrrrrrrrrrrw', 'wRrrrrrrrrrrrw', 'wRrrrrrrrrrrmw', 'wRrrrrrrrrrrmw', 'wrrrrrrrrrrrmw', 'wmmmmmmmmmmmmw', 'vvvvvvvvvvvvvv'],
  tavolo: ['wWWWWWWWWWWWWWWw', 'WWWWhWWWWWWWoWWW', 'WWWhShWWWWWWWWWW', 'WWWWhWWWWWyWWWWW', 'wwwwwwwwwwwwwwww', 'vv..........vvvv'.replace('vvvv', '..vv'), 'vv............vv', 'vv............vv'],
  sedia: ['ww....', 'ww....', 'wwwwww', 'WWWWWw', 'v....v', 'v....v'],
  libreria: ['wwwwwwwwwwwwwwww', 'wrrbgyyrbbgrpyrw', 'wrrbgyyrbbgrpyrw', 'wrmbgyorbbgrpyrw', 'wwwwwwwwwwwwwwww', 'wgyybrrpgg..bbrw', 'wgyybrrpggx.bbrw', 'wgyybrrpgg.xbbrw', 'wwwwwwwwwwwwwwww', 'wbbrypgg.rrybbgw', 'wbbrypggxrrybbgw', 'vvvvvvvvvvvvvvvv'],
  trono: ['y......y', 'yyyyyyyy', 'ymrrrrmy', 'yrrRrrry', 'yrrrrrry', 'yrrrrrry', 'yyyyyyyy', 'yrRRRRry', 'yrrrrrry', 'yyyyyyyy', 'ov....vo'],
  campana: ['...oo...', '..yyyo..', '.yYyyyo.', '.yYyyyo.', '.yYyyyo.', '.yYyyyo.', 'yYyyyyyo', 'oooooooo', '...vv...'],
  albero: ['....ggGg....', '..gGGgggg...', '.gGGgggGgn..', 'gGGggGGggnn.', 'gggggGggggnn', 'ggGggggggnnn', '.gggngggnnn.', '..nnngnnn...', '....wWv.....', '....wWv.....', '....wWv.....', '...wwWvv....'],
  cespuglio: ['...gG...', '.gGGggg.', 'gGgggGgn', 'ggggGggn', 'gGgggnnn', '.gnnnnn.'],
  funghi: ['..rrr...', '.rhrrr..', 'rrrrhrr.', '..cc..rr', '..cc.rhr', '..cC..c.', '..cC..c.'],
  cristallo: ['...B....', '..hBb...', '..hBb.B.', '..hBbhBb', 'B.hBbhBb', 'BbhBbhBq', 'BbhBqhBq', 'bqbbqbqq'],
  gabbia: ['...ss...', '.ssssss.', 'sdssdssd', 's.s..s.s', 's.s..s.s', 's.s..s.s', 's.s..s.s', 's.s..s.s', 'ssssssss', 'dddddddd'],
  lapide: ['..SSSs..', '.SSSSss.', 'SSSssssd', 'SsExxEsd', 'SSssssdd', 'SsxxxsSd', 'SSssssdd', 'SSssssdd', 'gGsssdgg'],
  sarcofago: ['.SSSSSSSSs.', 'SssssssssdS', 'SsyyyyyyysS', 'Ssybbbbbysd', 'SsyyxyxyysS', 'Ssybbbbbysd', 'SsyyyyyyysS', 'Sssssssssdd', '.ddddddddd.'],
  armatura: ['...r....', '..SSss..', '..Sxxs..', '..SSss..', '.SSSSss.', 'SsSSssds', 'SsSyysds', 's.SSss.s', '..Ssss..', '..S..s..', '..S..s..', '.dd..dd.'],
  calderone: ['..G..G..', '.G.G....', 'eeeeeeee', 'egGggGge', 'eeeeeeee', 'eseeeeee', 'eseeeeee', '.eeeeee.', '.o.ro.o.'],
  fontana: ['......BB......', '.....BhB......', '....B.B.B.....', '......SS......', '......Ss......', '..SSSSSsssss..', '.SbbBbbbbBbbs.', 'SbBbbbBbbbbbbs', 'SbbbbBbbbBbbbd', 'SSbbbbbbbbbbsd', '.SSSSSssssssd.', '..dddddddddd..'],
  pozzo: ['..ssssssss..', '.sSSSSSSsss.', 'sSSqqqqqqssd', 'sSqbbqbbqqsd', 'sSqqbbqqbqsd', 'sSSqqqqqqssd', 'SsSSSSSssssd', 'SSdSSsdSsdsd', '.sssddsssdd.'],
  clessidra: ['wwwwwwww', '.BccccB.', '.BBccBB.', '..BccB..', '...BB...', '..B.cB..', '.BB.cBB.', '.BccccB.', 'wwwwwwww'],
  ossa: ['hh....hh', '.hS..Sh.', '..hSSh..', '.hhSShh.', 'hh.hS.hh', '..hxxh..', '..hShS..'],
  ceste: ['.WwWwWw.', 'WwWwWwWv', 'wWwWwWwv', 'WwWwWwWv', '.vwvwvv.'],
  incudine: ['ssssssss', '.SSssdd.', '...sd...', '..ssdd..', '.vvvvvv.', '.wwwwwv.'],
  cenere: ['...d....', '..dsdd..', '.dssded.', 'ddsdsded'],
  timone: ['...w....', '.w.w.w..', '..WWW...', '.W.w.W..', 'wwwyWww.', '.W.w.W..', '..WWW...', '.w.w.w..', '...w....'],
  cannone: ['.eeee.....', 'eeseeeeeee', 'esseeeeexx', 'eeeeeeeeee', '.wwwwww...', 'vWv..vWv..'],
  ancora: ['...ss...', '..s..s..', '...ss...', '.ssssss.', '...ss...', 's..ss..s', 'ss.ss.ss', '.ssssss.', '...ss...'],
};

const cacheArte = new Map();
// prepara l'oggetto su un piccolo canvas, con il contorno attorno
function arte(nome, segno) {
  const id = nome + segno;
  if (cacheArte.has(id)) return cacheArte.get(id);
  const righe = ARTE[nome], w = Math.max(...righe.map((r) => r.length)), h = righe.length;
  const el = document.createElement('canvas');
  el.width = w + 2; el.height = h + 2;
  const g = el.getContext('2d'), pieno = (x, y) => righe[y]?.[x] && righe[y][x] !== '.';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const c = pieno(x, y) ? (righe[y][x] === 'E' ? segno : COLORI[righe[y][x]]) : [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => pieno(x + a, y + b)) ? K : null;
    if (c) { g.fillStyle = c; g.fillRect(x + 1, y + 1, 1, 1); }
  }
  cacheArte.set(id, el);
  return el;
}

// numeri casuali ma sempre uguali per la stessa stanza
function dado(testo) {
  let n = 2166136261;
  for (const c of testo) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (max) => { n = Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((n ^ (n >>> 13)) >>> 0) % max; };
}

// ---------- pennelli ----------
const rett = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function ovale(g, cx, cy, rx, ry, c) {
  g.fillStyle = c;
  for (let y = Math.ceil(-ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5))))); g.fillRect(cx - w, cy + y, 2 * w + 1, 1); }
}
function anello(g, cx, cy, r, c, spesso = 1.2) {
  g.fillStyle = c;
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) if (Math.abs(Math.hypot(x, y) - r) < spesso / 2 + 0.1) g.fillRect(cx + x, cy + y, 1, 1);
}
function linea(g, x0, y0, x1, y1, c, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
}
function onde(g, x, y, w, h, r, base, chiaro, scuro) {
  rett(g, x, y, w, h, base);
  for (let j = 2; j < h - 1; j += 4) for (let i = r(6); i < w - 4; i += 8 + r(5)) { rett(g, x + i, y + j, 4, 1, chiaro); rett(g, x + i + 1, y + j + 1, 4, 1, scuro); }
}
const PALUDE = ['#4a7050', '#7aa06a', '#365840'], ACQUA = ['#3f86b0', '#8accec', '#2e6a94'], NERA = ['#1c2c3e', '#3a5670', '#121c2a'], LAVA = ['#d8501c', '#ffcf4a', '#a02c18'];

// ---------- pavimenti ----------
function piastrelle(g, a, b, q = 5) { for (let y = 0; y < H; y += q) for (let x = 0; x < L; x += q) rett(g, x, y, Math.min(q, L - x), Math.min(q, H - y), (x / q + y / q) % 2 ? b : a); }
function assi(g, r) {
  rett(g, 0, 0, L, H, '#a87a4c');
  for (let x = 0; x < L; x += 5) {
    rett(g, x, 0, 5, H, ['#a87a4c', '#9e7044', '#b08254'][r(3)]);
    rett(g, x + 4, 0, 1, H, '#7a5030');
    for (let y = r(14); y < H; y += 14 + r(6)) rett(g, x, y, 4, 1, '#7a5030');
  }
}
function macchie(g, r, n, colori, rmax = 7) { for (let i = 0; i < n; i++) ovale(g, r(L), r(H), 3 + r(rmax), 2 + r(rmax - 3), colori[r(colori.length)]); }

// parole → pavimento o grande scena che occupa la stanza. ctx: { g, r, s, f, fatto (sfida risolta), t (tema), lati }
const FONDI = [
  [/passerella|pontile|ponte di/, ({ g, r, lati }) => {
    onde(g, 0, 0, L, H, r, ...NERA);
    // rive agli ingressi, poi la passerella con le assi che mancano
    const asse = (x, y, w, h, manca) => { if (manca) return; rett(g, x, y, w, h, '#a8703c'); rett(g, x, y, w > h ? w : 1, w > h ? 1 : h, '#cf9a5c'); rett(g, x + w - 1, y + h - 1, 1, 1, K); };
    rett(g, 30, 0, 20, 13, '#6f6a4c'); rett(g, 30, 12, 20, 1, '#4c4834'); rett(g, 31, 1, 18, 1, '#8c8660');
    linea(g, 0, 18, 49, 18, '#5a3a22'); linea(g, 0, 28, 49, 28, '#5a3a22');
    for (let x = 0; x < L; x += 4) asse(x, 18, 3, 10, x > 6 && x < 42 && r(5) < 2);
    if (lati.n || lati.s) for (let y = lati.n ? 0 : 29; y < (lati.s ? H : 18); y += 4) asse(20, y, 10, 3, false);
  }],
  [/ninfe[ea]|isolotto|palude dentro/, ({ g, r }) => {
    onde(g, 0, 0, L, H, r, ...PALUDE);
    for (const [x, y] of [[7, 9], [42, 8], [6, 36], [43, 37], [16, 41]]) { ovale(g, x, y, 5, 4, '#2f6632'); ovale(g, x, y - 1, 5, 3, '#6fb04a'); linea(g, x, y - 1, x + 4, y - 3, '#4a7050'); if (r(2)) { rett(g, x - 2, y - 2, 2, 2, '#ffb0d0'); rett(g, x - 2, y - 2, 1, 1, '#ffffff'); } }
    ovale(g, 25, 24, 16, 11, '#4a3424'); ovale(g, 25, 23, 15, 10, '#7a5a3a'); ovale(g, 23, 21, 9, 5, '#94704a');
    rett(g, 20, 32, 10, 14, '#7a5a3a');
  }],
  [/allagat|l'acqua arriva|acqua alta|stagno|laghetto|sommers/, ({ g, r, fatto, t }) => {
    if (fatto) { macchie(g, r, 5, ['#7ab4cc'], 5); } else onde(g, 0, 0, L, H, r, ...ACQUA);
    rett(g, 38, 36, 9, 7, '#3c3a4c'); for (let i = 0; i < 4; i++) rett(g, 39 + i * 2, 37, 1, 5, fatto ? '#8a90b8' : '#5a86a4');
    if (!fatto) for (const [x, y] of [[5, 7], [38, 10], [9, 36]]) { rett(g, x, y, 6, 3, t.a); rett(g, x, y + 3, 6, 1, '#2e6a94'); }
  }],
  [/\blava\b|magma/, ({ g, r }) => { onde(g, 0, 14, 17, 32, r, ...LAVA); onde(g, 33, 0, 17, 17, r, ...LAVA); }],
  [/fossa|voragine|baratro|burrone|precipizi|crepaccio/, ({ g, r, testo }) => {
    for (let x = 0; x < L; x++) { const a = 17 - r(2), b = 29 + r(2); rett(g, x, a, 1, b - a, '#0c0a14'); rett(g, x, a, 1, 2, '#4a4058'); }
    rett(g, 0, 17, 5, 12, '#8a7f96'); rett(g, 45, 17, 5, 12, '#8a7f96');
    if (/piattaform|pilastr/.test(testo)) for (const [x, y] of [[10, 21], [21, 18], [21, 25], [33, 22]]) { rett(g, x, y, 8, 5, K); rett(g, x, y - 1, 8, 5, '#a4a4b4'); rett(g, x, y - 1, 8, 1, '#d4d4de'); }
  }],
  [/balconata|balcone|terrazza|sul vuoto/, ({ g, r }) => {
    rett(g, 0, 0, L, 13, '#6f9fd0'); rett(g, 0, 0, L, 5, '#5686bc');
    for (const [x, y] of [[8, 5], [24, 8], [41, 4]]) { ovale(g, x, y, 5, 2, '#e8f2fc'); ovale(g, x - 1, y - 1, 3, 2, '#ffffff'); }
    rett(g, 0, 11, L, 1, '#d4d4de'); rett(g, 0, 12, L, 1, K); rett(g, 0, 16, L, 1, '#6e6e80');
    for (let x = 1; x < L; x += 5) { rett(g, x, 12, 2, 4, '#a4a4b4'); rett(g, x + 2, 12, 1, 4, K); }
    if (r(2)) rett(g, 20, 30, 1, 1, K);
  }],
  [/solo cielo|cielo nero|a cielo aperto|il tetto è/, ({ g, r }) => {
    rett(g, 0, 0, L, H, '#10142c');
    for (let i = 0; i < 26; i++) rett(g, r(L), r(H), 1, 1, ['#ffffff', '#5f6ab0', '#a8b4e8'][r(3)]);
    for (let y = 5; y < H; y++) { const a = 4 + r(2), b = 4 + r(2); rett(g, a, y, L - a - b, 1, (y % 6) < 5 ? '#8c94ac' : '#6c748e'); }
    for (let y = 5; y < H; y += 6) for (let x = 8 + (y % 4); x < 44; x += 9) rett(g, x, y, 1, 5, '#6c748e');
    rett(g, 20, 0, 10, 6, '#8c94ac'); rett(g, 0, 18, 6, 10, '#8c94ac'); rett(g, 44, 18, 6, 10, '#8c94ac');
  }],
  [/scala a chiocciola|scala senza ringhiera/, ({ g, r }) => {
    ovale(g, 25, 23, 20, 20, '#121a30'); for (let i = 0; i < 6; i++) rett(g, 10 + r(28), 8 + r(28), 1, 1, '#5f6ab0');
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2 + 1.6, c = i < 17 ? ['#c4cad8', '#a4acc0'][i % 2] : ['#6e7690', '#5c6480'][i % 2]; // gli ultimi scalini sono sbarrati
      for (let q = 7; q < 20; q++) for (let z = 0; z < 0.26; z += 0.03) rett(g, Math.round(25 + Math.cos(a + z) * q), Math.round(23 + Math.sin(a + z) * q), 1, 1, z > 0.22 ? K : c);
    }
    ovale(g, 25, 23, 6, 6, K); ovale(g, 25, 23, 5, 5, '#d4d4de'); ovale(g, 24, 22, 3, 3, '#ffffff');
    for (const [x, y] of [[4, 5], [41, 38]]) { linea(g, x, y, x + 6, y, '#ffffff'); linea(g, x + 4, y - 2, x + 6, y, '#ffffff'); linea(g, x + 4, y + 2, x + 6, y, '#ffffff'); }
  }],
  [/pozza (?!d'acqua)|melma|slime.*pozza/, ({ g, r }) => {
    ovale(g, 25, 24, 19, 13, '#2f6632'); ovale(g, 25, 23, 18, 12, '#5aa83e'); ovale(g, 22, 20, 11, 6, '#8ed06a');
    for (let i = 0; i < 9; i++) { const x = 12 + r(26), y = 16 + r(15); anello(g, x, y, 1 + r(2), '#d0f4a0'); }
  }],
];
// parole → piccole cose a terra, sotto gli oggetti
const DETTAGLI = [
  [/(?<!muro.*)\bfang/, ({ g, r }) => { macchie(g, r, 9, ['#7a5a3a', '#8c6a46', '#6a4c30']); macchie(g, r, 4, ['#a8845a'], 5); }],
  [/sabbia|duna/, ({ g, r }) => { macchie(g, r, 6, ['#e6c88a', '#d8b46c']); }],
  [/neve|ghiaccio|gelat/, ({ g, r }) => { macchie(g, r, 6, ['#ecf8ff', '#cfe8f8']); }],
  [/\berba\b|prato/, ({ g, r }) => { macchie(g, r, 7, ['#7fb85a', '#6aa64a']); }],
  [/scacchi/, ({ g, r }) => { piastrelle(g, '#e8e2d4', '#4a4458', 5); for (let i = 0; i < 4; i++) { const x = 4 + r(40), y = 4 + r(36); linea(g, x, y, x + 3, y + 2, '#a4522e'); linea(g, x + 3, y + 2, x + 2, y + 5, '#a4522e'); } }],
  [/tappeto/, ({ g, r, testo }) => {
    rett(g, 13, 6, 24, 34, K); rett(g, 14, 7, 22, 32, '#a8283a'); rett(g, 16, 9, 18, 28, '#ffcf4a'); rett(g, 17, 10, 16, 26, '#8c1f30');
    for (let y = 14; y < 34; y += 6) { ovale(g, 25, y, 3, 2, '#c8464a'); }
    if (/tarm|consum|strapp|buc/.test(testo)) for (let i = 0; i < 6; i++) ovale(g, 15 + r(20), 8 + r(30), 1 + r(2), 1 + r(2), '#5c4a52');
  }],
  [/luna piena|luna disegnata/, ({ g }) => { ovale(g, 25, 23, 10, 10, '#f4f0ff'); ovale(g, 25, 23, 8, 8, '#ddd4f0'); ovale(g, 22, 20, 2, 2, '#c4b8e0'); ovale(g, 28, 26, 2, 1, '#c4b8e0'); ovale(g, 27, 18, 1, 1, '#c4b8e0'); }],
  [/cerchi[o]? magic|pentacolo|runa|rune/, ({ g, t }) => { anello(g, 25, 23, 12, t.segno, 2); anello(g, 25, 23, 8, t.segno); linea(g, 25, 15, 18, 27, t.segno); linea(g, 25, 15, 32, 27, t.segno); linea(g, 18, 27, 32, 27, t.segno); }],
  [/cerchi luminosi|portal/, ({ g, quanto }) => {
    for (const [i, [x, y]] of [[6, 9], [43, 9], [6, 36], [43, 36]].entries()) { const c = ['#4fd1ff', '#ff8ad0', '#8ef06a', '#ffcf4a'][i]; ovale(g, x, y, 5, 5, i < quanto * 4 ? c : '#5a4a80'); ovale(g, x, y, 4, 4, '#2a2048'); anello(g, x, y, 2, c); rett(g, x, y, 1, 1, '#ffffff'); }
  }],
  [/gocce|umid|pozzangher/, ({ g, r }) => { for (const [x, y] of [[10, 38], [39, 12]]) { ovale(g, x, y, 5 + r(3), 3, '#5a9ac0'); ovale(g, x - 1, y - 1, 3, 1, '#a8e4ff'); rett(g, x, y - 8, 1, 3, '#a8e4ff'); } }],
  [/foglie/, ({ g, r }) => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, q = 11 + r(6); const x = Math.round(25 + Math.cos(a) * q), y = Math.round(23 + Math.sin(a) * q * 0.8); rett(g, x, y, 2, 1, ['#c8702c', '#a8522a', '#d8a03a'][r(3)]); rett(g, x + 1, y + 1, 1, 1, '#7a3f22'); } }],
  [/segno sul pavimento/, ({ g }) => { linea(g, 6, 40, 14, 42, '#8a7f96'); linea(g, 6, 41, 14, 43, '#8a7f96'); }],
];

// ---------- cose appese ai muri (in alto) o in tutta la stanza, sopra al pavimento ----------
const torcia = (g, x, y, accesa) => { rett(g, x, y + 4, 3, 5, K); rett(g, x + 1, y + 4, 1, 4, '#9a6236'); if (accesa) { rett(g, x, y + 1, 3, 3, '#f08a30'); rett(g, x + 1, y, 1, 3, '#fff0a0'); } else rett(g, x, y + 2, 3, 2, '#3c3a4c'); };
const MURI = [
  [/specchi/, ({ g, fatto, quanto, testo, lati }) => {
    for (const [i, x] of [3, 13, 31, 41].entries()) {
      ovale(g, x + 2, 7, 4, 6, K); ovale(g, x + 2, 7, 3, 5, '#ffcf4a'); const girato = /girat/.test(testo) && i % 2 && i / 4 >= quanto;
      ovale(g, x + 2, 7, 2, 4, girato ? '#7a4a24' : '#a8e4ff'); if (!girato) linea(g, x + 1, 8, x + 3, 4, '#ffffff');
    }
    if (/raggio/.test(testo) && fatto && lati.n !== undefined) for (let y = 0; y < 22; y++) rett(g, 23, y, 4, 1, y % 2 ? '#ffffff' : '#f0ecff');
  }, 13],
  [/raggio di luna|raggio di luce/, ({ g }) => { g.globalAlpha = 0.55; for (let y = 0; y < 30; y++) rett(g, Math.round(35 - y * 0.45), y, 6, 1, '#f4f0ff'); g.globalAlpha = 1; ovale(g, 24, 30, 6, 3, '#ffffff'); }],
  [/torce|torcia|fiaccol/, ({ g, testo }) => { const spente = /spent/.test(testo.match(/[^.]*(torc|fiaccol)[^.]*/)?.[0] || ''); for (const x of [4, 14, 33, 43]) torcia(g, x, 0, !spente); }, 9],
  [/pelli|stoffe|arazz|bandier|stendard/, ({ g, testo }) => { const pelle = /pelli/.test(testo); linea(g, 1, 1, 18, 1, '#6b3f22'); linea(g, 31, 1, 48, 1, '#6b3f22'); for (const [i, x] of [2, 11, 32, 41].entries()) { rett(g, x, 1, 7, 10, K); rett(g, x + 1, 1, 5, 9, pelle ? ['#b87848', '#cdb98e'][i % 2] : '#a8283a'); rett(g, x + 2, 3, 2, 4, pelle ? '#8a5230' : '#ffcf4a'); rett(g, x + 3, 9, 1, 2, K); } }, 11],
  [/finestr|vetrat/, ({ g }) => { for (const x of [6, 36]) { rett(g, x, 0, 8, 9, K); rett(g, x + 1, 0, 6, 8, '#8accec'); rett(g, x + 4, 0, 1, 8, K); rett(g, x + 1, 4, 6, 1, K); rett(g, x + 1, 1, 2, 2, '#ffffff'); } }, 9],
  [/quadr[oi]\b|ritratt|dipint/, ({ g }) => { for (const [x, c] of [[4, '#4f9a44'], [36, '#7d4bb8']]) { rett(g, x, 1, 11, 8, K); rett(g, x + 1, 2, 9, 6, '#ffcf4a'); rett(g, x + 2, 3, 7, 4, '#a8e4ff'); rett(g, x + 2, 5, 7, 2, c); } }, 9],
  [/grata|inferriat|sbarre/, ({ g, fatto, ogg, t }) => { rett(g, 0, 0, 19, 14, '#3c3a4c'); if (ogg.has('arco')) g.drawImage(arte('arco', t.segno), 6, 2); if (!fatto) { for (let x = 1; x < 19; x += 4) { rett(g, x, 0, 1, 14, '#d4d4de'); rett(g, x + 1, 0, 1, 14, K); } rett(g, 0, 3, 19, 1, '#a4a4b4'); rett(g, 0, 13, 19, 1, '#a4a4b4'); } }],
  [/catene/, ({ g }) => { for (const x of [5, 15, 34, 44]) for (let y = 0; y < 10; y += 3) { rett(g, x, y, 2, 2, '#6e6e80'); rett(g, x, y + 2, 1, 1, '#d4d4de'); } }, 10],
  [/muschio/, ({ g, r }) => { for (let x = 0; x < L; x += 2) if (r(3)) { const h = 1 + r(4); rett(g, x, 0, 2, h, '#4f9a44'); rett(g, x, 0, 1, Math.max(1, h - 2), '#8ed06a'); if (r(2)) rett(g, x, H - 1 - r(2), 2, 3, '#4f9a44'); } for (let y = 0; y < H; y += 2) if (r(2)) { rett(g, 0, y, 1 + r(2), 2, '#4f9a44'); rett(g, L - 1 - r(2), y, 3, 2, '#3f8038'); } }],
  [/radici/, ({ g, r }) => { for (const x of [2, 8, 14, 33, 39, 46]) { let q = x; const h = 8 + r(8); for (let y = 0; y < h; y++) { if (!r(3)) q += r(2) ? 1 : -1; rett(g, q - 1, y, y < h - 4 ? 4 : 3, 1, K); rett(g, q, y, y < h - 4 ? 2 : 1, 1, y % 3 ? '#8a5a34' : '#b07c4c'); } } }, 6],
  [/travi/, ({ g }) => { for (const y of [6, 34]) { rett(g, 0, y, L, 5, K); rett(g, 0, y + 1, L, 3, '#8a5a34'); rett(g, 0, y + 1, L, 1, '#b88450'); for (let x = 5; x < L; x += 11) rett(g, x, y + 2, 4, 1, '#6b3f22'); } }],
  [/ragnatel/, ({ g }) => { g.globalAlpha = 0.9; for (const [x, y, sx, sy] of [[0, 0, 1, 1], [L - 1, 0, -1, 1], [0, H - 1, 1, -1], [L - 1, H - 1, -1, -1]]) { const p = (a, b, c, d) => linea(g, x + a * sx, y + b * sy, x + c * sx, y + d * sy, '#f4f0ff'); p(1, 1, 10, 10); p(1, 0, 13, 3); p(0, 1, 3, 13); p(6, 1, 5, 5); p(5, 5, 1, 6); p(11, 3, 9, 8); p(8, 9, 3, 11); } g.globalAlpha = 1; }],
  [/crep[ae]/, ({ g, testo, r }) => {
    // la crepa sta sul muro nominato nel testo: lo stesso indizio che leggono i giocatori
    const m = testo.match(/muro a (nord|sud|est|ovest)[^.]*crep|crep[^.]*muro a (nord|sud|est|ovest)/), lato = m?.[1] || m?.[2];
    if (!lato) return;
    const oriz = lato === 'nord' || lato === 'sud'; let q = oriz ? 20 : 18;
    for (let i = 0; i < 11; i++) { const o = i % 2 + r(2); oriz ? rett(g, q + i, lato === 'nord' ? o : H - 2 - o, 1, 2, K) : rett(g, lato === 'ovest' ? o : L - 2 - o, q + i, 2, 1, K); }
  }],
  [/lucciol/, ({ g, r, quanto }) => { for (let i = 0; i < 12; i++) { const x = 3 + r(43), y = 2 + r(38); if (i < quanto * 12) { ovale(g, x, y, 2, 2, '#c8f06a'); rett(g, x, y, 1, 1, '#ffffff'); } else rett(g, x, y, 2, 1, '#9ab05a'); } }],
];

// ---------- oggetti con un posto: parola, disegno, quanti se il testo non lo dice, dove ----------
// dove: 'angoli' (uno per angolo), 'porta' (ai lati della porta a nord), 'mezzo' (al centro), altrimenti il primo posto libero
const OGGETTI = [
  [/colonn[ae]/, 'colonna', 4, 'angoli'], [/bracier[ie]/, 'braciere', 4, 'angoli'], [/bozzol/, 'bozzolo', 4, 'angoli'],
  [/stalagmit|cristall/, 'cristallo', 2], [/statu[ae]/, 'statua', 1, 'porta'], [/armatur/, 'armatura', 2, 'porta'],
  [/tronco/, 'tronco', 1, 'blocco'], [/massi\b|macigni|frana/, 'masso', 5, 'blocco'], [/blocchi/, 'blocco', 4],
  [/girandol|pale di legno|grandi pale/, 'pala', 2], [/nido/, 'nido', 1, 'mezzo'], [/altare|lapide grande/, 'altare', 1, 'mezzo'],
  [/lev[ae]\b/, 'leve', 2], [/bott[ei]\b|baril/, 'botte', 2], [/sacch|sacco\b/, 'sacco', 2], [/scop[ae]\b/, 'scopa', 1], [/secchi/, 'secchio', 1],
  [/fuoco acceso|falò|un fuoco|focolare|camino/, 'fuoco', 1], [/piedistall/, 'piedistallo', 1], [/candel|di cera/, 'candele', 1],
  [/lett[oi]\b|giacigli/, 'letto', 1], [/tavol[oi]\b|banc(o|one)\b/, 'tavolo', 1], [/sedi[ae]\b|sgabell/, 'sedia', 2], [/libreri|libri|scaffal/, 'libreria', 1],
  [/trono/, 'trono', 1], [/campan[ae]\b/, 'campana', 1], [/alber[oi]\b/, 'albero', 1], [/cespugli|piante|rampicant/, 'cespuglio', 2], [/fungh|fungo/, 'funghi', 2],
  [/gabbi/, 'gabbia', 1], [/lapid|tomb[ae]\b/, 'lapide', 2], [/sarcofag/, 'sarcofago', 1], [/calderon|pentol/, 'calderone', 1], [/fontan/, 'fontana', 1],
  [/pozzo/, 'pozzo', 1], [/clessidr/, 'clessidra', 1], [/\bossa\b|ossicin/, 'ossa', 2], [/cest[ei]\b|cassett|casse\b|cassa\b/, 'ceste', 1], [/incudin/, 'incudine', 1],
  [/cenere/, 'cenere', 1], [/timone/, 'timone', 1], [/cannon/, 'cannone', 2], [/\bancora\b(?= (di|arrug|enorme|appes))/, 'ancora', 1],
];
for (const o of OGGETTI) o[0] = new RegExp(`\\b(?:${o[0].source})`); // solo a inizio parola: "saltare" non è un altare
const NUMERI = { un: 1, una: 1, uno: 1, "un'": 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };

// posti per gli oggetti: ogni angolo si divide in due mezzi posti larghi 10; le corsie delle porte restano libere
const META = [[0, 0], [10, 0], [30, 0], [40, 0], [0, 28], [10, 28], [30, 28], [40, 28]];
const ANGOLI = [0, 3, 4, 7], ORDINE = [2, 5, 6, 1, 3, 4, 7, 0];

function pala(g, x, y, giusta) {
  const cx = x + 9, cy = y + 9;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + (giusta ? 0.35 : -0.35), b = a + (giusta ? 0.5 : -0.5);
    for (let q = 2; q < 9; q += 0.5) { linea(g, Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), Math.round(cx + Math.cos(b) * q), Math.round(cy + Math.sin(b) * q), q > 7.6 ? K : '#c08a50'); }
    linea(g, cx, cy, Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 8), '#6b3f22');
  }
  ovale(g, cx, cy, 2, 2, K); rett(g, cx - 1, cy - 1, 2, 2, giusta ? '#8ef06a' : '#ffcf4a');
}

function nido(g, r) {
  ovale(g, 25, 23, 17, 13, K); ovale(g, 25, 23, 16, 12, '#7a5030'); ovale(g, 25, 23, 10, 7, '#3a2418');
  for (let i = 0; i < 46; i++) { const a = r(628) / 100, q = 11 + r(5), x = Math.round(25 + Math.cos(a) * q), y = Math.round(23 + Math.sin(a) * q * 0.75); linea(g, x, y, x + r(7) - 3, y + r(5) - 2, i % 7 ? ['#a87a4c', '#5a3820', '#c49a64'][r(3)] : '#d4d4de'); }
}
function altare(g, t) {
  rett(g, 13, 28, 24, 13, K); rett(g, 14, 29, 22, 7, '#d4d4de'); rett(g, 14, 36, 22, 4, '#8a8a9c'); rett(g, 15, 30, 20, 1, '#ffffff');
  ovale(g, 25, 32, 3, 2, t.segno); ovale(g, 26, 32, 2, 1, '#d4d4de'); for (const x of [16, 33]) rett(g, x, 32, 2, 2, '#a4a4b4');
}

// ---------- una stanza ----------
// lati: { n, s, e, o } con la porta di quel lato (o niente); disegna l'interno a partire da 0,0
function disegnaStanza(g, k, s, t, lati) {
  const f = s.sfida, boss = f?.tipo === 'boss', r = dado(k + s.nome);
  const fatto = !!(f && (f.risolta || (f.tipo !== 'enigma' && s.libera)));
  const quanto = !f || f.tipo !== 'enigma' ? 0 : fatto ? 1 : (f.progresso || 0) / f.serve;
  // "L'ingresso: Caverna del Lago." e "Tana di Golem del Lago" portano il nome del dungeon, non quello che c'è nella stanza
  const frasi = [...(s.punti || []).filter((p) => !/^l'ingresso:/i.test(p)), f?.testo || '', boss ? '' : s.nome].filter(Boolean)
    .map((x) => x.toLowerCase().replace(/’/g, "'").replace(/\bcome (?:(?:un|una|uno|dei|delle|degli|la|il|le|i|gli) |un')?[\wàèéìòù]+/g, '')); // "ninfee grandi come tavoli" non sono tavoli
  const testo = frasi.join('. ');
  const c = { g, r, s, f, fatto, quanto, t, lati, testo, ogg: new Set() };
  if (/\barco\b.*(appes|grata|chiodo)/.test(testo)) c.ogg.add('arco');

  if (t.legno || /pavimento di (legno|assi)|parquet/.test(testo)) assi(g, r); else piastrelle(g, t.a, t.b);
  for (let i = 0; i < 5; i++) { const x = r(L - 4), y = r(H - 4); g.globalAlpha = 0.25; rett(g, x, y, 1 + r(3), 1, K); g.globalAlpha = 1; } // graffi
  rett(g, 0, 0, L, 2, 'rgba(26,20,38,.28)'); rett(g, 0, 0, 1, H, 'rgba(26,20,38,.16)'); // ombra dei muri
  for (const [re, fn] of DETTAGLI) if (re.test(testo)) fn(c);
  const fondo = FONDI.find(([re]) => re.test(testo));
  fondo?.[1](c);
  let alto = 0; // spazio in alto occupato dalle cose appese
  for (const [re, fn, h = 0] of MURI) if (re.test(testo)) { fn(c); alto = Math.max(alto, h); }
  if (boss && !fondo && !/nido|altare|lapide grande|tappeto|cerchi/.test(testo)) { anello(g, 25, 20, 17, t.segno, 2); anello(g, 25, 20, 13, t.segno); }

  // oggetti
  const liberi = new Set(META.keys());
  if (/grata|inferriat|sbarre/.test(testo)) { liberi.delete(0); liberi.delete(1); }
  if (/cerchi luminosi|portal/.test(testo)) ANGOLI.forEach((i) => liberi.delete(i));
  const metti = (nome, i, dx = 0) => { const im = arte(nome, t.segno), [x, y] = META[i], w = im.width > 10 ? 20 : 10; const yy = y ? y + Math.max(0, 17 - im.height) : Math.max(im.height > 12 ? 0 : 2, Math.min(alto, 18 - im.height)); g.fillStyle = 'rgba(26,20,38,.3)'; g.fillRect(x + dx + 1, yy + im.height - 1, im.width - 1, 2); g.drawImage(im, x + dx + Math.floor((w - im.width) / 2), yy); };
  const trovati = [];
  for (const [re, nome, n, dove] of OGGETTI) {
    const frase = frasi.find((x) => re.test(x));
    if (!frase) continue;
    const m = frase.match(new RegExp(`(?:^|[\\s(])(un'|uno?|una|due|tre|quattro|cinque|sei|[2-6])\\s*(?:[\\wàèéìòù]+\\s+){0,2}?(?:${re.source})`));
    const parola = frase.match(re)[0];
    trovati.push({ nome, dove, quanti: m ? NUMERI[m[1]] : /(o|a)$/.test(parola) && n < 3 ? 1 : n, frase });
  }
  const scrigno = s.forziere || (/scrign|forzier/.test(testo) ? 'chiuso' : null);
  for (const o of trovati.filter((x) => x.dove === 'angoli')) {
    ANGOLI.slice(0, o.quanti).forEach((i, j) => {
      const nome = o.nome === 'braciere' ? (j < Math.round(quanto * o.quanti) || (!f && !/spent/.test(o.frase)) ? 'braciere_acceso' : 'braciere')
        : o.nome === 'colonna' && j === 2 && /stort|inclinat/.test(testo) && !fatto ? 'colonna_storta' : o.nome;
      if (nome === 'braciere_acceso') { const [x, y] = META[i]; g.globalAlpha = 0.35; ovale(g, x + 5, y + 9, 10, 9, '#ffcf4a'); g.globalAlpha = 1; }
      metti(nome, i); liberi.delete(i);
    });
  }
  for (const o of trovati.filter((x) => x.dove === 'mezzo')) o.nome === 'nido' ? nido(g, r) : altare(g, t);
  for (const o of trovati.filter((x) => x.dove === 'blocco')) {
    // chiude il passaggio nominato nel testo (nord se non lo dice); superata la sfida, finisce da parte
    if (o.nome === 'tronco') { const im = arte('tronco', t.segno); fatto ? g.drawImage(im, 0, 34) : g.drawImage(im, 12, 3); if (fatto) { liberi.delete(4); liberi.delete(5); } }
    else if (fatto) { for (const i of [5, 6]) { metti('sassi', i); liberi.delete(i); } }
    else for (const [x, y] of [[8, 14], [18, 11], [30, 13], [13, 20], [24, 19], [34, 21]]) g.drawImage(arte('masso', t.segno), x, y);
  }
  // il posto del forziere resta suo anche prima che compaia, così la stanza non si riordina
  let posto = null;
  if (scrigno || f) { posto = [3, 2, 7, 6].find((i) => liberi.has(i)); liberi.delete(posto); }
  // prima uno per tipo, nell'ordine del testo, poi gli altri; quelli larghi prendono posto prima perché vogliono un angolo intero
  const daPosare = [];
  for (const o of trovati.filter((x) => x.dove === 'porta' || !x.dove)) {
    if (o.nome === 'lapide' && trovati.some((x) => x.nome === 'altare')) continue; // "una lapide grande come un altare"
    if (o.nome === 'piedistallo' && scrigno && posto != null) { const [x, y] = META[posto]; g.drawImage(arte('piedistallo', t.segno), x, y + 9); continue; }
    const nome = o.nome === 'statua' && /senza testa|rott/.test(o.frase) ? 'statua_rotta' : o.nome;
    const larga = nome === 'pala' || arte(nome, t.segno).width > 10;
    for (let n = 0; n < o.quanti; n++) daPosare.push({ nome, larga, n, quanti: o.quanti, dove: o.dove, riga: frasi.indexOf(o.frase) });
  }
  const giro = (o) => (o.dove === 'porta' && o.quanti === 2 ? 0 : Math.min(o.n, 1)); // una coppia ai lati della porta resta insieme
  daPosare.sort((a, b) => giro(a) - giro(b) || b.larga - a.larga || (b.dove === 'porta') - (a.dove === 'porta') || a.riga - b.riga || a.n - b.n);
  for (const o of daPosare) {
    if (o.larga) {
      const i = [0, 6, 4, 2].find((q) => liberi.has(q) && liberi.has(q + 1));
      if (i === undefined) continue;
      liberi.delete(i); liberi.delete(i + 1);
      if (o.nome === 'pala') pala(g, META[i][0], META[i][1] ? 27 : 0, o.n / o.quanti < quanto || fatto); else metti(o.nome, i);
    } else {
      const i = (o.dove === 'porta' ? [1, 2, 5, 6, ...ORDINE] : ORDINE).find((q) => liberi.has(q));
      if (i === undefined) continue;
      liberi.delete(i); metti(o.nome, i);
    }
  }
  if (scrigno) {
    if (posto === undefined || posto === null) posto = 3;
    const suPiedistallo = trovati.some((x) => x.nome === 'piedistallo'), [x, y] = META[posto], im = arte(scrigno === 'aperto' ? 'scrigno_aperto' : 'scrigno', t.segno);
    if (suPiedistallo) g.drawImage(im, x, y + 2); else metti(scrigno === 'aperto' ? 'scrigno_aperto' : 'scrigno', posto);
  }
  // vasi: due per mezzo posto, quelli rotti spariscono
  if (s.vasi > 0) {
    const im = arte('vaso', t.segno), posti = [4, 7, 5, 6, 0, 1, 2].filter((i) => liberi.has(i));
    if (!posti.length) posti.push(4, 7, 5);
    const punti = posti.flatMap((i) => [[META[i][0] + 1, META[i][1] + 9]]).concat(posti.map((i) => [META[i][0] + 1, META[i][1]]));
    for (const [x, y] of punti.slice(0, s.vasi)) { rett(g, x + 1, y + 8, 7, 1, 'rgba(26,20,38,.3)'); g.drawImage(im, x, y); }
  }
  if (s.buio) {
    g.fillStyle = 'rgba(14,10,36,.7)'; g.fillRect(0, 0, L, H);
    for (let y = 0; y < H; y++) for (let x = y % 2; x < L; x += 2) if (Math.hypot(x - 25, (y - 23) * 1.1) > 20) rett(g, x, y, 1, 1, 'rgba(14,10,36,.75)');
    // nel buio si vedono le lucciole: quelle sveglie brillano
    if (/lucciol/.test(testo)) MURI.find(([re]) => re.test('lucciole'))[1](c);
  }
}

// ---------- porte ----------
// disegna la porta nel muro; (x, y) è l'angolo del varco, lungo il muro per PORTA e profondo M
function disegnaPorta(g, x, y, oriz, tipo, aperta, t, segreta) {
  const box = (a, b, w, h, c) => (oriz ? rett(g, x + a, y + b, w, h, c) : rett(g, x + b, y + a, h, w, c)); // a lungo il muro, b attraverso
  if (segreta) g.globalAlpha = 0.6;
  if (aperta || tipo === 'aperta') {
    box(-1, 0, PORTA + 2, M, K); box(0, 0, PORTA, M, t.b);
    if (tipo === 'crepata') { box(0, 0, 2, 1, t.muro); box(8, 2, 2, 1, t.muro); box(3, 1, 1, 1, K); box(6, 0, 1, 1, K); }
    else { box(-1, -1, 1, M + 2, t.luce); box(PORTA, -1, 1, M + 2, t.luce); }
  } else if (tipo === 'crepata') {
    box(-1, 0, PORTA + 2, M, '#8a7f86');
    for (let i = 0; i < PORTA; i++) box(i, [0, 1, 2, 1, 0, 1, 2, 2, 1, 0][i], 1, 1, K);
    box(2, 0, 1, 1, '#c4bcc4'); box(6, 1, 1, 1, '#c4bcc4');
  } else if (tipo === 'sbarrata') {
    box(-1, -1, PORTA + 2, M + 2, K);
    for (let i = 0; i < PORTA; i += 2) box(i, -1, 1, M + 2, '#d4d4de');
    box(0, 1, PORTA, 1, '#8a90b8');
  } else {
    const b = tipo === 'boss', o = b ? 3 : 1;
    box(-o, -1, PORTA + 2 * o, M + 2, K);
    box(1 - o, 0, PORTA + 2 * o - 2, M, b ? '#b02a33' : '#9a6236');
    for (let i = 1; i < PORTA; i += 3) box(i, 0, 1, M, b ? '#7a1f2c' : '#6b3f22');
    if (b) { box(1 - o, 0, 1, M, '#ffcf4a'); box(PORTA + o - 2, 0, 1, M, '#ffcf4a'); }
    box(4, 0, 2, M, '#ffcf4a'); box(4, 1, 1, 1, K);
  }
  g.globalAlpha = 1;
}

const latoVerso = (a, b) => (b.y < a.y ? 'n' : b.y > a.y ? 's' : b.x > a.x ? 'e' : 'o');
const VARCO = { n: [(L - PORTA) / 2, -M], s: [(L - PORTA) / 2, H], o: [-M, (H - PORTA) / 2], e: [L, (H - PORTA) / 2] };

function latiDi(k, v, tutte) {
  const lati = {};
  for (const p of v.porte) {
    const altra = p.a === k ? p.b : p.b === k ? p.a : null;
    if (altra && tutte[altra]) lati[latoVerso(tutte[k], tutte[altra])] = p;
  }
  // l'ingresso ha un'apertura verso l'esterno, come nei PDF
  if (k === v.ingresso) {
    const occupato = (dx, dy) => Object.values(tutte).some((s) => s.x === tutte[k].x + dx && s.y === tutte[k].y + dy);
    const l = [['s', 0, 1], ['o', -1, 0], ['e', 1, 0], ['n', 0, -1]].find(([c, dx, dy]) => !lati[c] && !occupato(dx, dy));
    if (l) lati[l[0]] = { tipo: 'aperta', aperta: true, fuori: true };
  }
  return lati;
}
const temaCompleto = (v) => { const t = temaDi(v.nome); return { ...t, legno: /\bnave\b|villa|maniero|casa/i.test(v.nome || '') }; };

const cacheMappe = new Map();
function immagine(chiave, w, h, disegna) {
  if (!cacheMappe.has(chiave)) {
    if (cacheMappe.size > 40) cacheMappe.clear();
    const el = document.createElement('canvas');
    el.width = w; el.height = h;
    disegna(el.getContext('2d'));
    cacheMappe.set(chiave, el.toDataURL());
  }
  return cacheMappe.get(chiave);
}
function dentro(g, x, y, fn) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, L, H); g.clip(); fn(); g.restore(); }
function muri(g, x, y, t) { rett(g, x - M, y - M, L + 2 * M, H + 2 * M, t.muro); rett(g, x - 1, y - 1, L + 2, H + 2, t.luce); }

// ---------- mostri ed eroi sopra il disegno (posizioni in unità, --u = px per unità) ----------
const FILE = { 1: [[17, 12]], 2: [[8, 12], [26, 12]], 3: [[4, 7], [30, 7], [17, 14]], 4: [[7, 2], [27, 2], [4, 16], [30, 16]], 5: [[2, 2], [32, 2], [17, 7], [3, 19], [31, 19]], 6: [[1, 3], [17, 1], [33, 3], [1, 19], [17, 16], [33, 19]] };
const inUnita = (x, y, h) => `left:calc(var(--u)*${x});top:calc(var(--u)*${y});height:calc(var(--u)*${h})`;
function creature(s, boss) {
  const f = s.sfida;
  if (f?.tipo === 'boss') return boss && boss.cuori > 0 ? `<span class="dcreatura" style="${inUnita(11, 1, 28)}">${spriteMostro(boss.nome) || '<b>!</b>'}</span>` : '';
  if (f?.tipo !== 'mostri') return '';
  const posti = FILE[Math.min(6, f.mostri.length)];
  return f.mostri.map((m, i) => {
    if (m.cuori <= 0 || !posti[i]) return '';
    const grosso = f.mostri.length === 1 && /gigante|enorme|capo|re\b/i.test(m.nome), [x, y] = posti[i];
    return `<span class="dcreatura" style="${grosso ? inUnita(x - 4, y - 7, 24) : inUnita(x, y, 16)}">${spriteMostro(m.nome) || '<b>!</b>'}</span>`;
  }).join('');
}
function gruppo(eroi, mioId) {
  const n = Math.min(eroi.length, 5), passo = n > 3 ? 40 / n : 12, x0 = 25 - (passo * (n - 1)) / 2 - 7.4;
  return eroi.slice(0, 5).map((h, i) => `<span class="deroe ${h.player_id === mioId ? 'mio' : ''}" style="${inUnita(x0 + i * passo, 27, 17)}" title="${esc(h.name)}">${spriteEroe(h)}<i class="pedina">${esc(h.name[0])}</i></span>`).join('');
}

// ---------- quello che usano app.js ed editor.js ----------
// v: { nome, ingresso, stanze, porte, ombre, boss }; opz: { qui, eroi(k), mioId }
export function mappaIllustrata(v, { qui = null, eroi = () => [], mioId = null } = {}) {
  const tutte = { ...v.ombre, ...v.stanze }, lista = Object.values(tutte);
  if (!lista.length) return '';
  const x0 = Math.min(...lista.map((s) => s.x)), y0 = Math.min(...lista.map((s) => s.y));
  const w = Math.max(...lista.map((s) => s.x)) - x0 + 1, h = Math.max(...lista.map((s) => s.y)) - y0 + 1;
  const W = w * (L + M) + M, A = h * (H + M) + M, t = temaCompleto(v);
  const px = (s) => M + (s.x - x0) * (L + M), py = (s) => M + (s.y - y0) * (H + M);
  const src = immagine(JSON.stringify([v.nome, v.ingresso, v.stanze, v.porte, v.ombre]), W, A, (g) => {
    rett(g, 0, 0, W, A, t.vuoto);
    for (const s of lista) muri(g, px(s), py(s), t);
    for (const s of Object.values(v.ombre || {})) dentro(g, px(s), py(s), () => { rett(g, 0, 0, L, H, t.vuoto); for (let y = 0; y < H; y += 4) for (let x = (y / 4 % 2) * 4; x < L; x += 8) rett(g, x, y, 4, 4, 'rgba(255,255,255,.04)'); });
    for (const [k, s] of Object.entries(v.stanze)) dentro(g, px(s), py(s), () => disegnaStanza(g, k, s, t, latiDi(k, v, tutte)));
    for (const [k, s] of Object.entries(v.stanze)) for (const [l, p] of Object.entries(latiDi(k, v, tutte))) {
      const [dx, dy] = VARCO[l];
      disegnaPorta(g, px(s) + dx, py(s) + dy, l === 'n' || l === 's', p.tipo, p.aperta, t, p.nascosta);
    }
  });
  const casella = (k, s, classe, etichetta, html) => `<div class="dstanza ${classe}" style="left:calc(var(--u)*${px(s)});top:calc(var(--u)*${py(s)});width:calc(var(--u)*${L});height:calc(var(--u)*${H})" title="${esc(etichetta)}" aria-label="${esc(etichetta)}">${html}</div>`;
  const stanze = Object.entries(v.stanze).map(([k, s]) => {
    const chi = eroi(k);
    return casella(k, s, `${k === qui ? 'qui' : ''} ${s.buio ? 'buia' : ''} ${s.scoperta === false ? 'segreta' : ''}`,
      `${s.nome}${k === qui ? ', sei qui' : ''}${chi.length ? ` · ${chi.map((e) => e.name).join(', ')}` : ''}`, `<b>${k}</b>${creature(s, v.boss)}${gruppo(chi, mioId)}`);
  }).join('');
  const ombre = Object.entries(v.ombre || {}).map(([k, s]) => casella(k, s, 'ombra', 'Stanza da scoprire', '?')).join('');
  return `<div class="dscorri" tabindex="0" role="group" aria-label="Mappa del dungeon"><div class="dmappa" style="--u:${SCALA_MAPPA}px;width:calc(var(--u)*${W});height:calc(var(--u)*${A})">
    <img class="dfondo" src="${src}" alt="">${ombre}${stanze}</div></div>`;
}

// la stanza dove si trova l'eroe, in grande
export function stanzaIllustrata(v, k, { eroi = () => [], mioId = null } = {}) {
  const tutte = { ...v.ombre, ...v.stanze }, s = tutte[k], t = temaCompleto(v), W = L + 2 * M, A = H + 2 * M, lati = latiDi(k, v, tutte);
  const src = immagine(JSON.stringify([v.nome, k, s, lati]), W, A, (g) => {
    muri(g, M, M, t);
    dentro(g, M, M, () => disegnaStanza(g, k, s, t, lati));
    for (const [l, p] of Object.entries(lati)) { const [dx, dy] = VARCO[l]; disegnaPorta(g, M + dx, M + dy, l === 'n' || l === 's', p.tipo, p.aperta, t, p.nascosta); }
  });
  return `<div class="dmappa grande" style="--u:${SCALA_STANZA}px;width:calc(var(--u)*${W});height:calc(var(--u)*${A})" role="img" aria-label="${esc(s.nome)}">
    <img class="dfondo" src="${src}" alt=""><div class="dstanza ${s.buio ? 'buia' : ''}" style="left:calc(var(--u)*${M});top:calc(var(--u)*${M});width:calc(var(--u)*${L});height:calc(var(--u)*${H})">${creature(s, v.boss)}${gruppo(eroi(k), mioId)}</div></div>`;
}

// una definizione completa (editor, vista del master) nella forma che usa la mappa; stato: quello segreto del server, se c'è
export function vistaDaDef(d, stato = null) {
  const stanze = Object.fromEntries(Object.entries(d.stanze).map(([k, s]) => {
    const st = stato?.stanze[k], f = s.sfida;
    const sfida = f?.tipo === 'mostri' ? { ...f, mostri: f.mostri.map((m, i) => ({ nome: m.nome, max: m.cuori, cuori: st ? st.mostri[i] : m.cuori })) }
      : f?.tipo === 'enigma' ? { ...f, progresso: st?.progresso || 0, risolta: !!st?.risolta } : f || null;
    const libera = !f || (f.tipo === 'mostri' ? sfida.mostri.every((m) => !(m.cuori > 0)) : f.tipo === 'enigma' ? sfida.risolta : !!stato && stato.boss.cuori <= 0);
    return [k, { nome: s.nome || '', x: s.x, y: s.y, punti: s.punti || [], buio: !!s.buio && !st?.luce, vasi: st ? st.vasi : s.vasi || 0, sfida, libera,
      forziere: s.forziere ? st?.forziere || 'chiuso' : null, ...(stato ? { scoperta: stato.scoperte.includes(k) } : {}) }];
  }));
  const porte = d.porte.map((p, i) => ({ ...p, i, aperta: stato ? stato.porte[i].aperta : p.tipo === 'aperta', nascosta: stato ? !stato.porte[i].scoperta : !!p.nascosta }));
  return { nome: d.nome, ingresso: d.ingresso, stanze, porte, ombre: {}, boss: d.boss ? { ...d.boss, max: d.boss.cuori, cuori: stato ? stato.boss.cuori : d.boss.cuori } : null };
}
