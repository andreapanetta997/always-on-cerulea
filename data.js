// Dati di gioco (riassunti brevi dal manuale, per uso privato del gruppo)

export const STIRPI = {
  Elfo:       { arma: 'Spada',    mod: {},                       speciale: 'Spendi 1 energia prima di un tiro: +1D.' },
  Aviano:     { arma: 'Lancia',   mod: {},                       speciale: 'Spendi 1 energia: lungo salto e planata.' },
  Geone:      { arma: 'Clava',    mod: { forza: 1, coraggio: -1 }, speciale: 'Spendi 1 energia: eviti di perdere un cuore.' },
  Acquariano: { arma: 'Tridente', mod: {},                       speciale: 'Spendi 1 energia: nuoti a lungo sott\'acqua o attacchi in acqua.' },
  Piantide:   { arma: 'Pugnale',  mod: { forza: -1, coraggio: 1 }, speciale: 'Spendi 1 energia: invisibile finché resti immobile.' },
};

export const OGGETTI_SPECIALI = [
  { nome: 'Lanterna',        desc: 'Illumina i luoghi bui, può incenerire oggetti.' },
  { nome: 'Arco',            desc: 'Arma a distanza, ogni freccia costa 1 gemma.' },
  { nome: 'Boomerang',       desc: 'Recupera oggetti piccoli lontani; stordisce i mostri.' },
  { nome: 'Mantello Magico', desc: '1 energia: invulnerabile per questo round e il prossimo.' },
];

export const ATTRIBUTI = {
  forza:    { nome: 'Forza',    uso: 'spingere, attaccare, sollevare, distruggere' },
  coraggio: { nome: 'Coraggio', uso: 'saltare, difendersi, scalare, resistere' },
  intuito:  { nome: 'Intuito',  uso: 'scoprire, sparare, aggiustare, persuadere' },
};

export const NOMI = ['Iros','Reglo','Eko','Mila','Kodu','Onola','Riya','Alon','Rhys','Eri','Nessa','Lomio','Kinela','Jevo','Ethali','Rinu'];
export const COLORI = ['Marroni','Rossi','Arancioni','Gialli','Lime','Verdi','Verde ottanio','Ciano','Blu','Indaco','Viola','Magenta','Rosa','Bianchi','Grigi','Neri'];

export const LUOGHI = [
  'Borgo Cittadella', 'Villaggio Penna', 'Boscombroso', 'Lago del Campione', 'Monte Oblio',
  'Deserto dei Predoni', 'Palude della Viverna', 'Picchi Ghiacciati', 'Cittadella Ceruleana',
];

// Tabella "Contenuto delle Aree" (DD): peculiarità e ostacolo, in breve
export const PECULIARITA = {
  11: 'un vecchio cimitero', 12: 'le rovine di un villaggio', 13: 'una statua misteriosa', 14: 'una casa abbandonata',
  21: 'un abitante del posto', 22: 'un piccolo villaggio', 23: 'un negozio', 24: 'la capanna di una strega',
  31: 'una casa da gioco', 32: 'una chiave particolare', 33: 'un monumento di pietra con un testo inciso', 34: 'un portale verso un\'altra area',
  41: 'una caverna con un forziere', 42: 'un piccolo dungeon', 43: 'una fontana di fatine', 44: 'due meraviglie insieme',
};
export const OSTACOLI = {
  11: 'lo sorveglia un miniboss', 12: 'è infestato da mostri', 13: 'ci sono mostri nei dintorni', 14: 'dentro si sentono dei mostri',
  21: 'serve una chiave particolare', 22: 'serve un rituale (offrire un pesce, cantare, aspettare mezzanotte)', 23: 'serve un oggetto specifico', 24: 'è fuori portata, su una sporgenza o oltre un burrone',
  31: 'è nascosto (sottoterra, tra la vegetazione, dietro un muro crepato)', 32: 'è in fondo a un labirinto', 33: 'la strada è bloccata (massi, ponte rotto, animale addormentato)', 34: 'un guardiano chiede un pedaggio',
  41: 'è difficile da raggiungere (oltre l\'acqua o un burrone)', 42: 'nasconde una trappola o una maledizione', 43: 'un abitante testardo non ti fa passare', 44: 'nessun ostacolo',
};

export const tiraDD = () => (1 + Math.floor(Math.random() * 4)) * 10 + (1 + Math.floor(Math.random() * 4));

// Tipi di effetto che il master può assegnare a un esito
export const EFFETTI = {
  cuori:       { nome: 'Cuori',              icona: '♥', num: true },
  energie:     { nome: 'Energie',            icona: '✦', num: true },
  gemme:       { nome: 'Gemme',              icona: '◆', num: true },
  chiavi:      { nome: 'Chiavi',             icona: '⚿', num: true },
  spuntini:    { nome: 'Spuntini',           icona: '🍎', num: true },
  pasti:       { nome: 'Pasti',              icona: '🍖', num: true },
  cuori_max:   { nome: 'Contenitore di cuori', icona: '❤', num: true },
  energie_max: { nome: 'Contenitore di energie', icona: '✧', num: true },
  frammenti:   { nome: 'Frammenti della Trinità', icona: '▲', num: true },
  oggetti_add: { nome: 'Ottiene oggetto',    icona: '+', num: false },
  oggetti_remove: { nome: 'Perde oggetto',   icona: '−', num: false },
  segni_add:   { nome: 'Nuovo segno (indizio, debito, alleato…)', icona: '✎', num: false },
  segni_remove:{ nome: 'Rimuovi segno',      icona: '✗', num: false },
};

