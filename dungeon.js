// Dungeon della settimana: catalogo dei dungeon pronti e generatore casuale.
// Le definizioni complete dei dungeon pronti stanno solo sul server (_dungeon_pronto), così i giocatori
// non vedono porte nascoste e forzieri. Il generatore gira sul telefono del master e manda la definizione
// ad apri_dungeon, che la controlla (_dungeon_valido) e la tiene nella tabella riservata al master.
// Tabelle dal manuale: Creare dungeon (pag. 19), sfide (pag. 20), mostri (pag. 21-23).

export const PRONTI = [
  { cod: 'cripta_luna', nome: 'Cripta della Luna', stanze: 8, boss: 'Falena Lunare', intro: 'Una cripta sotto una collina di lapidi. Specchi, bracieri e una galleria buia.' },
  { cod: 'tana_pantano', nome: 'Tana del Pantano', stanze: 8, boss: 'Rospo Gigante', intro: 'Una grotta sotto le mangrovie: slime, goblin e una passerella marcia.' },
  { cod: 'torre_vento', nome: 'Torre del Vento', stanze: 8, boss: 'Arpia della Tempesta', intro: 'Una torre battuta dal vento: pipistrelli, una scala senza ringhiera e girandole.' },
];

export const MOSSE_AL_GIORNO = 3; // uguale a v_mosse_max in mossa_dungeon

// tema (pag. 19): parole con l'articolo già pronto per il nome ("Caverna della Luna")
const TEMI = [
  ['del Fuoco', 'delle Fiamme', 'del Vulcano'], ["dell'Acqua", "dell'Oceano", 'del Lago'], ["dell'Ombra", "dell'Oscurità", 'del Buio'],
  ["dell'Aria", 'del Cielo', 'della Nuvola'], ['dello Spirito', 'del Fantasma'], ['della Foresta', 'della Giungla'],
  ['della Palude', 'del Pantano'], ['del Ghiaccio', 'della Neve', 'del Gelo'], ['della Terra', 'della Pietra', 'della Roccia'],
  ['della Luce', 'del Sole', 'della Luna'], ['della Morte', 'del Teschio'], ['della Sabbia', 'del Deserto', 'della Duna'],
  ['del Tempo', 'del Passato'], ['del Sogno', "dell'Illusione"], ['della Maledizione', 'della Sventura'], ['della Tempesta', 'del Vento'],
];
const ARCHITETTURE = [
  ['Sotterraneo'], ['Pancia'], ['Castello', 'Palazzo'], ['Tempio', 'Santuario'], ['Torre'], ['Cripta', 'Sepoltura', 'Tomba'],
  ['Pozzo', 'Fogna'], ['Villa', 'Maniero'], ['Fortezza', 'Rocca'], ['Albero'], ['Tana', 'Covo'], ['Intrico', 'Labirinto'],
  ['Rovine'], ['Caverna', 'Grotta'], ['Miniera', 'Cava'], ['Nave'],
];

// mostri (pag. 21-23): nome, plurale, cuori
const MOSTRI = [
  ['Ratto', 'dei ratti', 1], ['Teschio', 'dei teschi', 1], ['Pipistrello', 'dei pipistrelli', 1], ['Medusa', 'delle meduse', 1],
  ['Slime', 'degli slime', 1], ['Saltatore', 'dei saltatori', 1], ['Polpo', 'dei polpi', 1], ['Masticatrice', 'delle masticatrici', 2],
  ['Goblin', 'dei goblin', 2], ['Scheletro', 'degli scheletri', 2], ['Warlock', 'dei warlock', 2], ['Ragno', 'dei ragni', 3],
  ['Lucertoloide', 'dei lucertoloidi', 3], ['Sentinella', 'delle sentinelle', 3],
];
const CREATURE_BOSS = ['Golem', 'Drago', 'Cavaliere', 'Strega', 'Serpente', 'Ragno Regina', 'Gufo', 'Granchio', 'Scorpione', 'Spettro', 'Lupo', 'Verme'];
const VOLANTI = ['Drago', 'Gufo', 'Spettro', 'Strega'];
// oggetti speciali (pag. 30) che hanno senso contro un boss
const OGGETTI = ['Lanterna', 'Boomerang', 'Arco', 'Martello Grande', 'Rampino', 'Scudo a Specchio', 'Bastone del Fuoco', 'Bastone del Ghiaccio', 'Flauto Magico'];

