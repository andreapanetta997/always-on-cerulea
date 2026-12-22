// Icone in pixel art 16×16 con luci e ombre (stanno nel testo, nella barra in basso, nella borsa e nella bottega).
// Ogni carattere è un pixel e '.' è trasparente; il contorno scuro si aggiunge da solo.

const K = '#1a1426';
const TINTE = {
  K, W: '#ffffff', R: '#ff8a80', r: '#e8404c', m: '#a3203c', Y: '#fff0a8', y: '#ffcb45', o: '#dc8a24', O: '#ff8a3a',
  G: '#a6ec7c', g: '#4cb85c', n: '#267a4c', B: '#b8f0ff', b: '#4cb4f4', q: '#2468b4', S: '#f0f2fa', s: '#b4bcd4', d: '#6e7698',
  w: '#d8a060', v: '#a06838', u: '#6a4028', c: '#fff4d8', C: '#e4cc9c', D: '#b89868', P: '#d8a8ff', p: '#9a58e0', E: '#5c2ca0', h: '#ffb4d0', N: '#3c4270', T: '#5a64a0',
};

const CUORE = ['..rrr..rrr..', '.rRRrrrrrrr.', 'rRWWRrrrrrrm', 'rRWRrrrrrrrm', 'rRRrrrrrrrrm', 'rrrrrrrrrrmm', '.rrrrrrrrmm.', '..rrrrrrmm..', '...rrrrmm...', '....rrmm....', '.....mm.....'];
const ENERGIA = ['.....G......', '....GGg.....', '....GGg.....', '...GWGgg....', '.GGWWGggggn.', 'GGWWWGgggnnn', '.gGGGggggnn.', '...ggggnn...', '....ggnn....', '....ggn.....', '.....n......'];
const POZIONE = (a, b, c) => ['.....ww.....', '....wvvu....', '.....SS.....', '....S..s....', '....S..s....', `...S${a}${b}${b}s...`, `..S${a}${a}${b}${b}${b}s..`, `.S${a}W${a}${b}${b}${b}${c}s.`, `.S${a}${a}${b}${b}${b}${b}${c}s.`, `.S${b}${b}${b}${b}${b}${c}${c}s.`, `..s${b}${b}${b}${c}${c}s..`, '...ssssss...'];
const ICONE = {
  gemma: ['...BBBBBB...', '..BWWBBbbb..', '.BWWBBbbbbq.', 'BBBBBBbbbbqq', 'bBWBBbbbbqqq', '.bBWBbbbqqq.', '..bBBbbbqq..', '...bBbbqq...', '....bbqq....', '.....bq.....'],
  chiave: ['..yyyy......', '.yYYYyo.....', 'yY...yyo....', 'yY....yo....', 'yY...yyo....', '.yyyyyyo....', '..ooooyyo...', '......oyyo..', '.......oyyo.', '......yyoyyo', '.....yyo.oyo', '......o...o.'],
  mela: ['......u.gg..', '.....u.ggn..', '..rrr.urrr..', '.rRRrrurrrr.', 'rRWRrrrrrrrm', 'rRWrrrrrrrrm', 'rRRrrrrrrrrm', 'rrrrrrrrrrmm', '.rrrrrrrrmm.', '.rrrrrrrmmm.', '..rrrmmmmm..', '...mm..mm...'],
  carne: ['........SS..', '.......SWSs.', '......wsSss.', '...wwwwvss..', '..wOOwwwv...', '.wOOwwwwwv..', '.wOwwwwwwvu.', '.wwwwwwwvvu.', '.wwwwwwwvvu.', '..vwwwvvvu..', '...vvvvuu...', '.....uuu....'],
  dado: ['.....BB.....', '....BBbb....', '....BWbq....', '...BBBbbq...', '...BWBbbq...', '..BBBBbbqq..', '..BBKBKbqq..', '.BBBKBKbbqq.', '.BBBKKKbbqq.', 'BBBBBBKbbbqq', 'BWBBBBKbbbqq', 'bbbbbbbbqqqq'],
  fiamma: ['.....r......', '....rr......', '....rrr..r..', '..r.rOrr.r..', '..rrOOOrrr..', '.rrOOyOOrrr.', '.rOOyyyOOrr.', 'rrOyyYyyOOrm', 'rrOyYYYyyOrm', '.rOyYWYyOrm.', '.rrOyYyOrmm.', '...rrrrmm...'],
  frammento: ['.....YY.....', '.....Yy.....', '....YWyo....', '....YYyo....', '...YWYyyo...', '...YYYyyo...', '..YWYYyyyo..', '..YYYYyyyo..', '.YYYYYyyyyo.', '.YYYYYyyyoo.', 'yyyyyyyooooo'],
  cuore: CUORE, energia: ENERGIA,
  cuore_max: ['.yyy....yyy.', 'yrrryyyyrrry', 'yRRRryyrrrro', 'RWWRrrrrrrrm', 'RWRrrrrrrrrm', 'yRrrrrrrrrmo', 'yrrrrrrrrrmo', '.yrrrrrrmmo.', '..yrrrrmmo..', '...yrrmmo...', '....yrmo....', '.....yo.....'],
  energia_max: ['.....yy.....', '....yGgo....', '....yGgo....', '..yyGWggoo..', '.yGGWWggggo.', 'yGGWWWggggno', 'yGgWGGgggnno', '.ogggggggno.', '..oogggnoo..', '....ygno....', '....ygno....', '.....oo.....'],
  campana: ['.....yy.....', '....yyyo....', '...yYYyyo...', '..yYWYyyoo..', '..yYWyyyoo..', '..yYYyyyoo..', '..yYyyyyoo..', '.yYYyyyyooo.', 'yYYyyyyyyooo', 'oooooooooooo', '.....rm.....', '.....mm.....'],
  scintilla: ['.....Y......', '.....Y......', '....YYy.....', '....YYy.....', '..YYWWYyy...', 'YYYWWWWYyyy.', '..yYWWYyy...', '....Yyy..Y..', '....Yyy.YWy.', '.....y...y..', '.....y......'],
  legna: ['.........wv.', '...vvvvvwCCv', '..vwwwwvwCDC', '.vwwwwwvwCCv', 'uvvvvvvuuwv.', '.uuwvuuwvu..', 'wCwvwCCwvvv.', 'CDCvwCDCwwwv', 'wCwvwCCwwwwv', '.wvuuwvvvvu.'],
  freccia: ['.......SSSSS', '........SWSs', '.......wSSss', '......wv.sss', '.....wv...s.', '....wv......', '.r.wv.......', 'rRwv........', 'rrvr........', 'RrrRr.......', '.Rrrm.......', '..rm........'],
  luna: ['....YYYY....', '..YYYYy.....', '.YYYyy......', '.YWYy.......', 'YWWy........', 'YWYy........', 'YWYy........', 'YYYyy.....y.', '.YYYyy..yyy.', '.yYYYyyyyyo.', '..yyyyyyyo..', '....oooo....'],
  amo: ['.....rr.....', '....rRrm....', '...rRWrrm...', '..rRWrrrmm..', '..rRrrrrmm..', '..WWWWWWss..', '..SWWWSSss..', '...SWSSss...', '....SSss....', '.....Ss.....', '.....d......'],
  boccale: ['..WWW.WWW...', '.WWWWWWWWW..', '.WWWSWWWSW..', '.yWWyyWyoyyo', '.wYywyyvyv.o', '.wYywyyvyv.o', '.wYywyyvyv.o', '.wYywyyvyv.o', '.wyywyyvyyo.', '.ddddddddd..', '.wyywyyvov..', '..uuuuuuu...'],
  tenda: ['.....wy.....', '.....wv.....', '....CCDv....', '....cCDv....', '...cCCuDv...', '...cCuuuDv..', '..cCCuKuDv..', '..cCuKKKuDv.', '.cCCuKKKuDD.', '.cCuKKKKKuDv', 'cCCuKKKKKuDv', 'vvvvuuuuuvvv'],
  pergamena: ['.CccccccccD.', 'CDccccccccCD', 'DDcccccccCD.', '..cuuuuucC..', '..cccccccC..', '..cuuuucCC..', '..cccccccC..', '..cuuucrCC..', '..ccccrRrC..', 'CDcccccrCcCD', 'CcccccccccDD', '.DDDDDDDDDD.'],
  mappa: ['ccC..cC..cCC', 'cggCbgcCgggC', 'cgGgbbcggGgC', 'cggCbbcgggnC', 'cyyCqbcgrgrC', 'cyycbbcggrgC', 'cYyCbbcgrgrC', 'cyyCbqcngggC', 'cyrcyrygggnC', 'cyyCbbcCggnC', '.CCDccDCCDC.', '...D..D..D..'],
  ingranaggio: ['....SSss....', '.SS.SSss.sd.', '.SSSSSssssd.', '..SSssssss..', 'SSSsd..dssdd', 'SSSd....dsdd', 'SSsd....dsdd', 'SSssd..dssdd', '..ssssssdd..', '.ssssssdddd.', '.sd.ssdd.dd.', '....sddd....'],
  libro: ['.bbbbbbbbbq.', 'bBbbbbbbbbqc', 'bBbbyyybbbqc', 'bBbyYyyobbqC', 'bBbyybyobbqc', 'bBbyyyyobbqc', 'bBbboyobbbqC', 'bBbbbbbbbbqc', 'bBbbbbbbbbqc', 'bqqqqqqqqqqC', 'qccccccccccc', '.qCCCCCCCCC.'],
  elmo: ['.....rR.....', '....rRrm....', '...SSrmss...', '..SWSrmssd..', '.SWSSrmsssd.', '.SWSSSsssdd.', 'SWSSSSssssdd', 'SSyyyyyyyodd', 'SSKKKyoKKKdd', 'SSSKKsdKKddd', '.SSssSdsddd.', '..Sss..ddd..'],
  bomba: ['........yY..', '.......wOy..', '......w..O..', '...TTTd.....', '..TsSTNN....', '.TsWSTNNN...', '.TSSTNNNNK..', '.TTTNNNNNK..', '.TNNNNNNNK..', '.NNNNNNNKK..', '..NNNNNKK...', '...NKKKK....'],
  bottega: ['.wwwwwwwwwv.', 'rRccrRccrRcC', 'rRccrRccrRcC', 'rrcCrrcCrrcC', 'mmDDmmDDmmDD', '.m.D.m.D.m..', '.vNNNNNNNNv.', '.vNbNrrNyNv.', '.vbbbrmyyyv.', 'wwwwwwwwwwww', 'vuvvvuvvvuvv', 'vuvvvuvvvuvu'],
  pozione: POZIONE('R', 'r', 'm'), pozione_verde: POZIONE('G', 'g', 'n'), pozione_viola: POZIONE('P', 'p', 'E'),
  bottiglia: ['.....ww.....', '....wvvu....', '.....SS.....', '....S..s....', '....S..s....', '...SBBBBs...', '..SBWBBBBs..', '.SBWWBBBBbs.', '.SBWBBBBBbs.', '.SBBBBBBbbs.', '..sBBBBbbs..', '...ssssss...'],
  vespa: ['..WWS..SWW..', '.WBBS..SBBW.', '.WBBBSSBBBW.', '..WBBKKBBW..', '...WyYyyW...', '..KKKKKKKK..', '..yYyyyyoo..', '..KKKKKKKK..', '...yYyyoo...', '....KKKK....', '.....yo.....', '.....K......'],
  fatina: ['.WB......BW.', 'WBBB.yy.BBBW', 'WBBByYYyBBBW', '.WBBycCyBBW.', '..WBhccCBW..', '...WhPhBW...', '..WBhPPhBW..', '.WBBhPpPBBW.', '.WBhPPppPBW.', '..W.hc.C.W..', '....c..C....'],
  borsa: ['....vvvv....', '...vu..vu...', '...v....u...', '.wwwwwwwwvv.', 'wWwwwwwwwwvu', 'wwwvvvvvvwvu', 'wwwwvyyvwwvu', 'vvvvvyovvvuu', 'wwwwwoowwwvu', 'wwwwwwwwwvvu', 'wwwwwwwwvvvu', '.uuuuuuuuuu.'],
  scrigno: ['.wwwwwwwwww.', 'wWwwwwwwwwwv', 'wwyywwwwyywv', 'wwyowwwwyowv', 'vvyovvvvyovu', 'yyyyyWYyyyyo', 'ooooyKKyoooo', 'wwyowyKowyov', 'wwyowwwwwyov', 'wwyowwwwwyov', 'vvyovvvvvyou', 'uuuuuuuuuuuu'],
  pala: ['.........wv.', '........wvvv', '.........vvu', '.......wvu..', '......wvu...', '.....wvu....', '..SSwvu.....', '.SWSsv......', 'SWSSssd.....', 'SSSsssd.....', 'Ssssdd......', '.sddd.......'],
  amuleto: ['..v......v..', '.v........v.', '.v........v.', '..v......v..', '...v....v...', '....wwww....', '...wGGgnv...', '..wGWGggnv..', '..wGGggnnv..', '..wgggnnnv..', '...wgnnnv...', '....vvvv....'],
  saldi: ['.....yyyyyy.', '....yYYyyKyo', '...yYyyyyyyo', '..yYyKyyKyyo', '.yYyyyyKyyyo', 'yYyyyyKyyyyo', 'yyyyyKyyyyo.', '.yyyKyyKyo..', '..yyyyyyo...', '...yyyyo....', '....yyo.....', '.....o......'],
  croce: ['rr.......rr.', 'rRr.....rrm.', '.rRr...rrm..', '..rRr.rrm...', '...rRrrm....', '....rrr.....', '...rrmrr....', '..rrm.rrm...', '.rrm...rrm..', 'rrm.....rrm.', 'mm.......mm.'],
  spunta: ['..........gn', '.........ggn', '........ggn.', '.......ggn..', 'GG....ggn...', 'Ggg..ggn....', '.ggggggn....', '..ggggn.....', '...ggn......', '....n.......'],
  // oggetti della borsa e attributi
  spada: ['.........SSS', '........SWSs', '.......SWSs.', '......SWSs..', '.....SWSs...', '....SWSs....', '.y.SWSs.....', '.yyWSs......', '..yys.......', '..vyyo......', '.vu.oo......', 'bq..........'],
  spada_eroe: ['.........BBB', '........BWBb', '.......BWBb.', '......BWBb..', '.....BWBb...', '....BWBb....', '.y.BWBb.....', '.yyWBb......', '..yrb.......', '..pyyo......', '.pE.oo......', 'yo..........'],
  lancia: ['.........SSS', '.......SSWSs', '.......SWSSs', '........SSs.', '......rws...', '.....rwv....', '.....wvr....', '....wv......', '...wv.......', '..wv........', '.wv.........', 'wv..........'],
  clava: ['.......wwww.', '......wWwSwv', '.....wwwwwwv', '.....wSwwwSv', '....wwwwwwvv', '....wwwSwvv.', '....wwwwvv..', '...wwvvv....', '..wvv.......', '.wvu........', 'rmu.........', 'mr..........'],
  tridente: ['....b..B..b.', '....b..B..b.', '.....bbBbbq.', '......ybo...', '......yo....', '.....wv.....', '....wv......', '....wv......', '...wv.......', '..wv........', '.wv.........', 'yo..........'],
  arco: ['wwwwww......', '.S..wwvv....', '..S...wvv...', '...S...wvv..', '....S...wv..', '.....S..wvv.', '......S..wv.', '.......S.wvr', '........SwvR', '.........Swv', '..........Sv', '...........v'],
  boomerang: ['bbb.........', 'bBBbb.......', 'byyBBb......', '.bybBBbb....', '..qbbBBbb...', '...qbbbBbq..', '....qbbbbq..', '....bbbbqq..', '...bBbbq....', '..byybq.....', '.bBybq......', '.bbqq.......'],
  mantello: ['...yy..yy...', '..pyYyyYyE..', '..pPpppppE..', '.pPPpppppEE.', '.pPpppppEEE.', '.pPpppppEEE.', 'pPPppEpppEEE', 'pPpppEpppEEE', 'pPpppEpppEEE', 'pPppEEpppEEE', 'pppEE.ppEEEE', '.yyy..yyyyy.'],
  lanterna: ['....dddd....', '...d....d...', '...d....d...', '...yyyyyo...', '..yyyyyyoo..', '..dYYyyOd...', '..dYWYyOd...', '..dYWWyOd...', '..dYYyyOd...', '..dyyyOOd...', '..yyyyyyoo..', '.yyyyyyyyoo.'],
  scudo: ['yyyyyyyyyyyo', 'ybbbbyybbbqo', 'ybBbbyybbbqo', 'ybBbbyybbbqo', 'yyyyyYYyyyyo', 'yyyyyYYyyyyo', 'ybbbbyybbbqo', 'ybbbbyybbqqo', '.ybbbyybbqo.', '..ybbyybqo..', '...yyyyoo...', '.....oo.....'],
  occhio: ['....yyyy....', '..yyYYYyyo..', '.yYccccccyo.', 'yYccbbbbccyo', 'yccbBWKqbcco', 'yccbBKKqbcCo', 'yccbbKKqqcCo', 'yyccbqqqcCoo', '.yyccccCCoo.', '..yyyyoooo..', '....oooo....'],
  pugno: ['...cc.cc....', '..cCcCcCcc..', '..cCcCcCcCD.', '.ccCcCcCcCD.', '.cCCCCCCCCD.', '.cCccccCCCD.', '.ccCCCCCCDD.', '..CCCCCDDD..', '...rrrrrm...', '...rRrrrm...', '...yyyyyo...', '...rrrrmm...'],
  anello: ['.....BB.....', '....BWbq....', '....bbqq....', '....yyoo....', '..yyY..yoo..', '.yY......yo.', '.yY......yo.', 'yY........yo', '.y........o.', '.yy......yo.', '..yyy..yoo..', '....yyoo....'],
};