// Esempi pronti da cui partire
export const MODELLI = [
  {
    titolo: 'La cassa nel bosco',
    luogo: 'Boscombroso',
    scenario: 'Tra la nebbia del Boscombroso inciampi in una vecchia cassa coperta di muschio. Il coperchio è incastrato e da qualche parte, vicino, senti un ramo spezzarsi.',
    opzioni: [
      { testo: 'Forzo il coperchio', attributo: 'forza', esiti: {
        fallimento: { testo: 'Il coperchio non cede e ti scortichi le mani. Mentre ti allontani qualcosa ti morde la caviglia.', effetti: { cuori: -1 } },
        parziale:   { testo: 'Il coperchio salta via con un tonfo: dentro c\'è una chiave arrugginita. Il rumore però ha attirato uno slime, che ti colpisce prima di sparire tra i cespugli.', effetti: { chiavi: 1, cuori: -1 } },
        successo:   { testo: 'Con un colpo secco apri la cassa: una chiave e qualche gemma luccicante!', effetti: { chiavi: 1, gemme: 10 } },
      } },
      { testo: 'Osservo i dintorni prima di toccarla', attributo: 'intuito', esiti: {
        fallimento: { testo: 'Non noti nulla di strano. Quando ti volti, la cassa è sparita: era un\'illusione.', effetti: {} },
        parziale:   { testo: 'Noti delle impronte di goblin attorno alla cassa. Era un\'esca: la lasci lì, ma ora sai che c\'è un accampamento vicino.', effetti: { segni_add: ['Accampamento goblin nel Boscombroso'] } },
        successo:   { testo: 'Scopri un filo teso: una trappola. La disinneschi e apri la cassa in sicurezza. Dentro, una chiave e un pasto ben conservato.', effetti: { chiavi: 1, pasti: 1 } },
      } },
      { testo: 'La lascio stare e proseguo', esito: { testo: 'Prosegui senza voltarti. Poco più avanti trovi un cespuglio di bacche: uno spuntino gratis.', effetti: { spuntini: 1 } } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'La strega sulla sporgenza',
    luogo: 'Palude della Viverna',
    scenario: 'Dall\'alto di una sporgenza fangosa una strega ti chiama: «Pozioni, giovane eroe! Ma niente è gratis…». Il sentiero per salire è scivoloso.',
    opzioni: [
      { testo: 'Mi arrampico fino a lei', attributo: 'coraggio', esiti: {
        fallimento: { testo: 'Scivoli nel fango e torni giù malconcio. La strega ride.', effetti: { cuori: -1 } },
        parziale:   { testo: 'Arrivi in cima stremato. La strega ti vende una pozione di cuori per 10 gemme.', effetti: { gemme: -10, oggetti_add: ['Pozione di cuori'], energie: -1 } },
        successo:   { testo: 'Arrivi in cima con un balzo. Colpita, la strega ti regala una pozione.', effetti: { oggetti_add: ['Pozione di cuori'] } },
      } },
      { testo: 'Le chiedo un favore in cambio di una pozione', esito: { testo: 'La strega ti lancia una pozione. «Mi dovrai un favore…»', effetti: { oggetti_add: ['Pozione di energie'], segni_add: ['Debito con la strega della palude'] } } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'Voci al villaggio',
    luogo: 'Villaggio Penna',
    scenario: 'All\'osteria di Villaggio Penna un vecchio pescatore giura di aver visto una luce accendersi in cima alla Torre del Lago, a mezzanotte. Ti fissa: vuole qualcosa in cambio della storia completa.',
    opzioni: [
      { testo: 'Gli offro 5 gemme', esito: { testo: '«La porta si apre solo a chi suona la campana dell\'isola», sussurra.', effetti: { gemme: -5, segni_add: ['La Torre del Lago si apre suonando la campana dell\'isola'] } } },
      { testo: 'Provo a convincerlo con le chiacchiere', attributo: 'intuito', esiti: {
        fallimento: { testo: 'Il vecchio si offende e se ne va.', effetti: {} },
        parziale:   { testo: 'Ti racconta qualcosa, ma confuso: «una campana… su un\'isola…»', effetti: { segni_add: ['Indizio: una campana su un\'isola del lago'] } },
        successo:   { testo: 'Ride e ti racconta tutto, offrendoti pure da mangiare.', effetti: { pasti: 1, segni_add: ['La Torre del Lago si apre suonando la campana dell\'isola'] } },
      } },
    ],
    risposta_libera: true,
  },
];

// 8 colori per stirpe (Colore 1-8): tingono la zona magenta degli sprite
export const COLORI_STIRPE = {
  Elfo: ['#3f7a3a', '#a8b850', '#e8d0a0', '#5aa040', '#8ac070', '#2a3a6a', '#6a5040', '#e0e0d8'],
  Aviano: ['#c8322e', '#e05a2a', '#5a3a6a', '#2f5fd0', '#3a8af0', '#8ad0f0', '#d8d8e0', '#8a5a3a'],
  Geone: ['#8a8a96', '#6a6a78', '#a8a4a0', '#5a7a5a', '#9a9aa8', '#7a6a8a', '#a070c0', '#8a7a60'],
  Acquariano: ['#2f6fd0', '#3a9ae0', '#3ac8e0', '#2ab0b0', '#3a5ad0', '#4a3aa0', '#8a4ac0', '#a050c0'],
  Piantide: ['#3f8a2a', '#6aa83a', '#7a5a3a', '#d080a0', '#f0a0c0', '#e8772a', '#f0c83a', '#c8a040'],
};
