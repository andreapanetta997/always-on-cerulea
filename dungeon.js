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
export const MOSTRI = [
  ['Ratto', 'dei ratti', 1], ['Teschio', 'dei teschi', 1], ['Pipistrello', 'dei pipistrelli', 1], ['Medusa', 'delle meduse', 1],
  ['Slime', 'degli slime', 1], ['Saltatore', 'dei saltatori', 1], ['Polpo', 'dei polpi', 1], ['Masticatrice', 'delle masticatrici', 2],
  ['Goblin', 'dei goblin', 2], ['Scheletro', 'degli scheletri', 2], ['Warlock', 'dei warlock', 2], ['Ragno', 'dei ragni', 3],
  ['Lucertoloide', 'dei lucertoloidi', 3], ['Sentinella', 'delle sentinelle', 3],
];
export const CREATURE_BOSS = ['Golem', 'Drago', 'Cavaliere', 'Strega', 'Serpente', 'Ragno Regina', 'Gufo', 'Granchio', 'Scorpione', 'Spettro', 'Lupo', 'Verme'];
export const VOLANTI = ['Drago', 'Gufo', 'Spettro', 'Strega'];
// oggetti speciali (pag. 30) che hanno senso contro un boss
export const OGGETTI = ['Lanterna', 'Boomerang', 'Arco', 'Martello Grande', 'Rampino', 'Scudo a Specchio', 'Bastone del Fuoco', 'Bastone del Ghiaccio', 'Flauto Magico'];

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

// ---------- Editor del master ----------
// Le stesse regole di _dungeon_valido (errori: il server lo rifiuterebbe) più i controlli di gioco (avvisi:
// si può aprire lo stesso, ma forse non è quello che volevi).
export const LATO_EDITOR = 8; // il server accetta x e y da 0 a 7
export const MAX_STANZE = 16;
export const LETTERE = 'ABCDEFGHIJKLMNOP';
export const TIPI_PORTA = ['aperta', 'chiave', 'crepata', 'sbarrata', 'boss'];
export const AZIONI_BOSS = {
  colpo: 'Ti carica a testa bassa.',
  polvere: 'Un ruggito ti stordisce: -1D alla prossima mossa.',
  vola: 'Si alza in volo: per colpirlo serve Intuito.',
  cura: 'Si ritira in un angolo e riprende fiato: +1 cuore.',
};
export const PREMI = { gemme: 'Gemme', chiavi: 'Una chiave', chiave_boss: 'La chiave del boss', oggetto: "L'oggetto speciale", cuori_max: 'Un contenitore di cuori', energie_max: 'Un contenitore di energie' };

export function nuovoDungeon() {
  return {
    nome: 'Nuovo dungeon', intro: '', ingresso: 'A', oggetto: 'Lanterna',
    stanze: { A: { nome: 'Ingresso', x: 3, y: 7, punti: ["L'ingresso del dungeon."], vasi: 2 } },
    porte: [],
  };
}
export const bossPredefinito = (oggetto = '') => ({
  nome: 'Il Boss', cuori: 6, testo: '', debolezza: oggetto,
  azioni: ['colpo', 'polvere', 'cura'].map((tipo) => ({ tipo, testo: AZIONI_BOSS[tipo] })),
});

// stanze collegate da una porta (aperta o no) a partire dall'ingresso
function raggiungibili(def) {
  const visti = new Set([def.ingresso]), coda = [def.ingresso];
  while (coda.length) {
    const k = coda.shift();
    for (const p of def.porte) {
      const altra = p.a === k ? p.b : p.b === k ? p.a : null;
      if (altra && !visti.has(altra)) { visti.add(altra); coda.push(altra); }
    }
  }
  return visti;
}