// aggiunge il contorno e centra il disegno in un quadrato
function griglia(righe) {
  const w = Math.max(...righe.map((r) => r.length)), h = righe.length, lato = Math.max(w, h) + 2;
  const dx = Math.floor((lato - w) / 2), dy = Math.floor((lato - h) / 2);
  const pieno = (x, y) => (righe[y - dy]?.[x - dx] ?? '.') !== '.';
  return Array.from({ length: lato }, (_, y) => Array.from({ length: lato }, (_, x) => (pieno(x, y) ? TINTE[righe[y - dy][x - dx]]
    : pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1) ? K : null)));
}
const memo = {};
/** Griglia di colori di un'icona (null = trasparente), oppure undefined se il nome non esiste. */
export const icona = (nome) => ICONE[nome] && (memo[nome] ||= griglia(ICONE[nome]));
export const nomiIcone = Object.keys(ICONE);

// quale icona mostrare per un oggetto della borsa: la prima parola chiave che il nome contiene
const PAROLE = [
  [/pozione.*cuori|fatina/i, 'pozione'], [/pozione.*energ/i, 'pozione_verde'], [/pozione/i, 'pozione_viola'], [/vespa/i, 'vespa'], [/bottiglia/i, 'bottiglia'],
  [/spada.*eroe|spada grande/i, 'spada_eroe'], [/spad|pugnal|lama|coltell/i, 'spada'], [/lancia/i, 'lancia'], [/tridente/i, 'tridente'], [/clava|martell|mazza|verga|bastone/i, 'clava'],
  [/arco|freccia|frecce/i, 'arco'], [/boomerang/i, 'boomerang'], [/mantell|tunica|vest/i, 'mantello'], [/lanterna|torcia|lampada/i, 'lanterna'], [/scudo/i, 'scudo'],
  [/armatura|elmo|maschera/i, 'elmo'], [/anello|bracciale/i, 'anello'], [/amulet|collan/i, 'amuleto'], [/chiave/i, 'chiave'], [/mappa/i, 'mappa'], [/libro|diario/i, 'libro'],
  [/lettera|pergamena|biglietto/i, 'pergamena'], [/bomb/i, 'bomba'], [/gemma|cristall|pietra/i, 'gemma'], [/pala/i, 'pala'],
];
/** Nome dell'icona adatta a un oggetto qualsiasi, anche scritto a mano dal master. */
export const iconaOggetto = (nome = '') => PAROLE.find(([re]) => re.test(nome))?.[1] || 'scrigno';