const PUNTI = [
  'Muri di pietra coperti di muschio.', 'Gocce d\'acqua cadono dal soffitto.', 'Ragnatele in ogni angolo.', 'Un odore di chiuso e di cenere.',
  'Il pavimento è a scacchi, alcune piastrelle sono crepate.', 'Una vecchia statua senza testa.', 'Torce spente sui muri.',
  'Ossa sparse sul pavimento.', 'Radici che bucano il soffitto.', 'Un tappeto rosso mangiato dalle tarme.', 'Un\'eco strana risponde ai passi.',
];

const r = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[r(a.length)];
const d4 = () => 1 + r(4);
const DIR = [[0, -1], [1, 0], [-1, 0], [0, 1]];
const LATO = 6; // griglia 6x6

// sfida di una stanza dalla tabella DD (pag. 20), tradotta nelle regole dell'app
function sfidaDa(dd) {
  if (dd === 11) {
    const [n] = pick(MOSTRI.filter((m) => m[2] <= 2));
    return { nome: 'Sala del guardiano', punti: [`Un ${n} enorme fa la guardia.`],
      sfida: { tipo: 'mostri', testo: `${n} gigante, il miniboss di questo piano.`, mostri: [{ nome: `${n} gigante`, cuori: 4 }] } };
  }
  if (dd <= 14) {
    const [n, pl, c] = pick(MOSTRI);
    const q = c === 1 ? Math.min(4, 1 + d4()) : c === 2 ? 2 : 1;
    return { nome: `Sala ${pl}`, punti: ['Qualcosa si muove nell\'ombra.'],
      sfida: { tipo: 'mostri', testo: q === 1 ? `${n} (${c} cuori) attacca appena entri.` : `${q} × ${n} attaccano appena entri.`, mostri: Array.from({ length: q }, () => ({ nome: n, cuori: c })) } };
  }
  const E = {
    21: ['Sala delle leve', 'Una fila di leve e un pulsante nascosto da qualche parte.', 'Trova il pulsante nascosto e premilo.', ['intuito'], 2],
    22: ['Sala dei blocchi', 'Grossi blocchi di pietra con dei simboli.', 'Spingi i blocchi nello schema giusto.', ['forza'], 3],
    23: ['Stanza dei bracieri', 'Bracieri spenti agli angoli.', 'Accendi tutti i bracieri.', ['intuito', 'coraggio'], 3],
    24: ['Sala dei portali', 'Cerchi luminosi sul pavimento che ti spostano da un punto all\'altro.', 'Attiva i portali nell\'ordine giusto: due giusti di fila.', ['intuito'], 2, { azzera: true }],
    41: ['Stanza della fossa', 'Una fossa profonda divide la stanza.', 'Salta la fossa sulle piattaforme.', ['coraggio'], 2, { pericolosa: true }],
    42: ['Corridoio franato', 'Massi caduti bloccano il passaggio.', 'Togli i massi (o falli saltare con una bomba).', ['forza'], 4, { bomba: true }],
    43: ['Sala allagata', 'L\'acqua arriva alla vita; da qualche parte c\'è uno scarico.', 'Trova lo scarico e drena l\'acqua.', ['intuito'], 2],
  }[dd] || ['Sala delle leve', 'Una leva arrugginita sul muro.', 'Tira la leva giusta.', ['intuito'], 2];
  if (dd === 44) {
    return { nome: 'Galleria buia', buio: true, punti: ['Buio pesto: si sente uno squittio dal soffitto.'],
      sfida: { tipo: 'mostri', testo: 'Due pipistrelli si lanciano nel buio.', mostri: [{ nome: 'Pipistrello', cuori: 1 }, { nome: 'Pipistrello', cuori: 1 }] } };
  }
  const [nome, punto, testo, attributi, serve, extra = {}] = E;
  return { nome, punti: [punto], sfida: { tipo: 'enigma', testo, attributi, serve, ...extra } };
}

