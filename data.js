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
  cuori:       { nome: 'Cuori',              icona: '♥', num: true, pix: 'cuore' },
  energie:     { nome: 'Energie',            icona: '✦', num: true, pix: 'energia' },
  gemme:       { nome: 'Gemme',              icona: '◆', num: true, pix: 'gemma' },
  chiavi:      { nome: 'Chiavi',             icona: '⚿', num: true, pix: 'chiave' },
  spuntini:    { nome: 'Spuntini',           icona: '🍎', num: true, pix: 'mela' },
  pasti:       { nome: 'Pasti',              icona: '🍖', num: true, pix: 'carne' },
  bombe:       { nome: 'Bombe',              icona: '💣', num: true, pix: 'bomba' },
  cuori_max:   { nome: 'Contenitore di cuori', icona: '❤', num: true, pix: 'cuore_max' },
  energie_max: { nome: 'Contenitore di energie', icona: '✧', num: true, pix: 'energia_max' },
  frammenti:   { nome: 'Frammenti della Trinità', icona: '▲', num: true, pix: 'frammento' },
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
  // ---- Borgo Cittadella ----
  {
    titolo: 'Il borseggiatore',
    luogo: 'Borgo Cittadella',
    scenario: "Al mercato del Borgo un ragazzino ti urta e scappa tra le bancarelle. Un attimo dopo ti accorgi che la borsa delle gemme è più leggera.",
    opzioni: [
      { testo: 'Lo inseguo tra la folla', attributo: 'coraggio', esiti: {
        fallimento: { testo: "Inciampi in una cesta di cavoli e il ladro sparisce. Ridono tutti, tranne te.", effetti: { gemme: -10 } },
        parziale:   { testo: "Lo acchiappi per il colletto, ma metà delle gemme è già finita in un tombino.", effetti: { gemme: -5 } },
        successo:   { testo: "Lo blocchi in un vicolo. In lacrime ti restituisce tutto e ti rivela un passaggio segreto sotto le mura.", effetti: { segni_add: ['Passaggio sotto le mura del Borgo'] } },
      } },
      { testo: 'Chiamo le guardie', esito: { testo: "Le guardie alzano le spalle: «Succede tutti i giorni». Le gemme sono perse.", effetti: { gemme: -10 } } },
      { testo: 'Lo lascio andare: ha l\'aria affamata', esito: { testo: "Più tardi il ragazzino ti ritrova e ti regala una vecchia chiave «trovata per caso». Hai un amico nel Borgo.", effetti: { gemme: -10, chiavi: 1, segni_add: ['Amico: il piccolo ladro del Borgo'] } } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'La locanda piena',
    luogo: 'Borgo Cittadella',
    scenario: "È notte e piove. L'unica locanda aperta ha un solo letto libero, e un viandante incappucciato lo vuole quanto te.",
    opzioni: [
      { testo: 'Gli offro di dividere il pasto e la stanza', esito: { testo: "Il viandante è un cartografo. In cambio dell'ospitalità ti segna sulla mappa un sentiero nascosto.", effetti: { pasti: -1, segni_add: ['Sentiero nascosto indicato dal cartografo'] } } },
      { testo: 'Sfido il viandante a braccio di ferro per il letto', attributo: 'forza', esiti: {
        fallimento: { testo: "Perdi e dormi nella stalla. Ti svegli indolenzito.", effetti: { energie: -1 } },
        parziale:   { testo: "Pareggio. Dormite schiena contro schiena: non riposi granché.", effetti: {} },
        successo:   { testo: "Vinci e dormi come un sasso. Ti svegli in piena forma.", effetti: { cuori: 1, energie: 1 } },
      } },
    ],
    risposta_libera: true,
  },
  // ---- Villaggio Penna ----
  {
    titolo: 'La gallina dalle uova d\'oro',
    luogo: 'Villaggio Penna',
    scenario: "Una contadina di Villaggio Penna è disperata: la sua gallina migliore è scappata nel campo dei girasoli giganti. «Ti pago in uova!»",
    opzioni: [
      { testo: 'Cerco la gallina tra i girasoli', attributo: 'intuito', esiti: {
        fallimento: { testo: "Giri a vuoto per ore. Torni a mani vuote e con il naso pieno di polline.", effetti: { energie: -1 } },
        parziale:   { testo: "La trovi dopo un bel po'. La contadina ti ringrazia con una frittata.", effetti: { spuntini: 1 } },
        successo:   { testo: "La trovi subito: covava un uovo dorato! La contadina insiste che lo tenga tu.", effetti: { pasti: 1, gemme: 15 } },
      } },
      { testo: 'Le dico che ho altro da fare', esito: { testo: "La contadina sospira. Nel villaggio la voce gira in fretta…", effetti: {} } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'La gara di lancio',
    luogo: 'Villaggio Penna',
    scenario: "In piazza si tiene la gara annuale di lancio della zucca. Il premio è un sacchetto di gemme, l'iscrizione costa 5 gemme.",
    opzioni: [
      { testo: 'Mi iscrivo e lancio con tutte le forze', attributo: 'forza', esiti: {
        fallimento: { testo: "La zucca ti scivola e finisce sul tetto del sindaco. Applausi ironici.", effetti: { gemme: -5 } },
        parziale:   { testo: "Arrivi secondo: ti rimborsano l'iscrizione e ti danno una fetta di torta.", effetti: { spuntini: 1 } },
        successo:   { testo: "Lancio record! Vinci il sacchetto e l'ammirazione del villaggio.", effetti: { gemme: 20 } },
      } },
      { testo: 'Guardo la gara mangiando qualcosa', esito: { testo: "Ti godi lo spettacolo e una pannocchia arrostita.", effetti: { spuntini: 1, gemme: -2 } } },
    ],
    risposta_libera: false,
  },
  // ---- Boscombroso ----
  {
    titolo: 'Il cerchio di funghi',
    luogo: 'Boscombroso',
    scenario: "In una radura del Boscombroso trovi un cerchio perfetto di funghi luminosi. Nell'aria c'è una musica leggera, ma non vedi nessuno suonare.",
    opzioni: [
      { testo: 'Entro nel cerchio', attributo: 'coraggio', esiti: {
        fallimento: { testo: "Ti gira la testa e ti risvegli ore dopo, fuori dal bosco, senza qualche gemma.", effetti: { gemme: -5, energie: -1 } },
        parziale:   { testo: "Per un attimo vedi minuscole fate danzare. Ti lasciano un dono, poi svaniscono.", effetti: { energie: 1 } },
        successo:   { testo: "Le fate ti accolgono nella danza e ti donano un piccolo cuore di cristallo.", effetti: { cuori_max: 1, segni_add: ['Benedizione delle fate del Boscombroso'] } },
      } },
      { testo: 'Raccolgo qualche fungo', esito: { testo: "I funghi si spengono appena li tocchi. Sono comunque commestibili… credo.", effetti: { spuntini: 2 } } },
      { testo: 'Giro largo', esito: { testo: "Meglio non disturbare. Prosegui tranquillo.", effetti: {} } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'Il lupo ferito',
    luogo: 'Boscombroso',
    scenario: "Un grosso lupo grigio è intrappolato in una tagliola. Ringhia, ma ha gli occhi stanchi.",
    opzioni: [
      { testo: 'Provo ad aprire la tagliola', attributo: 'coraggio', esiti: {
        fallimento: { testo: "Il lupo ti morde prima di capire che vuoi aiutarlo, poi scappa zoppicando.", effetti: { cuori: -1 } },
        parziale:   { testo: "Lo liberi con qualche graffio. Il lupo ti fissa a lungo, poi sparisce.", effetti: { cuori: -1, segni_add: ['Il lupo grigio ti deve la vita'] } },
        successo:   { testo: "Lo liberi senza un graffio. Il lupo ti segue per un tratto, come una guardia.", effetti: { segni_add: ['Alleato: il lupo grigio del Boscombroso'] } },
      } },
      { testo: 'Gli lancio un pasto e mi allontano', esito: { testo: "Il lupo mangia e si calma. Forse qualcun altro lo libererà.", effetti: { pasti: -1 } } },
    ],
    risposta_libera: true,
  },
  // ---- Lago del Campione ----
  {
    titolo: 'Il pescatore e il pesce parlante',
    luogo: 'Lago del Campione',
    scenario: "Un pescatore ti chiama dalla riva: ha preso un pesce che giura di poter esaudire un desiderio se lo liberi. Il pescatore però vuole 10 gemme per lasciarlo andare.",
    opzioni: [
      { testo: 'Pago e libero il pesce', esito: { testo: "Il pesce ti strizza l'occhio e sputa una chiave d'argento prima di tuffarsi.", effetti: { gemme: -10, chiavi: 1 } } },
      { testo: 'Provo a capire se il pesce dice la verità', attributo: 'intuito', esiti: {
        fallimento: { testo: "Ti convinci che è una truffa e te ne vai. Poco dopo senti un tuffo e una risata.", effetti: {} },
        parziale:   { testo: "Il pesce ti sussurra un segreto sul lago, ma il pescatore se lo tiene.", effetti: { segni_add: ['Sul fondo del lago c\'è una porta di pietra'] } },
        successo:   { testo: "Capisci che il pesce è un mago trasformato. Lo liberi convincendo il pescatore, e il mago ti ricompensa.", effetti: { energie_max: 1 } },
      } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'La barca alla deriva',
    luogo: 'Lago del Campione',
    scenario: "Una barca vuota galleggia a qualche bracciata dalla riva. Sul fondo luccica qualcosa.",
    opzioni: [
      { testo: 'Nuoto fino alla barca', attributo: 'forza', esiti: {
        fallimento: { testo: "L'acqua è gelida e la corrente ti respinge. Torni a riva tremando.", effetti: { cuori: -1 } },
        parziale:   { testo: "La raggiungi a fatica: dentro c'è solo una lanterna rotta e qualche gemma.", effetti: { gemme: 5, energie: -1 } },
        successo:   { testo: "La raggiungi e la porti a riva. Dentro, un forziere con una chiave e delle gemme.", effetti: { chiavi: 1, gemme: 10 } },
      } },
      { testo: 'Aspetto che la corrente la porti a riva', esito: { testo: "Dopo un'ora la barca si arena. Qualcuno è stato più veloce: resta solo una corda.", effetti: { oggetti_add: ['Corda'] } } },
    ],
    risposta_libera: true,
  },
  // ---- Monte Oblio ----
  {
    titolo: 'Il ponte di corda',
    luogo: 'Monte Oblio',
    scenario: "Sulle pendici del Monte Oblio un ponte di corda sfilacciato attraversa un burrone. Dall'altra parte, l'imbocco di una grotta.",
    opzioni: [
      { testo: 'Attraverso il ponte', attributo: 'coraggio', esiti: {
        fallimento: { testo: "Un'asse cede, resti appeso e risali a fatica. Torni indietro.", effetti: { cuori: -1, energie: -1 } },
        parziale:   { testo: "Arrivi dall'altra parte con il cuore in gola. Nella grotta trovi delle gemme.", effetti: { gemme: 10, energie: -1 } },
        successo:   { testo: "Attraversi come se nulla fosse. Nella grotta c'è un piccolo forziere.", effetti: { gemme: 10, chiavi: 1 } },
      } },
      { testo: 'Cerco un altro passaggio', attributo: 'intuito', esiti: {
        fallimento: { testo: "Perdi ore tra le rocce senza trovare nulla.", effetti: { energie: -1 } },
        parziale:   { testo: "Trovi un sentiero lungo e faticoso, ma sicuro.", effetti: { spuntini: -1 } },
        successo:   { testo: "Scopri una scala scavata nella roccia, nascosta dall'erba. Qualcuno l'ha usata di recente.", effetti: { segni_add: ['Scala segreta sul Monte Oblio'] } },
      } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'L\'eremita della vetta',
    luogo: 'Monte Oblio',
    scenario: "Un vecchio eremita vive in una capanna di pietra. Dice di poterti insegnare a respirare come la montagna, ma solo se gli porti legna per l'inverno.",
    opzioni: [
      { testo: 'Spacco la legna per lui', attributo: 'forza', esiti: {
        fallimento: { testo: "Ti si spezza l'ascia e l'eremita ti caccia borbottando.", effetti: { energie: -1 } },
        parziale:   { testo: "Lavori fino a sera. L'eremita ti insegna qualcosa, ma sei esausto.", effetti: { energie: -1, segni_add: ['Allenamento con l\'eremita (a metà)'] } },
        successo:   { testo: "La catasta è perfetta. L'eremita mantiene la promessa.", effetti: { energie_max: 1 } },
      } },
      { testo: 'Gli offro un pasto invece del lavoro', esito: { testo: "L'eremita accetta e ti racconta storie sulla vetta, dove la terra fuma.", effetti: { pasti: -1, segni_add: ['Sulla vetta del Monte Oblio la terra fuma'] } } },
    ],
    risposta_libera: true,
  },
  // ---- Deserto dei Predoni ----
  {
    titolo: 'Il miraggio',
    luogo: 'Deserto dei Predoni',
    scenario: "Dopo ore sotto il sole vedi un'oasi con palme e acqua limpida. Potrebbe essere vera… o un miraggio.",
    opzioni: [
      { testo: 'Corro verso l\'oasi', attributo: 'intuito', esiti: {
        fallimento: { testo: "Era un miraggio. Ti ritrovi più lontano dal sentiero, assetato.", effetti: { cuori: -1, energie: -1 } },
        parziale:   { testo: "L'oasi è vera, ma piccola: bevi e riposi un po'.", effetti: { energie: 1 } },
        successo:   { testo: "L'oasi è vera e c'è un mercante che riposa all'ombra: ti offre datteri in cambio di compagnia.", effetti: { cuori: 1, spuntini: 2 } },
      } },
      { testo: 'Mangio qualcosa e resto sul sentiero', esito: { testo: "Prudenza: ti fermi all'ombra di una roccia e recuperi le forze.", effetti: { spuntini: -1, energie: 1 } } },
    ],
    risposta_libera: false,
  },
  {
    titolo: 'Il pedaggio dei predoni',
    luogo: 'Deserto dei Predoni',
    scenario: "Tre predoni a cavallo di lucertole giganti ti sbarrano la strada. «Pedaggio: 15 gemme. Oppure provaci.»",
    opzioni: [
      { testo: 'Pago il pedaggio', esito: { testo: "I predoni intascano e ti lasciano passare, ridendo.", effetti: { gemme: -15 } } },
      { testo: 'Li affronto', attributo: 'forza', esiti: {
        fallimento: { testo: "Sono troppi. Ti prendono le gemme e anche qualcosa in più.", effetti: { cuori: -1, gemme: -15 } },
        parziale:   { testo: "Ne metti in fuga due, il terzo ti ferisce prima di scappare.", effetti: { cuori: -1 } },
        successo:   { testo: "Li metti in fuga tutti! Uno lascia cadere una mappa del loro nascondiglio.", effetti: { segni_add: ['Mappa del nascondiglio dei predoni'] } },
      } },
      { testo: 'Racconto che sono un messaggero del Re', attributo: 'intuito', esiti: {
        fallimento: { testo: "Non ci cascano. Pedaggio doppio per la bugia.", effetti: { gemme: -20 } },
        parziale:   { testo: "Esitano, ti fanno lo sconto.", effetti: { gemme: -5 } },
        successo:   { testo: "Impalliditi, ti scortano fino al confine del deserto.", effetti: {} },
      } },
    ],
    risposta_libera: true,
  },
  // ---- Palude della Viverna ----
  {
    titolo: 'Le luci nella nebbia',
    luogo: 'Palude della Viverna',
    scenario: "Nella nebbia della palude si accendono piccole luci azzurre che sembrano indicarti una strada.",
    opzioni: [
      { testo: 'Seguo le luci', attributo: 'intuito', esiti: {
        fallimento: { testo: "Le luci ti portano dritto in una pozza di fango. Ne esci a fatica.", effetti: { cuori: -1 } },
        parziale:   { testo: "Ti portano a un vecchio altare: sopra c'è un'offerta di gemme. Ne prendi qualcuna.", effetti: { gemme: 5 } },
        successo:   { testo: "Le luci sono spiriti gentili: ti guidano a una scorciatoia e a una chiave sepolta.", effetti: { chiavi: 1, segni_add: ['Scorciatoia nella Palude della Viverna'] } },
      } },
      { testo: 'Le ignoro e seguo il mio istinto', esito: { testo: "Ci metti il doppio, ma arrivi asciutto.", effetti: { energie: -1 } } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'L\'uovo di viverna',
    luogo: 'Palude della Viverna',
    scenario: "Tra le canne trovi un nido con un uovo enorme, a scaglie verdi. È ancora caldo. In lontananza si sente un verso acuto.",
    opzioni: [
      { testo: 'Prendo l\'uovo', attributo: 'coraggio', esiti: {
        fallimento: { testo: "La madre arriva prima che tu possa scappare. Lasci l'uovo e fuggi ferito.", effetti: { cuori: -2 } },
        parziale:   { testo: "Scappi con l'uovo, inseguito da urla furiose. Ora la viverna ti cerca.", effetti: { oggetti_add: ['Uovo di viverna'], segni_add: ['La viverna ti dà la caccia'] } },
        successo:   { testo: "Ti allontani in silenzio con l'uovo. Nessuno ti ha visto.", effetti: { oggetti_add: ['Uovo di viverna'] } },
      } },
      { testo: 'Lo lascio e mi allontano in fretta', esito: { testo: "Saggia scelta. Sulla via del ritorno trovi delle bacche di palude.", effetti: { spuntini: 1 } } },
    ],
    risposta_libera: true,
  },
  // ---- Picchi Ghiacciati ----
  {
    titolo: 'La tormenta',
    luogo: 'Picchi Ghiacciati',
    scenario: "Una tormenta ti sorprende sui Picchi Ghiacciati. Il vento ulula e non vedi a un metro.",
    opzioni: [
      { testo: 'Scavo un riparo nella neve', attributo: 'forza', esiti: {
        fallimento: { testo: "Il riparo crolla due volte. Passi la notte al gelo.", effetti: { cuori: -1, energie: -1 } },
        parziale:   { testo: "Il riparo regge, ma fa un freddo cane.", effetti: { energie: -1 } },
        successo:   { testo: "Un riparo perfetto. Scavando trovi perfino un vecchio zaino congelato con dentro delle gemme.", effetti: { gemme: 10 } },
      } },
      { testo: 'Cammino controvento verso una luce lontana', attributo: 'coraggio', esiti: {
        fallimento: { testo: "La luce sparisce e ti perdi.", effetti: { cuori: -1 } },
        parziale:   { testo: "Raggiungi una baita vuota. Almeno sei al coperto.", effetti: {} },
        successo:   { testo: "Raggiungi la baita di un cacciatore che ti offre zuppa calda e un letto.", effetti: { cuori: 1, pasti: 1 } },
      } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'Lo specchio di ghiaccio',
    luogo: 'Picchi Ghiacciati',
    scenario: "In una caverna di ghiaccio trovi una parete liscia come uno specchio. Il tuo riflesso però non si muove come te.",
    opzioni: [
      { testo: 'Parlo al riflesso', attributo: 'intuito', esiti: {
        fallimento: { testo: "Il riflesso ti fa il verso e ti senti stranamente svuotato.", effetti: { energie: -1 } },
        parziale:   { testo: "Il riflesso ti sussurra una parola che non capisci… ancora.", effetti: { segni_add: ['Parola del riflesso: «Velath»'] } },
        successo:   { testo: "Il riflesso ti indica un punto della parete: dietro il ghiaccio c'è un frammento luminoso!", effetti: { segni_add: ['Un frammento luminoso è murato nel ghiaccio dei Picchi'] } },
      } },
      { testo: 'Rompo lo specchio', attributo: 'forza', esiti: {
        fallimento: { testo: "Le schegge di ghiaccio ti feriscono.", effetti: { cuori: -1 } },
        parziale:   { testo: "Lo specchio si incrina e il riflesso sparisce. Dietro, solo roccia.", effetti: {} },
        successo:   { testo: "Lo specchio esplode in polvere scintillante: in mezzo c'è una chiave di ghiaccio che non si scioglie.", effetti: { oggetti_add: ['Chiave di ghiaccio'] } },
      } },
      { testo: 'Esco subito dalla caverna', esito: { testo: "Meglio non scherzare con la magia. Fuori, il sole è tornato.", effetti: {} } },
    ],
    risposta_libera: true,
  },
  // ---- Cittadella Ceruleana ----
  {
    titolo: 'Ai piedi della barriera',
    luogo: 'Cittadella Ceruleana',
    scenario: "Ti avvicini alla barriera che avvolge la Cittadella. È tiepida al tatto e vibra come una corda. Una sentinella d'ombra pattuglia dall'altra parte.",
    opzioni: [
      { testo: 'Studio la barriera da vicino', attributo: 'intuito', esiti: {
        fallimento: { testo: "La sentinella ti vede: un lampo d'ombra ti colpisce prima che tu riesca a fuggire.", effetti: { cuori: -1 } },
        parziale:   { testo: "Noti che la barriera si affievolisce per un istante a ogni rintocco della campana della città.", effetti: { segni_add: ['La barriera vacilla ai rintocchi della campana'] } },
        successo:   { testo: "Capisci che la barriera è legata ai frammenti della Trinità: con tutti e tre si dissolverà.", effetti: { segni_add: ['La barriera cade riunendo la Trinità'] } },
      } },
      { testo: 'Lancio un sasso alla sentinella', esito: { testo: "Il sasso rimbalza sulla barriera e la sentinella si gira verso di te, lentamente. Meglio andarsene.", effetti: { energie: -1 } } },
    ],
    risposta_libera: true,
  },
  // ---- Strada ----
  {
    titolo: 'Il mercante ambulante',
    luogo: '',
    scenario: "Sulla strada incontri un mercante con un carretto pieno di cianfrusaglie. «Tutto a prezzi da amico!»",
    opzioni: [
      { testo: 'Compro una pozione (15 gemme)', esito: { testo: "La pozione è vera. Il mercante ti augura buon viaggio.", effetti: { gemme: -15, oggetti_add: ['Pozione di cuori'] } } },
      { testo: 'Compro un pasto (5 gemme)', esito: { testo: "Pane, formaggio e un sorriso.", effetti: { gemme: -5, pasti: 1 } } },
      { testo: 'Contratto sul prezzo di una mappa misteriosa', attributo: 'intuito', esiti: {
        fallimento: { testo: "Paghi troppo per una mappa disegnata da un bambino.", effetti: { gemme: -10 } },
        parziale:   { testo: "Prezzo giusto, ma la mappa è vaga.", effetti: { gemme: -5, segni_add: ['Mappa vaga di un tesoro sepolto'] } },
        successo:   { testo: "Te la regala pur di liberarsene. La mappa è autentica!", effetti: { segni_add: ['Mappa autentica di un tesoro sepolto'] } },
      } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'Il bivio',
    luogo: '',
    scenario: "Arrivi a un bivio. Il cartello è stato divelto. Un sentiero sale tra le rocce, l'altro scende verso un ruscello.",
    opzioni: [
      { testo: 'Prendo il sentiero in salita', attributo: 'forza', esiti: {
        fallimento: { testo: "Salita infinita e niente in cima. Torni indietro sfinito.", effetti: { energie: -1 } },
        parziale:   { testo: "Faticoso, ma dall'alto vedi bene dove andare.", effetti: {} },
        successo:   { testo: "In cima trovi un vecchio nido d'aquila con dentro delle gemme.", effetti: { gemme: 10 } },
      } },
      { testo: 'Scendo verso il ruscello', esito: { testo: "Ti rinfreschi e trovi delle more selvatiche.", effetti: { spuntini: 1 } } },
    ],
    risposta_libera: true,
  },
  {
    titolo: 'Il viandante ferito',
    luogo: '',
    scenario: "Sul ciglio della strada un viandante ferito ti chiede aiuto. Dice di essere stato attaccato da goblin poco lontano.",
    opzioni: [
      { testo: 'Gli do uno spuntino e lo accompagno al villaggio', esito: { testo: "Il viandante è un fabbro. Per ringraziarti ti affila l'arma e ti promette un favore.", effetti: { spuntini: -1, segni_add: ['Il fabbro ti deve un favore'] } } },
      { testo: 'Vado a cercare i goblin', attributo: 'coraggio', esiti: {
        fallimento: { testo: "I goblin erano più di quanti pensassi. Ti ritiri con le ossa rotte.", effetti: { cuori: -2 } },
        parziale:   { testo: "Li metti in fuga, ma uno ti colpisce. Recuperi la borsa del viandante.", effetti: { cuori: -1, gemme: 10 } },
        successo:   { testo: "Li sbaragli e recuperi tutto il bottino rubato.", effetti: { gemme: 15, chiavi: 1 } },
      } },
    ],
    risposta_libera: true,
  },
];


// Terreno di ogni casella della mappa (img/mappa.png, 8 righe A–H × 16 colonne), un carattere per casella.
// V e C (villaggio e città) non sono disegnati sull'immagine: restano come luoghi di gioco.
export const ZONE = {
  A: 'MMMMMMGGWWRRNNNN',
  B: 'MMMMMGGGWWFRRRNN',
  C: 'MMMMGGGGGWFFWRRR',
  D: 'MMVGGGCGGWWWWGGG',
  E: 'MRRGGGCGGWWWGGFF',
  F: 'DDRRGGGGGGWGGFFF',
  G: 'DDDDPPPPRGGGFFFF',
  H: 'DDDDDPPPPGGFFFFF',
};
export const TERRENI = {
  M: { nome: 'Montagna', gioco: 'rocce' },
  R: { nome: 'Colline rocciose', gioco: 'rocce' },
  N: { nome: 'Picchi innevati', gioco: 'ghiaccio' },
  D: { nome: 'Deserto', gioco: 'scava' },
  F: { nome: 'Foresta', gioco: 'cespugli' },
  G: { nome: 'Prateria', gioco: 'cespugli' },
  P: { nome: 'Palude', gioco: 'luci' },
  W: { nome: 'Lago', gioco: 'pesca' },
  V: { nome: 'Villaggio', gioco: 'oste' },
  C: { nome: 'Città', gioco: 'oste' },
};
export const terrenoDi = (pos) => (pos ? ZONE[pos[0]]?.[+pos.slice(1) - 1] : null);

// Bottega: listino del manuale (pag. 13 e 28, oggetti generici pag. 29 a DD x10). Uguale a _listino() sul server:
// prezzi e tipi si cambiano in tutti e due i posti, il server decide quello che si paga davvero.
// tipo: cibo | pozione (in una bottiglia vuota, o si consuma subito) | bottiglia | contenitore | oggetto | borsa
export const BASE = ['spuntino', 'pasto', 'bomba'];
export const LISTINO = {
  spuntino: { nome: 'Spuntino', prezzo: 5,  tipo: 'cibo', pix: 'mela',  desc: 'Ripristina 1 cuore e 1 energia quando lo mangi.' },
  pasto:    { nome: 'Pasto',    prezzo: 10, tipo: 'cibo', pix: 'carne', desc: 'Ripristina 3 cuori e 3 energie quando lo mangi.' },
  bomba:    { nome: 'Bomba',    prezzo: 5,  tipo: 'cibo', pix: 'bomba', desc: 'Fa esplodere muri crepati o toglie 2 cuori a un mostro. Le bombe stanno tutte in una sacca da 1 slot.' },
  pozione_energie:  { nome: 'Pozione di energie',  prezzo: 20, tipo: 'pozione', pix: 'pozione_verde', effetti: { energie: 99 }, desc: 'Ripristina tutte le energie.' },
  pozione_cuori:    { nome: 'Pozione di cuori',    prezzo: 30, tipo: 'pozione', pix: 'pozione',       effetti: { cuori: 99 },   desc: 'Ripristina tutti i cuori.' },
  vespa:            { nome: 'Vespa',               prezzo: 40, tipo: 'pozione', pix: 'vespa',         effetti: {},              desc: 'Liberata dalla bottiglia: +1D ai tiri di combattimento per questo round e il prossimo.' },
  fatina:           { nome: 'Fatina',              prezzo: 40, tipo: 'pozione', pix: 'fatina',        effetti: { cuori: 99 },   desc: 'Ripristina tutti i cuori. In bottiglia si attiva da sola quando perdi i sensi.' },
  pozione_vitalita: { nome: 'Pozione di vitalità', prezzo: 50, tipo: 'pozione', pix: 'pozione_viola', effetti: { cuori: 99, energie: 99 }, desc: 'Ripristina tutti i cuori e le energie.' },
  bottiglia:        { nome: 'Bottiglia',           prezzo: 120, tipo: 'bottiglia', pix: 'bottiglia', desc: 'Può contenere una pozione, una vespa o una fatina. Occupa 1 slot.' },
  contenitore_energie: { nome: 'Contenitore di energie', prezzo: 100, tipo: 'contenitore', pix: 'energia_max', desc: '+1 energia massima e ripristina tutte le energie.' },
  contenitore_cuori:   { nome: 'Contenitore di cuori',   prezzo: 150, tipo: 'contenitore', pix: 'cuore_max',   desc: '+1 cuore massimo e ripristina tutti i cuori.' },
  g11: { nome: 'Chiave Particolare',   prezzo: 110, tipo: 'oggetto', pix: 'chiave', desc: 'Apre solo una serratura particolare.' },
  g13: { nome: 'Bracciale del Potere', prezzo: 130, tipo: 'oggetto', pix: 'scrigno', desc: '+1D ai tiri di Forza non in combattimento.' },
  g14: { nome: "Scudo dell'Eroe",      prezzo: 140, tipo: 'oggetto', pix: 'scrigno', desc: '+1D ai tiri di difendersi.' },
  g21: { nome: 'Verga da Rabdomante',  prezzo: 210, tipo: 'oggetto', pix: 'scrigno', desc: 'Vibra nelle stanze in cui è nascosto qualcosa.' },
  g22: { nome: 'Flauto Magico',        prezzo: 220, tipo: 'oggetto', pix: 'scrigno', desc: 'Evoca un portale per la città più vicina.' },
  borsa_grande: { nome: 'Borsa Grande', prezzo: 230, tipo: 'borsa', pix: 'borsa', desc: '8 slot invece di 4. Sostituisce la borsa piccola.' },
  g24: { nome: "Tunica dell'Eroe",     prezzo: 240, tipo: 'oggetto', pix: 'scrigno', desc: '+1D ai tiri di acrobazia non in combattimento.' },
  g31: { nome: 'Anello Elettrico',     prezzo: 310, tipo: 'oggetto', pix: 'scrigno', desc: "Immunità all'elettricità." },
  g32: { nome: 'Anello del Gelo',      prezzo: 320, tipo: 'oggetto', pix: 'scrigno', desc: 'Immunità al freddo.' },
  g33: { nome: 'Anello delle Fiamme',  prezzo: 330, tipo: 'oggetto', pix: 'scrigno', desc: 'Immunità al fuoco.' },
  g34: { nome: "Arco dell'Eroe",       prezzo: 340, tipo: 'oggetto', pix: 'scrigno', desc: '+1D ad attaccare a distanza. Frecce illimitate.' },
  g41: { nome: "Spada dell'Eroe",      prezzo: 410, tipo: 'oggetto', pix: 'scrigno', desc: '+1D ad attaccare in mischia.' },
  g42: { nome: "Armatura dell'Eroe",   prezzo: 420, tipo: 'oggetto', pix: 'scrigno', desc: 'Quando perdi un cuore, ne perdi mezzo.' },
  g43: { nome: 'Spada Grande',         prezzo: 430, tipo: 'oggetto', pix: 'scrigno', desc: 'Gli attacchi riusciti tolgono 2 cuori ai mostri.' },
  g44: { nome: 'Maschera da Mostro',   prezzo: 440, tipo: 'oggetto', pix: 'scrigno', desc: 'I mostri (non i boss) ti ignorano finché non attacchi.' },
  // extra dell'app (non nel manuale): solo dal mercante ambulante, diventano un segno che minigiochi e bestia consumano
  esca:    { nome: 'Esca luccicante',      prezzo: 5,  tipo: 'aiuto', pix: 'amo',      desc: 'Alla prossima pesca il galleggiante resta sotto il doppio del tempo.' },
  pala:    { nome: 'Pala robusta',         prezzo: 5,  tipo: 'aiuto', pix: 'pala',     desc: 'Nelle sabbie o sul ghiaccio il primo colpo è senza rischio.' },
  dado:    { nome: "Dado dell'oste",       prezzo: 5,  tipo: 'aiuto', pix: 'dado',     desc: "Con l'oste ritiri il tuo primo dado, una volta." },
  amuleto: { nome: 'Amuleto di corteccia', prezzo: 10, tipo: 'aiuto', pix: 'amuleto',  desc: 'Il primo contrattacco della bestia non ti toglie il cuore.' },
  mappa:   { nome: 'Mappa sgualcita',      prezzo: 10, tipo: 'aiuto', pix: 'mappa',    desc: 'Rivela la riga in cui è nascosto il tesoro della settimana.' },
};
export const EXTRA = ['esca', 'pala', 'dado', 'amuleto', 'mappa'];
// saldi del master: metà prezzo per difetto (come _prezzo sul server)
export const prezzoDelGiorno = (prezzo, saldi) => (saldi ? Math.floor(prezzo / 2) : prezzo);
// oggetti speciali (pag. 30): non si comprano, si vendono a DD x5 (come _speciali() sul server)
export const SPECIALI_DD = { 'Lanterna': 11, 'Arco': 12, 'Boomerang': 13, 'Mantello Magico': 14, 'Martello Grande': 21, 'Rampino': 22,
  'Stivali di Piume': 23, 'Ventaglio Magico': 24, 'Bastone del Controllo': 31, 'Lente della Verità': 32, 'Bastone del Fulmine': 33,
  'Bastone del Ghiaccio': 34, 'Bastone del Fuoco': 41, 'Scudo a Specchio': 42, 'Cappello Rimpicciolente': 43, 'Disco Fluttuante': 44 };
// quanto paga il mercante per un oggetto della borsa (come _valore_vendita sul server); null = non lo compra
export function valoreVendita(nome) {
  if (nome === 'Bottiglia vuota') return 60;
  if (nome.startsWith('Bottiglia: ')) { const x = Object.values(LISTINO).find((v) => v.nome === nome.slice(11)); return 60 + (x ? Math.floor(x.prezzo / 2) : 0); }
  const g = Object.values(LISTINO).find((v) => v.tipo === 'oggetto' && v.nome === nome);
  if (g) return Math.floor(g.prezzo / 2);
  return SPECIALI_DD[nome] ? SPECIALI_DD[nome] * 5 : null;
}
export const BOTTEGHE = {
  ambulante: { nome: 'Mercante ambulante', arrivo: 'È arrivato il mercante ambulante' },
  citta:     { nome: 'Bottega di città',   arrivo: 'La bottega di città è aperta' },
};

// ---------- ora italiana ----------
// L'app ragiona in ora italiana ovunque si trovi il telefono (ora legale compresa)
/** Istante (ISO o ms) scritto come "2026-12-24T21:00" in ora italiana, il formato di datetime-local. */
export const isoInRoma = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', dateStyle: 'short', timeStyle: 'short' }).format(new Date(t)).replace(' ', 'T');
/** Il contrario: "2026-12-24T21:00" in ora italiana diventa un ISO in UTC. Null se la data non è valida. */
export function romaInIso(locale) {
  const muro = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(locale) ? Date.parse(locale + ':00Z') : NaN;
  if (Number.isNaN(muro)) return null;
  let t = muro;
  for (let i = 0; i < 2; i++) t += muro - Date.parse(isoInRoma(t) + ':00Z'); // il secondo giro serve vicino al cambio d'ora
  return new Date(t).toISOString();
}
/** Istante leggibile in ora italiana: "gio 24 dic alle 21:00". */
export const dataRoma = (t) => {
  const f = (o) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o }).format(new Date(t));
  return `${f({ weekday: 'short', day: 'numeric', month: 'short' })} alle ${f({ hour: '2-digit', minute: '2-digit' })}`;
};