export function controllaDungeon(def) {
  const errori = [], avvisi = [];
  const stanze = Object.entries(def.stanze || {});
  if (!def.nome?.trim()) errori.push('Dai un nome al dungeon.');
  if ((def.nome || '').length > 60) errori.push('Il nome del dungeon è troppo lungo (massimo 60 caratteri).');
  if ((def.intro || '').length > 400) errori.push("L'introduzione è troppo lunga (massimo 400 caratteri).");
  if (stanze.length < 2) errori.push('Servono almeno 2 stanze.');
  if (stanze.length > MAX_STANZE) errori.push(`Al massimo ${MAX_STANZE} stanze.`);
  if (!def.stanze?.[def.ingresso]) errori.push("Scegli quale stanza è l'ingresso.");
  const bossi = stanze.filter(([, s]) => s.sfida?.tipo === 'boss');
  if (bossi.length > 1) errori.push('Può esserci una sola stanza del boss.');
  for (const [k, s] of stanze) {
    const n = `Stanza ${k}`;
    if (!/^[A-Z]$/.test(k)) errori.push(`${n}: lettera non valida.`);
    if (!s.nome?.trim()) errori.push(`${n}: manca il nome.`);
    if ((s.nome || '').length > 40) errori.push(`${n}: nome troppo lungo (massimo 40 caratteri).`);
    if ((s.punti || []).length > 6) errori.push(`${n}: al massimo 6 righe di descrizione.`);
    if (!((s.vasi ?? 0) >= 0 && (s.vasi ?? 0) <= 6)) errori.push(`${n}: da 0 a 6 vasi.`);
    const f = s.sfida;
    if (f?.tipo === 'mostri') {
      if (!f.mostri?.length) errori.push(`${n}: aggiungi almeno un mostro.`);
      if (f.mostri?.length > 6) errori.push(`${n}: al massimo 6 mostri.`);
      if (f.mostri?.some((m) => !(m.cuori >= 1 && m.cuori <= 9))) errori.push(`${n}: ogni mostro ha da 1 a 9 cuori.`);
      if (f.mostri?.some((m) => !m.nome?.trim())) errori.push(`${n}: un mostro non ha il nome.`);
    } else if (f?.tipo === 'enigma') {
      if (!f.attributi?.length) errori.push(`${n}: scegli almeno un attributo per l'enigma.`);
      if (!(f.serve >= 1 && f.serve <= 6)) errori.push(`${n}: l'enigma chiede da 1 a 6 riuscite.`);
      if (!f.testo?.trim()) avvisi.push(`${n}: scrivi cosa bisogna fare per risolvere l'enigma.`);
    }
    if (s.forziere?.premio?.oggetto !== undefined && !s.forziere.premio.oggetto) errori.push(`${n}: scegli l'oggetto del forziere.`);
    if (s.forziere?.premio?.gemme !== undefined && !(s.forziere.premio.gemme >= 1)) errori.push(`${n}: quante gemme nel forziere?`);
    if (s.forziere?.dopo && !f) avvisi.push(`${n}: il forziere "si apre dopo la sfida", ma la stanza non ha sfide.`);
  }
  if (bossi.length === 1) {
    const b = def.boss || {};
    if (!b.nome?.trim() || b.nome.length > 40) errori.push('Il boss ha bisogno di un nome (massimo 40 caratteri).');
    if (!(b.cuori >= 1 && b.cuori <= 20)) errori.push('Il boss ha da 1 a 20 cuori.');
    if (!b.azioni?.length) errori.push('Scegli almeno una mossa del boss.');
    if (b.debolezza && !stanze.some(([, s]) => s.forziere?.premio?.oggetto === b.debolezza)) avvisi.push(`Nessun forziere contiene ${b.debolezza}: lo stordisce solo chi ce l'ha già.`);
  } else avvisi.push('Non c\'è un boss: il dungeon non si può completare e resta aperto fino alla data di chiusura.');
  for (const p of def.porte || []) {
    if (!def.stanze[p.a] || !def.stanze[p.b]) errori.push('Una porta collega una stanza che non c\'è più.');
    if (!TIPI_PORTA.includes(p.tipo)) errori.push(`Porta ${p.a}–${p.b}: tipo sconosciuto.`);
    if (p.tipo === 'sbarrata') {
      const s = def.stanze[p.apre];
      if (!s) errori.push(`Porta sbarrata ${p.a}–${p.b}: scegli la stanza che la apre.`);
      else if (!s.sfida || s.sfida.tipo === 'boss') errori.push(`Porta sbarrata ${p.a}–${p.b}: la stanza ${p.apre} non ha un enigma o dei mostri da superare.`);
    }
  }
  if (errori.length) return { errori, avvisi };
  const raggiunte = raggiungibili(def);
  const isolate = stanze.map(([k]) => k).filter((k) => !raggiunte.has(k));
  if (isolate.length) avvisi.push(`Nessuna porta porta a ${isolate.join(', ')}: dall'ingresso non ci si arriva.`);
  const conChiave = def.porte.filter((p) => p.tipo === 'chiave').length;
  const chiavi = stanze.filter(([, s]) => s.forziere?.premio?.chiavi).length + stanze.filter(([, s]) => s.sfida?.tipo === 'mostri' && s.sfida.chiave).length;
  if (conChiave > chiavi) avvisi.push(`${conChiave} ${conChiave === 1 ? 'porta chiusa' : 'porte chiuse'} a chiave ma solo ${chiavi} ${chiavi === 1 ? 'chiave' : 'chiavi'} nel dungeon: servono quelle degli eroi.`);
  const portaBoss = def.porte.some((p) => p.tipo === 'boss'), chiaveBoss = stanze.some(([, s]) => s.forziere?.premio?.chiave_boss);
  if (portaBoss && !chiaveBoss) errori.push('C\'è la grande porta del boss ma nessun forziere con la chiave del boss.');
  if (!portaBoss && chiaveBoss) avvisi.push('C\'è la chiave del boss ma nessuna grande porta da aprire.');
  if (def.porte.some((p) => p.tipo === 'crepata') && !stanze.some(([, s]) => s.vasi > 0)) avvisi.push('I muri crepati si aprono solo con le bombe e non ci sono vasi (che a volte ne danno una): servono le bombe degli eroi.');
  return { errori, avvisi };
}

// toglie i campi vuoti prima di salvare o aprire
export function pulisciDungeon(def) {
  const d = structuredClone(def);
  d.nome = d.nome.trim(); d.intro = (d.intro || '').trim();
  for (const s of Object.values(d.stanze)) {
    s.nome = s.nome.trim();
    s.punti = (s.punti || []).map((p) => p.trim()).filter(Boolean);
    if (!s.vasi) delete s.vasi;
    if (!s.buio) delete s.buio;
    if (!s.sfida) delete s.sfida;
    if (!s.forziere) delete s.forziere;
    if (s.sfida?.tipo === 'mostri' && !s.sfida.testo?.trim()) s.sfida.testo = s.sfida.mostri.length === 1 ? `${s.sfida.mostri[0].nome} attacca appena entri.` : `${s.sfida.mostri.length} mostri attaccano appena entri.`;
  }
  if (!Object.values(d.stanze).some((s) => s.sfida?.tipo === 'boss')) delete d.boss;
  d.porte = d.porte.map(({ a, b, tipo, nascosta, apre }) => ({ a, b, tipo, ...(nascosta ? { nascosta: true } : {}), ...(tipo === 'sbarrata' ? { apre } : {}) }));
  return d;
}