// cammino principale dall'ingresso (in basso) verso l'alto, poi rami laterali
function disponi(n) {
  for (let tentativo = 0; tentativo < 200; tentativo++) {
    const occ = new Map(), chiave = (x, y) => x + ',' + y;
    const m = Math.max(4, Math.ceil(n * 0.6));
    const path = [[2 + r(2), LATO - 1]];
    occ.set(chiave(...path[0]), true);
    while (path.length < m) {
      const [x, y] = path[path.length - 1];
      const libere = DIR.filter(([dx, dy]) => dy <= 0).map(([dx, dy]) => [x + dx, y + dy])
        .filter(([a, b]) => a >= 0 && b >= 0 && a < LATO && b < LATO && !occ.has(chiave(a, b)));
      if (!libere.length) break;
      const su = libere.filter(([, b]) => b < y), p = su.length && Math.random() < 0.55 ? pick(su) : pick(libere);
      path.push(p); occ.set(chiave(...p), true);
    }
    if (path.length < m) continue;
    const rami = [], genitori = [];
    let prove = 0;
    while (path.length + rami.length < n && prove++ < 200) {
      const tutti = [...path.slice(0, m - 1), ...rami], gi = r(tutti.length), [x, y] = tutti[gi];
      const libere = DIR.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < LATO && b < LATO && !occ.has(chiave(a, b)));
      if (!libere.length) continue;
      const p = pick(libere);
      rami.push(p); genitori.push(gi); occ.set(chiave(...p), true);
    }
    if (path.length + rami.length === n) return { path, rami, genitori, m };
  }
  return null;
}

