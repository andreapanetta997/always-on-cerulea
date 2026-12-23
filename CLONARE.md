# Always On Cerulea · guida completa per clonare l'app

Questo documento serve a una nuova chat di Claude per **ricreare tutta l'app da zero** e poi trasformarla in un gioco nuovo (un dungeon a stanze con mostri). Contiene: cosa fa l'app, come è fatta, dove sta ogni cosa, come si rimette in piedi, le regole di gioco con i numeri, e cosa va sostituito nella versione nuova.

> **Per la nuova chat — leggi prima questo**
> 1. Il codice completo è nel repository GitHub privato `andreapanetta997/always-on-cerulea` (ramo `main`). Clonalo con `gh repo clone andreapanetta997/always-on-cerulea <nuova-cartella>`: il proprietario ha già fatto l'accesso a `gh` su questo PC.
> 2. **Non toccare il progetto originale**: crea un **nuovo** progetto Supabase, un **nuovo** progetto Vercel e un **nuovo** repository. L'app originale è in uso da un gruppo vero.
> 3. Il database si ricrea con `supabase/schema.sql`, la funzione delle notifiche con `supabase/functions/notifica/index.ts`. I passi sono nella sezione 4.
> 4. Leggi la sezione 9 prima di disegnare mostri e stanze.

---

## 1. Che cos'è

**Always On Cerulea** è una web app installabile sul telefono (PWA) per un gruppo che gioca a un gioco di ruolo da tavolo. Serve a giocare **tra una sessione e l'altra**:

- il **master** crea una campagna e manda ai singoli giocatori dei piccoli scenari ("eventi") con delle scelte;
- il **giocatore** sceglie dal telefono; se la scelta richiede un tiro, i dadi (d4) si tirano **sul server** e l'esito finisce direttamente sulla scheda dell'eroe;
- ogni giorno c'è un **minigioco** che dipende dal terreno della casella in cui si trova il gruppo sulla mappa;
- ci sono **giochi di gruppo**: la scelta della strada a votazione e la **bestia della settimana** da abbattere insieme;
- tutto arriva con **notifiche push**.

Indirizzo pubblico dell'originale: https://always-on-cerulea.vercel.app. Lingua dell'interfaccia: italiano. È pensata per il telefono, in verticale.

## 2. Tecnologie

| Parte | Cosa |
|---|---|
| Interfaccia | HTML + CSS + JavaScript (moduli ES), **nessun passaggio di build**, nessun framework |
| Libreria | `@supabase/supabase-js@2.49.4` caricata da `https://esm.sh` |
| Backend | **Supabase**: Postgres con sicurezza per riga (RLS), login, tempo reale (realtime), funzioni SQL, Edge Function, pg_cron, pg_net |
| Notifiche | Web Push con chiavi VAPID, inviate dalla Edge Function `notifica` (libreria `web-push`) |
| Hosting | **Vercel**, pubblicazione automatica a ogni push su `main` del repository GitHub (circa 30–45 s) |
| Font | Google Fonts `Press Start 2P` (titoli) e `VT323` (testo) |
| Grafica | pixel art disegnata **a mano come griglie di caratteri** in `sprite.js`, trasformate in SVG |

## 3. I file

| File | Cosa contiene |
|---|---|
| `index.html` | guscio della pagina: `#app`, `#toast`, carica `style.css` e `app.js` |
| `app.js` (~100 KB) | tutta l'app: stato, rotte, viste, azioni, chiamate a Supabase |
| `data.js` | dati di gioco: stirpi, oggetti, attributi, nomi, effetti, 23 modelli di evento, mappa a terreni |
| `sprite.js` | pixel art: `pixelArt()`, icone `ic()`, cuori, energie, scene dei minigiochi, lago, stemma, ritratti delle bestie |
| `style.css` | stile pixel (colori, finestre, schede in basso, scene, animazioni, dadi 3D) |
| `sw.js` | service worker: cache dell'interfaccia, notifiche push, apertura dell'app dalla notifica |
| `manifest.webmanifest` | nome, colori e icone per l'installazione |
| `icons/` | icone dell'app generate dallo stemma (192, 512, maskable, apple-touch, favicon) |
| `sprite/<stirpe>/<tipo>-<corporatura>.png` | immagini degli eroi per stirpe e aspetto (**vedi sezione 9: vanno sostituite**) |
| `vercel.json` | intestazioni HTTP (no-cache per `sw.js`) |
| `supabase/schema.sql` | **schema completo del database**: tabelle, funzioni, permessi, trigger, RLS, realtime, cron |
| `supabase/functions/notifica/index.ts` | **Edge Function delle notifiche** |
| `RIEPILOGO.md` | diario delle funzioni aggiunte, con le tabelle dei premi |
| `LEGGIMI.md` | istruzioni brevi per Vercel e Supabase |
| `.claude/`, `docs/`, `design/`, `production/`, `src/`, `studio-tests/`, `CLAUDE.md`, `README.md`, `UPGRADING.md`, `CHANGELOG.md` | il framework "Claude Code Game Studios" installato nella cartella: **non fa parte dell'app** e si può non copiare |
| `.env.local`, `.vercel/` | file locali di Vercel: **mai copiarli né pubblicarli** |