export function generaDungeon() {
  const n = Math.min(10, Math.max(5, d4() + d4() + d4() + d4())); // 4D stanze (pag. 19), tra 5 e 10
  const pos = disponi(n);
  if (!pos) return generaDungeon();
  const { path, rami, genitori, m } = pos;
  const tema = pick(pick(TEMI)), arch = pick(pick(ARCHITETTURE));
  const nome = `${arch} ${tema}`;
  const lettere = 'ABCDEFGHIJKLMNOP';
  const coords = [...path, ...rami];
  const stanze = {}, porte = [];
  const L = (i) => lettere[i];
  const oggetto = pick(OGGETTI);
  const creatura = pick(CREATURE_BOSS), grande = n >= 8;
  const bossNome = `${creatura} ${tema}`;

  coords.forEach(([x, y], i) => { stanze[L(i)] = { nome: 'Stanza', x, y, punti: [pick(PUNTI)] }; });
  stanze.A = { ...stanze.A, nome: 'Ingresso', vasi: 2, punti: [`L'ingresso: ${nome}.`, pick(PUNTI)] };

  // sfide: tutte le stanze tranne ingresso e boss
  const boss = L(m - 1);
  for (let i = 1; i < coords.length; i++) {
    if (i === m - 1) continue;
    const dd = (d4() * 10 + d4());
    const s = sfidaDa(dd === 31 || (dd >= 32 && dd <= 34) ? 21 : dd);
    Object.assign(stanze[L(i)], { nome: s.nome, buio: s.buio || undefined, sfida: s.sfida, punti: [...s.punti, pick(PUNTI)] });
    if (Math.random() < 0.4) stanze[L(i)].vasi = 1 + r(2);
  }
  stanze[boss] = { ...stanze[boss], nome: grande ? `Tana di ${bossNome}` : 'Stanza del miniboss', punti: ['Un silenzio che non promette niente di buono.'], sfida: { tipo: 'boss' } };

  // porte del cammino principale: una chiusa a chiave a metà, la grande porta del boss in fondo
  for (let i = 0; i < m - 1; i++) porte.push({ a: L(i), b: L(i + 1), tipo: 'aperta' });
  const j = 1 + r(Math.max(1, m - 3)); // porta tra path[j] e path[j+1], prima della stanza che precede il boss
  porte[j].tipo = 'chiave';
  const fonte = 1 + r(j); // stanza (dopo l'ingresso) che dà la chiave
  stanze[L(fonte)].forziere = { premio: { chiavi: 1 }, dopo: true };
  porte[m - 2].tipo = 'boss';
  stanze[L(m - 2)].forziere = { premio: { chiave_boss: true }, dopo: true };
  // una porta sbarrata che si apre risolvendo l'enigma della stanza
  for (let i = j + 1; i < m - 2; i++) {
    if (stanze[L(i)].sfida?.tipo === 'enigma') { porte[i].tipo = 'sbarrata'; porte[i].apre = L(i); break; }
  }

  // rami: il primo che è una foglia diventa un tesoro nascosto dietro un muro crepato
  let nascosto = null;
  rami.forEach((_, i) => {
    const idx = m + i, genitore = genitori[i] < m - 1 ? genitori[i] : genitori[i] + 1;
    const foglia = !genitori.some((g) => g === m - 1 + i);
    const p = { a: L(genitore), b: L(idx), tipo: 'aperta' };
    if (nascosto === null && foglia) {
      nascosto = idx; p.tipo = 'crepata'; p.nascosta = true;
      Object.assign(stanze[L(idx)], { nome: 'Stanza segreta', sfida: undefined, buio: undefined, vasi: 2,
        punti: ['Una stanzetta che nessuno apre da secoli.', 'Uno scrigno coperto di polvere.'], forziere: { premio: { gemme: 20 + 10 * r(3) }, dopo: false } });
    }
    porte.push(p);
  });

  // oggetto speciale (almeno 5 stanze, pag. 19): in un ramo con una sfida, altrimenti sul cammino prima del boss
  const posti = [...rami.map((_, i) => m + i).filter((i) => i !== nascosto && stanze[L(i)].sfida), ...Array.from({ length: m - 3 }, (_, i) => i + 1).filter((i) => i !== fonte)]
    .filter((i) => !stanze[L(i)].forziere && stanze[L(i)].sfida);
  const dove = posti.length ? posti[0] : null;
  if (dove !== null) stanze[L(dove)].forziere = { premio: { oggetto }, dopo: true };
  // un contenitore di cuori nei dungeon grandi, gemme negli altri rami
  rami.forEach((_, i) => {
    const s = stanze[L(m + i)];
    if (!s.forziere && s.sfida) s.forziere = { premio: n >= 9 && !Object.values(stanze).some((x) => x.forziere?.premio?.cuori_max) ? { cuori_max: 1 } : { gemme: 10 + 5 * r(3) }, dopo: true };
  });

  const azioni = [
    { tipo: 'colpo', testo: 'Ti carica a testa bassa.' },
    { tipo: 'polvere', testo: 'Un ruggito ti stordisce: -1D alla prossima mossa.' },
    { tipo: 'cura', testo: 'Si ritira in un angolo e riprende fiato: +1 cuore.' },
    VOLANTI.includes(creatura) ? { tipo: 'vola', testo: 'Si alza in volo: per colpirlo serve Intuito.' } : { tipo: 'colpo', testo: 'Ti colpisce con tutta la sua forza.' },
  ];
  for (const s of Object.values(stanze)) for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
  return {
    nome, ingresso: 'A', oggetto,
    intro: `Dicono che ${nome} sia la tana di ${bossNome}. Chi trova l'oggetto giusto (${oggetto}) avrà vita più facile.`,
    boss: { nome: bossNome, cuori: grande ? Math.min(8, 4 + Math.floor(n / 2)) : 4, debolezza: oggetto, testo: `${creatura} ${tema}, ${grande ? 'il signore di questo dungeon' : 'il guardiano di questo piccolo dungeon'}.`, azioni },
    stanze, porte,
  };
}

// direzione da una stanza all'altra (per i pulsanti "Vai a nord")
export function direzione(da, a) {
  if (a.y < da.y) return 'nord';
  if (a.y > da.y) return 'sud';
  return a.x > da.x ? 'est' : 'ovest';
}