Il file `.vercelignore` esclude dal sito pubblicato tutto ciò che non serve all'app.

## 4. Rimettere in piedi una copia (passo per passo)

1. **Codice**: clona il repository in una cartella nuova, poi crea un repository GitHub nuovo e privato e collegalo (`git remote set-url origin ...`).
2. **Supabase**: crea un progetto nuovo (regione `eu-central-1` come l'originale).
   - Apri l'SQL editor ed esegui **tutto** `supabase/schema.sql`.
   - Genera le chiavi push: `npx web-push generate-vapid-keys`. Inseriscile:
     `insert into app_secrets values ('vapid_public','...'), ('vapid_private','...');`
   - Crea il segreto del cron: `insert into app_secrets values ('cron_secret', encode(gen_random_bytes(24),'hex'));`
   - Pubblica la Edge Function `notifica` dal file `supabase/functions/notifica/index.ts` con **verify_jwt = false**: la funzione controlla da sola chi la chiama.
   - Crea il promemoria serale con il comando `cron.schedule(...)` scritto in fondo a `schema.sql`, sostituendo l'id del progetto. Fai lo stesso con i due cron in fondo a `supabase/migrations/20261227_eventi_programmati.sql` (eventi programmati).
   - **Authentication → Providers → Email**: disattiva *Confirm email*, perché gli indirizzi email sono finti (vedi sotto).
   - **Authentication → URL Configuration**: *Site URL* = indirizzo Vercel della nuova app.
3. **App**: in `app.js`, righe 11–12, sostituisci `SUPABASE_URL` e `SUPABASE_KEY` con l'URL e la chiave pubblica (anon/publishable) del nuovo progetto.
4. **Vercel**: crea un progetto nuovo collegato al nuovo repository GitHub (framework "Other", nessun comando di build, cartella principale `/`). Ogni push su `main` pubblica.
5. **Nomi**: cambia nome e colori in `manifest.webmanifest`, `index.html` (title, theme-color), `sw.js` (nome della cache e titolo di default delle notifiche) e nella Edge Function (`APP`, `mailto:`).
6. **Account di prova**: crea dall'app l'utente con username `test`, così l'email diventa `test@always-on-cerulea.app`. Quell'indirizzo abilita il debug: se cambi il dominio delle email, cambialo in `app.js` (riga 9 e nel login), in `schema.sql` (`prova_minigioco`, `debug_gruppo`) e nella Edge Function.

### Login
Si entra con **username e password**: l'app trasforma lo username in un'email finta `<username>@always-on-cerulea.app` e usa `signUp`/`signInWithPassword` di Supabase. Il nome visibile va in `profiles.display_name`, creato da un trigger su `auth.users`.

## 5. Come funziona l'app (`app.js`)

### Struttura
- **Stato globale** `S` (riga 16): utente, campagna aperta `S.c`, `S.eroi`, `S.eventi`, `S.minigiochi`, `S.tesoro`, `S.strada`, `S.voti`, `S.bestia`, `S.colpi`, la scheda aperta `S.tab`, la bozza dell'editor eventi, ecc.
- **Rotte con l'hash**:
  - `#/` per la home con le campagne;
  - `#/c/<id>/<scheda>` per una campagna;
  - `#/crea/<codice>` per la creazione dell'eroe.
  
  `route()` → `routeDentro()` → `render()`. Durante il caricamento il body ha la classe `caricando`, che mostra una barra in alto.
- **Le viste sono funzioni che restituiscono stringhe HTML**, assegnate a `#app.innerHTML`. Non c'è DOM virtuale.
- **Eventi delegati**: un solo ascoltatore sul documento.
  - `data-act="nome"` chiama `azioni[nome](el)`;
  - `<form data-form="nome">` chiama `forms[nome](form)`; gli errori lanciati diventano un toast;
  - `data-act-change` è per select e checkbox;
  - `data-bind="percorso"` con `leggiPath()` lega i campi dell'editor eventi allo stato.
- **Tempo reale**: un canale Supabase per campagna, su `events`, `minigiochi`, `heroes`, `campaigns`, `strade`, `voti_strada`, `bestie` e `colpi_bestia`. `aggiornaLive()` ricarica i dati dopo 400 ms e ridisegna, ma non mentre l'utente scrive o pesca.
- **Bozza del master**: l'editor eventi e i verdetti sono salvati in `localStorage` (`bozza-<idCampagna>`), così non si perdono se iOS ricarica la pagina.
- **Conferma a doppio tocco**: `confermato(el, avviso)` per le azioni pericolose, al posto di `confirm()`.
- **Debug**: `DEBUG = true` e `debug()` è vero solo per l'account Test. Mostra tutti i minigiochi in prova (nessun premio vero) e un riquadro "Giochi di gruppo · DEBUG".

### Schede
- **Giocatore**: Avventure, Scheda, Mappa, Dadi, Altro.
- **Master**: Eventi, Eroi, Mappa, Diario, Altro.

Le schede sono una barra fissa in basso con icone pixel e un numero rosso. Sulla scheda Avventure il numero conta gli eventi da rispondere, più 1 se il minigioco di oggi non è stato giocato, più 1 se c'è un voto aperto, più 1 se non hai ancora attaccato la bestia.

### Funzioni principali (in ordine nel file)
- **Accesso e home**: `vistaAuth`, `vistaHome`, `vistaCreaEroe`, `anteprimaEroe`.
- **Campagna**: `vistaCampagna` (le schede), `chipsEffetti` (i premi come etichette).
- **Dadi**:
  - `htmlDadi` disegna i dadi;
  - `lancio(n, ms)` fa rimbalzare per tutto lo schermo n d4 in 3D;
  - `atterra(strato, dove)` li fa volare sui dadi piatti del risultato.
- **Avventure**: `tabAvventure`, che contiene benvenuto, notifiche, strada, bestia, minigioco ed eventi.
- **Minigioco**: `boxMinigioco` (scena, pulsanti, premio con esplosione), più le costanti `MINIGIOCHI`, `RISCHIO`, `BIVACCO` e i calcoli `giornoRoma`, `traQuanto`, `serieViva`, `lunediRoma`.
- **Eventi del giocatore**: `cardEventoGiocatore`, `scegli`.
- **Scheda dell'eroe**: `schedaEroe` (cuori, energie, risorse, oggetti, album delle curiosità, segni) e `aggiornaEroe`.
- **Mappa e giochi di gruppo**: `tabMappa` (griglia 8×16 con i terreni), `boxStrada`, `boxBestia`, `boxTesoro`.
- **Dadi liberi**: `tabDadi`, `tiroLocale`.
- **Master**:
  - eventi: `tabEventiMaster`, `cardEventoMaster`, `cardRisolvi`, `editorEffetti`, `editorEvento`, `opzioneDaModello`, `inviaEvento`;
  - altre schede: `tabEroiMaster`, `tabDiario`.
- **Altro**: `tabOpzioni`, `attivaNotifiche` (iscrizione push con la chiave chiesta alla Edge Function), `dialog`, `apriDaNotifica`.

## 6. Il database (`supabase/schema.sql`)

Tutte le tabelle hanno la sicurezza per riga (RLS). Le regole di gioco stanno in **funzioni SQL `security definer`**, così il telefono non può barare. Gli effetti si applicano solo con `applica_effetti`, che non fa mai scendere i valori sotto 0 e che i client non possono chiamare.

| Tabella | A cosa serve |
|---|---|
| `profiles` | nome visibile di ogni utente |
| `campaigns` | campagna: master, codice d'invito di 6 caratteri, `posizione` del gruppo (`A1`…`H16`) |
| `heroes` | eroe di un giocatore in una campagna: attributi forza/coraggio/intuito, cuori, energie, gemme, chiavi, spuntini, pasti, frammenti, oggetti, segni, aspetto, curiosità |
| `events` | evento mandato dal master a un eroe: scenario, opzioni, stato `in_attesa` → `risposto` → `risolto`, tiro, esito, effetti |
| `events_segreti` | esiti preparati dal master, invisibili al giocatore; il server risolve da solo se c'è l'esito |
| `minigiochi` | una partita al giorno per eroe: gioco, mossa, premio, serie, stato, passi, dati, riposo |
| `obiettivi_gruppo` | obiettivo settimanale raggiunto (tutti con almeno 5 partite da lunedì) |
| `tesori` | tesoro della settimana nascosto dal master in una casella |
| `strade`, `voti_strada` | votazione della strada |
| `bestie`, `colpi_bestia` | bestia della settimana e attacchi giornalieri |
| `push_subscriptions` | dispositivi iscritti alle notifiche |
| `app_secrets` | chiavi VAPID e segreto del cron: le legge solo il server |

Il trigger `blocca_campi_eroe` impedisce al giocatore di cambiare dall'app nome, stirpe, attributi, massimi, frammenti, segni e borsa, che solo il master può modificare. Il trigger `blocca_gemme_chiavi` fa lo stesso per gemme e chiavi: le cambiano le funzioni del gioco e il master. Il trigger `blocca_aggiunte_eroe` lascia al giocatore solo di togliere o usare oggetti, cibo, bombe e curiosità. Cuori ed energie restano invece modificabili dal giocatore, per comodità al tavolo.

### Funzioni chiamate dall'app (RPC)
| Funzione | Chi | Cosa fa |
|---|---|---|
| `controlla_codice(code)` | giocatore | nome della campagna dal codice, per dire subito se il codice è giusto |
| `unisciti_campagna(...)` | giocatore | crea l'eroe e verifica che gli attributi siano 3/2/1 più il modificatore di stirpe |
| `rispondi_evento(event, scelta, testo)` | giocatore | registra la scelta, fa il tiro sul server, si risolve da solo se c'è l'esito pronto |
| `risolvi_evento(event, esito, effetti)` | master | chiude un evento e applica gli effetti |
| `gioca_minigioco(hero, gioco, casella)` | giocatore | minigioco del giorno: premi, serie, curiosità, tesoro, obiettivo di gruppo |
| `prova_minigioco(...)` / `debug_gruppo(...)` | solo l'account Test | prove senza premi veri; mosse del master e giorni che passano |
| `proponi_strada`, `chiudi_strada` | master | apre o chiude la votazione della strada |
| `vota_strada` | giocatore | vota; quando hanno votato tutti il gruppo si sposta |
| `evoca_bestia` | master | fa comparire la bestia della settimana |
| `attacca_bestia(hero, attributo)` | giocatore | un attacco al giorno |

### Edge Function `notifica` (azioni)
- `chiave`: restituisce la chiave pubblica VAPID.
- `prova`: manda una notifica di prova a chi la chiede.
- `evento`: con `tipo` uguale a `nuovo` o `risolto` avvisa il giocatore; con `risposta` avvisa il master.
- `promemoria`: la chiama pg_cron alle 18:00 UTC con l'intestazione `x-cron`; avvisa chi non ha ancora giocato il minigioco.
- `programmati`: la chiama pg_cron con `x-cron` quando partono degli eventi programmati; avvisa i giocatori che li ricevono.
- `tesoro`: avvisa il master; la chiama chi ha trovato il tesoro, e una volta sola.
- `gruppo` con `tipo` uguale a `strada` o `bestia`: avvisa tutti i giocatori; la chiama solo il master.
- `bestia_abbattuta`: avvisa il master e i compagni; la chiama chi ha dato il colpo finale, e una volta sola.

## 7. Regole di gioco e numeri

### Tiri
Un tiro usa N d4, dove N è il valore dell'attributo (forza, coraggio o intuito), e **si tiene il dado più alto**:
- con 1 o 2 è un **fallimento**, con 3 una **riuscita con un costo**, con 4 una **riuscita**;
- con due 4 la riuscita è **"molto riuscita"**;
- con 0 dadi se ne tirano 2 e si tiene il più basso.

### Minigioco del giorno
Il gioco dipende dal terreno della casella del gruppo (`data.js`: `ZONE` per la mappa, `TERRENI` per terreno → gioco). Si gioca una partita al giorno, e il giorno è quello di Roma. In media rende circa **1 gemma al giorno**.

| Gioco | Terreni | Come si gioca | Media |
|---|---|---|---|
| Cespugli / Rocce / Luci fatue | foresta e prateria / montagna e colline / palude | scegli 1 tra 6 (luci: 1 tra 3) nella scena | 0,95 |
| Pesca | lago | lanci la lenza, il server decide quando abbocca (tra 1,5 e 4,5 s) e accetta il tiro solo in quella finestra (−150/+500 ms) | 1,1 |
| Scava / Ghiaccio | deserto / picchi innevati | continui o ti fermi; il rischio di perdere tutto a ogni colpo è 20, 35, 45, 55, 65%; vinci tante gemme quanti colpi | 1,04 fermandosi a 2 |
| Oste | villaggio, città | due giri di d4 contro l'oste; dopo il primo scegli "prudente" (vinci o pari 1) o "raddoppia" (vinci 3, pari 0, perdi 2) | 1,0 |
| Bivacco | nessuna posizione | legna (gemme), caccia (cibo) o riposo (energie) | — |

Altre regole del minigioco:
- **Serie**: ogni 7 giorni di fila danno +3 gemme. Un giorno saltato a settimana non la spezza (colonna `riposo`).
- **Curiosità**: c'è il 3% di trovarne una a partita finita. Sono 2 per gioco, 16 in tutto, raccolte nell'album dell'eroe; con 5 diverse il giocatore chiede al master una ricompensa.
- **Tesoro della settimana**: lo trova il primo eroe che finisce il minigioco mentre il gruppo è sulla casella scelta dal master.
- **Obiettivo di gruppo**: se tutti gli eroi della campagna fanno 5 partite da lunedì, ricevono +1 chiave a testa.

### Scelta della strada
Il master tocca 2 o 3 caselle sulla mappa e può aggiungere un indizio. I giocatori votano e possono cambiare voto. Quando hanno votato tutti, il gruppo si sposta sulla casella più votata (in caso di pareggio a sorte). Il master può anche chiudere il voto prima.

### Bestia della settimana
Il master sceglie il nome e i punti vita (consigliati 10 per eroe). Per 7 giorni ogni eroe attacca una volta al giorno:

| Attacco | Danno | Effetto in più |
|---|---|---|
| **Forza** | somma dei dadi | — |
| **Coraggio** | metà della somma | +1 scudo al gruppo |
| **Intuito** | dado più alto | il prossimo compagno colpisce doppio |

- **Contrattacco**: ogni giorno in cui qualcuno non attacca, la bestia toglie 1 cuore a tutti; uno scudo la ferma. Il conto si fa al primo attacco successivo.
- **Se la abbattono**: +5 gemme e +1 chiave a tutti, più 5 gemme a chi dà il colpo finale.
- **Dopo 7 giorni**: se è ancora viva, fugge.

**Ritratto**: la bestia compare in primo piano con il corpo dietro. Il disegno si sceglie dal nome ("lupo" o "cinghiale", altrimenti uno dei due fisso per quella bestia). Quando viene colpita trema e lampeggia di rosso; quando viene abbattuta diventa grigia con le X sugli occhi.

## 8. Grafica (come si fa la pixel art)

- In `sprite.js` ogni disegno è un **array di stringhe**: ogni carattere è un pixel e `.` è trasparente. Una mappa colori `{ K: '#1a1426', R: '#e84048', ... }` dà il colore di ogni carattere. `K` è il contorno scuro comune a tutti i disegni.
- `pixelArt(righe, colori, scala, classe)` restituisce un `<svg>` con un rettangolo per pixel e `shape-rendering: crispEdges`.
- `ic(nome)` restituisce le icone piccole: gemma, chiave, mela, carne (una ciotola fumante), dado, fiamma, frammento (triangolo d'oro), cuore, energia, campana, scintilla, legna, freccia, luna, amo, boccale, tenda, pergamena, mappa, ingranaggio, libro, elmo, croce e altre.
- **Scene dei minigiochi**: un rettangolo con cielo e suolo (`.scena`, `--suolo`), con gli sprite posizionati in percentuale; il lago è una scena SVG 96×56 a sé.
- **Ritratti delle bestie** (`ritrattoBestia`): griglie 36 caratteri × ~30 righe, **simmetriche**. Si scrive solo la metà sinistra e si specchia; la testa è sovrapposta a un corpo più scuro dietro. Il metodo usato: le griglie si disegnano in Python con Pillow, si salva un PNG di anteprima da mostrare all'utente e, una volta approvate, si esportano in `sprite.js`.
- **Stile**:
  - colori principali in `style.css` (variabili `--oro`, `--rosso`, `--contorno`…);
  - finestre "pergamena" con bordo doppio e cielo stellato pixel sullo sfondo;
  - animazioni a scatti (`steps()`);
  - `prefers-reduced-motion` è rispettato ovunque.
- Le **icone dell'app** in `icons/` sono generate con Pillow dalla griglia dello stemma, su sfondo `#14182f`.

### Abitudini di lavoro che hanno funzionato
- Prima di pubblicare grafica nuova, **mostrare un'anteprima** (PNG) all'utente e aspettare il suo ok.
- A ogni pubblicazione **aumentare il numero della cache** in `sw.js` (`CACHE = '...-vNN'`), altrimenti i telefoni tengono la versione vecchia.
- Provare le funzioni SQL **senza toccare i dati veri**: un blocco `do $$ ... raise exception 'ESITO %' ... $$` fa la prova e annulla tutto. Per agire come un utente: `set_config('request.jwt.claims', json_build_object('sub', <uid>, 'role','authenticated','email', <email>)::text, true)` e `set local role authenticated`.
- Quando si ricrea una funzione SQL, **rimettere `security definer`**: una volta si è perso e le prove davano "permission denied".
- Verificare l'interfaccia in locale su una finestra larga 375 px: estrarre le funzioni di vista da `app.js` e disegnarle con dati finti, senza fare il login.

## 9. Per la versione nuova (dungeon a stanze con mostri)

L'idea è tenere **tutto il motore**:
- eventi del master con esiti segreti e tiri sul server;
- minigioco del giorno, serie e premi;
- votazione della strada e mostro della settimana da battere in gruppo;
- notifiche, debug e pixel art a griglie.

Cambiano invece **ambientazione, mappa, mostri e grafica**.

**Importante sulla proprietà intellettuale.** Il gioco nuovo deve essere **ispirato al genere**: roguelike a stanze, piani di un sotterraneo, mostri grotteschi, porte, chiavi, bombe, oggetti trovati. **Non** deve essere una copia di un gioco esistente. Niente personaggi, nomi, mostri, oggetti, sprite, musiche, livelli o aspetto presi da un gioco commerciale specifico, nemmeno rinominati. Mostri, stanze, protagonisti e oggetti vanno **inventati da zero**, con disegni originali.

Lo stesso vale per il gioco da tavolo di partenza: stirpi, oggetti speciali, testi dei modelli e mappa di `data.js` sono riassunti del manuale di Heroes of Cerulea, e le immagini in `sprite/` vengono dalle schede del manuale. Tutto questo va **sostituito**, non riusato in un'app nuova.

### Cosa adattare, file per file
| Oggi (Cerulea) | Nella versione dungeon | Dove |
|---|---|---|
| Mappa 8×16 di terreni (`ZONE`, `TERRENI`) | griglia di stanze di un piano (es. 8×8), ogni casella un tipo di stanza: normale, tesoro, negozio, sfida, boss, segreta… | `data.js`; il vincolo `^[A-H]([1-9]\|1[0-6])$` va cambiato in `schema.sql` (campaigns, tesori, proponi_strada) |
| Terreno → minigioco | tipo di stanza → minigioco (es. forziere da scassinare al posto delle rocce, negozio al posto dell'oste) | `TERRENI` in `data.js`, `MINIGIOCHI` in `app.js`, `esito_minigioco` e il vincolo `minigiochi_gioco_check` in `schema.sql` |
| Scene (cespugli, rocce, lago…) | interni delle stanze: pavimento a piastrelle, pareti, porte, oggetti | `sprite.js`, classi `.scena-*` in `style.css` |
| Bestia della settimana (lupo, cinghiale) | mostro della settimana, o boss del piano, con ritratti nuovi nello stesso stile "di faccia con il corpo dietro" | `ritrattoBestia` in `sprite.js`; regole in `attacca_bestia` |
| Scelta della strada (caselle della mappa) | scelta della porta (stanza successiva) | `boxStrada`, `proponi_strada` |
| Tesoro della settimana | stanza segreta della settimana | `boxTesoro`, `tesori` |
| Stirpi ed eroi (`sprite/*.png`) | protagonisti originali disegnati in pixel art | `STIRPI` in `data.js`, `spriteEroe` in `sprite.js`, controllo delle stirpi in `unisciti_campagna` |
| Risorse (cuori, energie, gemme, chiavi, spuntini, pasti, frammenti) | possono restare o cambiare nome (es. monete, bombe, chiavi) | `EFFETTI` in `data.js`, colonne di `heroes`, `applica_effetti` |
| Curiosità (16 nomi a tema natura) | reliquie del sotterraneo | array dei nomi in `gioca_minigioco` |
| 23 modelli di evento | nuovi scenari da sotterraneo | `MODELLI` in `data.js` |
| Nome, colori, stemma, icone | nuovi | `manifest`, `index.html`, `sw.js`, `stemma` in `sprite.js`, `icons/` |

**Ordine consigliato**
1. Clonare e far funzionare la copia, identica all'originale, sul nuovo Supabase e Vercel.
2. Cambiare nomi, colori e icona.
3. Rifare la mappa come piano di stanze.
4. Rifare minigiochi e scene per tipo di stanza.
5. Disegnare i nuovi mostri, mostrando sempre un'anteprima.
6. Disegnare i protagonisti.
7. Scrivere i nuovi modelli di evento.

## 10. Cronologia di quello che è stato fatto (originale)

1. **Base**:
   - campagne con codice d'invito, eroi con attributi 3/2/1, stirpi e aspetto;
   - eventi con scelte, esiti segreti e tiri sul server;
   - notifiche push, diario per il master;
   - pubblicazione su Vercel e GitHub.
2. **Login con username** al posto dell'email.
3. **Grafica pixel**:
   - cuori, energie, sprite degli eroi;
   - icone pixel al posto delle emoji;
   - schede in basso, cielo stellato, finestre a scatti;
   - stemma originale e icone dell'app.
4. **Dadi 3D** che volano per lo schermo e atterrano sul risultato.
5. **Modelli di evento** già pronti e pulsante "Ispirazione".
6. **Minigiochi giornalieri** per terreno, trasformati in scene uniche; lago ridisegnato.
7. **Ritorno quotidiano**: avviso "minigioco pronto", serie con giorno di riposo, promemoria serale alle 18:00 UTC.
8. **Bilanciamento** dei premi: circa 1 gemma al giorno per terreno.
9. **Facilità d'uso**:
   - codice campagna controllato subito, benvenuto, bozze del master salvate;
   - editor degli esiti a fisarmonica, accessibilità.
10. **Pesca giudicata dal server**, oste con scelta della posta, curiosità, tesoro della settimana con notifica.
11. **Giochi di gruppo**: obiettivo settimanale, scelta della strada a votazione, bestia della settimana con notifiche e ritratti pixel.
12. **Debug** per l'account Test: minigiochi in prova e mosse del master per i giochi di gruppo.

## 11. Cose rimaste aperte (note tecniche)
- **Promemoria serale**: considera solo la serie di ieri, non il giorno di riposo, e ricorda solo il minigioco, non la bestia.
- **Notifiche mancanti**: la fine della votazione della strada non ne manda nessuna. Quelle del tesoro e della bestia abbattuta partono dal telefono di chi gioca: se chiude l'app in quell'istante non partono.
- **Contrattacco della bestia**: si calcola solo al primo attacco successivo.
- **Più eroi per giocatore**: se un giocatore ne ha più di uno nella stessa campagna, l'app usa il primo.
- **Lettura dei voti**: l'app legge tutti i voti della campagna e filtra quelli della strada aperta, il che va bene finché le votazioni sono poche.
- **Fiducia nel giocatore**: può modificare dall'app cuori ed energie del proprio eroe e togliere oggetti, cibo, bombe e curiosità, per comodità al tavolo. Le aggiunte le fanno il gioco e il master.
