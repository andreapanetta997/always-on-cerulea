# Always On Cerulea: riepilogo del progetto

Web app per giocare a *Heroes of Cerulea* con una variante: i dungeon si giocano nelle sessioni normali, mentre **tra una sessione e l'altra** il master manda ai singoli giocatori brevi scenari ("Sei nella foresta e trovi una cassa, cosa fai?"). Le scelte hanno conseguenze che restano: chiavi, gemme, oggetti, cuori e segni passano alle sessioni successive.

- **Sito:** https://always-on-cerulea.vercel.app
- **Installazione:** è una PWA, si aggiunge alla schermata Home su iPhone e Android e riceve le notifiche push.

---

## 1. Come funziona (lato gioco)

### Master
- Crea una **campagna** e ottiene un **codice di invito** da condividere.
- Vede gli eroi di tutti i giocatori e può correggere qualunque valore della scheda.
- Crea **eventi / scenari** per un singolo giocatore:
  - **a scelte:** ogni opzione può chiedere un tiro su un attributo e ha esiti segreti (fallimento, parziale, successo, molto riuscita) con effetti automatici. Gli effetti possibili sono gemme, chiavi, cuori, energie, oggetti, segni e frammenti;
  - **a risposta libera:** il giocatore scrive cosa fa e il master risolve a mano.
- Ha 3 **modelli** di scenario pronti e tabelle casuali per luoghi, peculiarità e ostacoli.
- Segna la data dell'**ultima sessione** giocata.

### Giocatore
- Entra con il codice e crea l'eroe seguendo il manuale:
  - 5 stirpi: Elfo, Aviano, Geone (+1 Forza / −1 Coraggio), Acquariano, Piantide (−1 Forza / +1 Coraggio);
  - attributi 3/2/1;
  - si parte con 3 cuori, 3 energie, 15 gemme, borsa piccola (4 posti), l'arma della stirpe e un oggetto speciale;
  - capelli e abiti scelti tra 16 colori.
- Riceve la **notifica** quando arriva un nuovo scenario e risponde.
- Il **tiro** avviene sul server, quindi non si può barare: N d4 (N = valore dell'attributo), si tiene il più alto.
  - Con N < 1 si tirano 2 dadi e si tiene il più basso.
  - 1–2 = fallimento, 3 = parziale, 4 = successo, due o più 4 = molto riuscita.
- **Scheda:** cuori ed energie, attributi, gemme, chiavi, spuntini, pasti, frammenti della Trinità, borsa e segni/indizi.
- **Diario:** lo storico delle avventure.
- Tab **Dadi** per tiri liberi.

### Regole di protezione
- Il giocatore **non può** modificare nome, stirpe, attributi, valori massimi, frammenti, segni, tipo di borsa o campagna: lo può fare solo il master.
- Il giocatore **non vede** gli esiti segreti delle opzioni prima di scegliere.
- Gli effetti degli esiti si applicano lato server.

### Login
- **Username + password**, senza email: per un gruppo di amici è sufficiente.
- L'username può contenere lettere, numeri, punto, trattino e trattino basso, da 3 a 20 caratteri.
- Internamente l'username viene trasformato in un indirizzo finto (`username@always-on-cerulea.app`) perché Supabase richiede un'email.
- In Supabase "Confirm email" è **disattivato**.
- Limite: **non esiste il recupero password**. Se un giocatore la dimentica, va reimpostata dalla dashboard di Supabase.

---

## 2. Architettura tecnica

| Parte | Tecnologia |
|---|---|
| Frontend | HTML + CSS + JavaScript (moduli ES), **nessun build step** |
| Libreria | `supabase-js` caricata da esm.sh |
| Backend | **Supabase**: Postgres + RLS, Auth, Realtime, Edge Function |
| Notifiche | Web Push (VAPID) tramite la Edge Function `notifica` (Deno + `web-push`) |
| Hosting | **Vercel**, file statici |
| Stile | pixel art moderna: paesaggi illustrati, pannelli con angoli a gradini, font *Jersey 15* (titoli, bottoni) e *Chakra Petch* (testo; Handjet si sgranava sugli schermi a densità normale) |

### Supabase
- **Progetto:** `heroes-of-cerulea` (id `haztqbqjxcajbwgvdhvg`), regione eu-central-1, piano gratuito.
- **Tabelle:**

  | Tabella | Contenuto |
  |---|---|
  | `profiles` | utenti |
  | `campaigns` | campagne, codice invito, ultima sessione |
  | `heroes` | schede degli eroi |
  | `events` | scenari, con le opzioni pubbliche |
  | `events_segreti` | esiti segreti, visibili solo al master |
  | `push_subscriptions` | iscrizioni alle notifiche |
  | `app_secrets` | chiavi VAPID, leggibili solo dal server |

- **Funzioni (RPC):** `unisciti_campagna`, `rispondi_evento`, `risolvi_evento`, `tiro_azione` e `applica_effetti` (interna, non chiamabile dall'app).
- **Trigger `blocca_campi_eroe`:** impedisce ai giocatori di modificare i campi riservati al master.
- **Realtime** su `events` e `heroes`: le schede e gli scenari si aggiornano da soli.
- **Edge Function `notifica`:**
  - azioni `chiave` (restituisce la chiave pubblica VAPID), `prova` (notifica di test) ed `evento` (nuovo scenario, risposta o risoluzione);
  - le chiavi VAPID sono salvate in `app_secrets`;
  - se quella tabella venisse svuotata, le chiavi andrebbero rigenerate e tutti dovrebbero riattivare le notifiche.

### Vercel
- **Progetto:** `always-on-cerulea`. Il vecchio progetto `heroes-of-cerulea` è stato eliminato.
- **Pubblicazione**, da PowerShell nella cartella `heroes-of-cerulea`:
  ```powershell
  $env:Path = 'C:\Program Files\nodejs;' + $env:Path; npx --yes vercel deploy --prod --yes
  ```
- **`.vercelignore`** esclude dalla pubblicazione `.env*`, `.vercel`, `LEGGIMI.md`, `anteprima.html` e `RIEPILOGO.md`.

### File principali

| File | Contenuto |
|---|---|
| `index.html` | pagina unica dell'app |
| `app.js` | tutte le schermate, la logica, il login e il Realtime |
| `data.js` | dati del manuale: stirpi, oggetti speciali, nomi, colori, luoghi, tabelle casuali, modelli di scenario |
| `dadi.js` | dadi a quattro facce in pixel art: disegno 3D a bassa risoluzione, lancio, atterraggio, scintille; skin in `SKIN` (colori + trama), critico sui 4 (`CRITICO`: ogni 4 che conta esplode, il successivo più grande; disegno diverso per ogni skin in `EFFETTI`); scelte da Altro e salvate nel telefono (`localStorage` `skin-dadi`) |
| `stanze.js` | mappa illustrata dei dungeon: disegna ogni stanza in pixel art dalle parole della sua descrizione |
| `sprite.js` | pixel art generata in codice: cuori, energie; sceglie anche i disegni di eroi, bestie e mostri |
| `icone.js` | icone 16×16 con luci e ombre, e l'icona adatta a ogni oggetto della borsa (`iconaOggetto`) |
| `paesaggi.js` | paesaggi disegnati in codice: uno per terreno, con la luce dell'ora vera (alba 6–9, giorno 9–17, tramonto 17–20, notte 20–6, ora italiana); sfondo di accesso, home, avventure, bestia, scheda e minigiochi |
| `style.css` | tema pixel; le cornici di riquadri e bottoni sono `border-image` definite in `:root` |
| `sw.js` | service worker: cache dell'app e ricezione delle notifiche push |
| `manifest.webmanifest`, `icons/` | installazione come app |
| `vercel.json` | impedisce la cache di `sw.js` |
| `anteprima.html` | pagina di prova locale per vedere gli sprite (non viene pubblicata) |
| `LEGGIMI.md` | istruzioni di base |

### Provare in locale
```powershell
python -m http.server 5173 --bind 127.0.0.1
```
Poi apri http://localhost:5173. Attenzione: l'app locale usa lo **stesso database** del sito vero.

---

## 3. Cronologia

1. Analisi del manuale PDF e progettazione della variante "tra le sessioni".
2. Creazione del progetto Supabase: tabelle, sicurezza (RLS), funzioni e notifiche push.
3. Sviluppo dell'app e prova completa con account di test, poi cancellati:
   - il master crea la campagna e lo scenario;
   - il giocatore risponde e tira;
   - gli effetti vengono applicati e la scheda si aggiorna in tempo reale.
4. Prima pubblicazione su Vercel.
5. Cambio nome: **"Always On Cerulea"**, per staccarsi dal titolo del manuale. Nuovo indirizzo e vecchio progetto eliminato.
6. Revisione del codice e ottimizzazioni:
   - date confrontate per giorno di calendario;
   - banner di installazione mostrato solo su telefono;
   - tiro del dado in un'unica query;
   - frammenti e segni modificabili solo dal master;
   - pulizia del CSS.
7. Passaggio al login con **username e password**.
8. Prova sul telefono: **la notifica di test è arrivata**.
9. Grafica:
   - **cuori ed energie in pixel art 8 bit: approvati**;
   - sprite degli eroi: tre versioni generate in codice (16×24, 24×36, poi 26–28×46 disegnati a mano per stirpe), sostituite il 22/12 da quelle attuali.

---

## 4. Stato attuale e cose da fare

### Come si pubblica
Si lavora sul branch `main`: ogni push viene pubblicato da Vercel in circa 30–45 secondi.
A ogni pubblicazione si aggiorna la versione della cache in `sw.js`, così i telefoni scaricano i file nuovi.
Dopo ogni unione controllare che la versione in https://always-on-cerulea.vercel.app/sw.js sia quella di `main`: il 23/12/2026 Vercel non ha pubblicato la PR 22 (v66) e l'app è rimasta alla v65 finché un nuovo push su `main` non ha fatto ripartire la pubblicazione.

### Sprite degli eroi
Un'immagine per stirpe e sesso: `sprite/<stirpe>/<tipo>.png` (Tipo 1 = maschi, Tipo 2 = femmine), scelte da Andrea il 22/12 e disegnate con SpriteCook (AI).
- Tela con le proporzioni 56×66, a definizione più alta dei paesaggi (336×396 o 448×528): `spriteEroe(h, scala)` la mostra a 56×66 punti per `scala` (2 nelle scene, 3 nella creazione dell'eroe) e il browser la riduce in modo morbido (`.sprite.fine`).
- La corporatura non cambia il disegno e non si sceglie, tranne che per il **Piantide maschio**, ancora da rifare: usa i tre disegni precedenti `sprite/piantide/1-<corporatura>.png` (56×66). `PER_CORPORATURA` in `sprite.js` elenca queste eccezioni.

Per cambiarne uno basta sostituire il PNG con lo stesso nome e le stesse proporzioni. Originali in `/mnt/project-files/sprite-eroi/spritecook/razze/`; la versione precedente, disegnata in codice, è nella PR #13.
Acconciatura e Colore non si scelgono più. La colonna `aspetto` li tiene a 1, per compatibilità.

### Mappa e minigiochi del giorno
- **Mappa:** 8 righe (A–H) × 16 colonne, come nel manuale. Il terreno di ogni casella è in `data.js` (`ZONE`) e si vede a colori sulla griglia.
- **Quale gioco:** lo decide il terreno della casella del gruppo (`TERRENI`):

  | Terreno | Gioco | Come funziona |
  |---|---|---|
  | Foresta, prateria | Cespugli | scegli 1 tra 6 |
  | Montagna, colline rocciose | Rocce | scegli 1 tra 6 |
  | Palude | Luci fatue | scegli 1 tra 3 |
  | Lago | Pesca | tocca "Tira!" mentre il galleggiante è sotto (0,7 s) |
  | Deserto | Sabbie | scava o fermati: +1 gemma a colpo, rischio 15/25/35/50/70% di perdere tutto |
  | Picchi innevati | Lastrone di ghiaccio | come le sabbie |
  | Villaggio, città | Dadi con l'oste | 2d4 contro 2d4: vittoria 2 gemme, pareggio 1 |
  | Nessun segnaposto | Bivacco | legna (gemme), caccia (spuntino o pasto), riposo (+1 o +2 energie) |

- **Regole:** un tentativo al giorno per eroe, a ora italiana. Gli esiti li calcola il server, con `esito_minigioco` e `gioca_minigioco`. Le scelte a rischio restano aperte finché il giocatore si ferma o perde.
- **Premi** (riequilibrati il 18/12/2026: ogni terreno rende circa 1 gemma al giorno, contando spuntino = 1, chiave e pasto = 3, energia = 0,5):
  | Gioco | Probabilità | Media |
  |---|---|---|
  | Cespugli, rocce, luci | niente 28%, 1 gemma 45%, 2 gemme 21%, spuntino 5%, chiave 1% | 0,95 |
  | Pesca (preso in tempo) | niente 18%, 1 gemma 47%, 2 gemme 25%, spuntino 8%, chiave 2% | 1,1 |
  | Sabbie, ghiaccio | rischio a ogni colpo 20, 35, 45, 55, 65%; conviene fermarsi a 2 | 1,04 |
  | Oste | due giri da un dado a testa; dopo il primo: prudente (vinci o pari 1) o raddoppia (vinci 3, pari 0, perdi 2) | 1,0 |
  | Bivacco | legna: 1 gemma 50%, 2 gemme 20% · caccia: spuntino 40%, pasto 15% · riposo: +1 energia 70%, +2 energie 20% | 0,9 · 0,85 · 0,55 |

  Ogni 7 giorni di fila si aggiungono +3 gemme. Le probabilità stanno in `esito_minigioco` sul server; il rischio va tenuto uguale a `RISCHIO` in `app.js`.
- **Dove si vede:** le giocate sono nella tabella `minigiochi`. Il master le trova nel Diario, sotto "Minigiochi".
- **Debug:** il master lo accende o spegne per la campagna da Altro → Debug (colonna `campaigns.debug`, migrazione `20261225_debug_master.sql`). Con il debug acceso i giocatori vedono in Avventure tutti gli 8 giochi in versione di prova (`prova_minigioco`), senza premi veri né limite giornaliero, e gli strumenti di prova di dungeon e giochi di gruppo. Il server lo ricontrolla (`_debug_ok`).
- **Pesca:** il risultato del tiro lo comunica il telefono, quindi chi conosce il codice potrebbe barare. Vale lo stesso di oggi, perché ogni giocatore può già modificare la propria scheda.

### Dati reali da non toccare
Nel database ci sono l'utente "Test", la campagna "Prova" e l'eroe "Iros" (Elfo).

## Aggiornamento 18/12/2026

- **Pesca giudicata dal server:** `gioca_minigioco` con casella 2 = lancio; il server sceglie quando abbocca e accetta il tiro solo in quella finestra (-150/+500 ms).
- **Serie:** un giorno saltato ogni 7 non la spezza (`minigiochi.riposo`). Promemoria serale alle 18:00 UTC (pg_cron → Edge Function `notifica`, azione `promemoria`, segreto `cron_secret` in `app_secrets`).
- **Obiettivo di gruppo:** se tutti gli eroi della campagna fanno 5 partite da lunedì, +1 chiave a testa (tabella `obiettivi_gruppo`).
- **Curiosità:** 3% a partita finita, due per gioco (16 in tutto), in `heroes.curiosita`; album nella scheda eroe, il master può toglierle per lo scambio.
- **Tesoro della settimana:** tabella `tesori` (una riga per campagna). Il master lo nasconde dalla scheda Mappa; lo trova il primo eroe che finisce il minigioco mentre il gruppo è su quella casella. I giocatori non vedono la casella finché non è trovato.
- **App:** codice campagna controllato subito (`controlla_codice`), benvenuto dopo la creazione dell'eroe, bozze del master salvate nel telefono, esiti del tiro a fisarmonica, barra delle schede in basso con icone pixel, stemma originale come logo e icona.

## Giochi di gruppo (18/12/2026)

- **Scelta della strada:** il master, dalla scheda Mappa, tocca 2 o 3 caselle e aggiunge un indizio facoltativo (`proponi_strada`). I giocatori votano da Avventure o Mappa (`vota_strada`, il voto si può cambiare). Quando hanno votato tutti il gruppo si sposta sulla più votata, pareggio a sorte; il master può chiudere prima (`chiudi_strada`). Tabelle `strade`, `voti_strada`.
- **Bestia della settimana:** il master la evoca con nome e punti vita (`evoca_bestia`, consigliati 10 per eroe). Per 7 giorni ogni eroe attacca una volta al giorno (`attacca_bestia`): Forza = somma dei dadi; Coraggio = metà danni e +1 scudo; Intuito = dado più alto e il prossimo compagno colpisce doppio. Ogni giorno in cui qualcuno non attacca, la bestia toglie 1 cuore a tutti (uno scudo la ferma); il conto si fa al primo attacco successivo. Abbattuta: +5 gemme e +1 chiave a tutti, +5 gemme al colpo finale. Tabelle `bestie`, `colpi_bestia`.
- Notifiche ai giocatori quando si apre una votazione o compare una bestia (Edge Function `notifica`, azione `gruppo`).

## Bottega, prima parte (20/12/2026)

- **Il master la apre** dalla scheda Mappa (`apri_bottega`, 1–7 giorni, ora di Roma) come **mercante ambulante** (in viaggio) o **bottega di città** (villaggio o città), e può chiuderla prima (`chiudi_bottega`). I giocatori ricevono una notifica (Edge Function `notifica`, azione `gruppo`, tipo `bottega`).
- **Merce base del manuale** (pag. 13): spuntino 5, pasto 10, bomba 5 gemme. Listino in `data.js` (`LISTINO`) e uguale sul server in `_listino()`: il prezzo vero lo decide il server.
- **Compra:** `compra(eroe, articolo, quanti)` controlla bottega aperta, gemme e posto in borsa, poi applica gli effetti con `applica_effetti`. Doppio tocco sul prezzo per confermare.
- **Bombe:** nuovo contatore `heroes.bombe`, anche come effetto degli scenari. Tutte insieme occupano 1 slot della borsa (la sacca).
- **Dove si vede:** scheda Bottega per i giocatori solo mentre è aperta, avviso in Avventure, acquisti nel Diario del master (tabella `acquisti`).
- **Da fare (seconda parte):** vetrina della bottega di città (1D+1 articoli dal listino di pag. 28), bottiglie e pozioni, vendita, poi extra dell'app, collezionista, saldi e articoli del master. Design completo nel Claude Doc "Negozio delle gemme: bozza di design".
- **Migrazione:** `supabase/migrations/20261220_bottega.sql`, da eseguire una volta nell'SQL editor prima di pubblicare l'app.

## Bottega, seconda parte (20/12/2026)

- **Bottega di città:** oltre a spuntino, pasto e bomba, `apri_bottega` tira 1D+1 volte sulla tabella "Oggetti del negozio" del manuale (pag. 28, `_tira_negozio`); 41–44 = oggetto generico casuale (pag. 29) a DD ×10 gemme. "Riapri da oggi" rifà i tiri.
- **Listino completo** in `data.js` (`LISTINO`) e `_listino()` sul server, con un tipo per articolo: cibo, pozione, bottiglia, contenitore, oggetto, borsa.
- **Bottiglie:** pozioni, vespa e fatina vanno nella prima "Bottiglia vuota" della borsa ("Bottiglia: Pozione di cuori"); senza bottiglia pozioni e fatina si consumano subito, la vespa non si può comprare. Nella scheda il pulsante "Usa …" la svuota e applica l'effetto.
- **Borsa grande** si compra a 230 gemme; **contenitori** alzano i massimi dal server.
- **Vendi** (`vendi`): merce del negozio a metà prezzo, oggetti generici e speciali a DD ×5 (`_valore_vendita`, uguale a `valoreVendita` in `data.js`). Armi della stirpe e oggetti degli scenari non si vendono: li valuta il master. Le vendite finiscono in `acquisti` con `tipo = 'vendita'` e nel Diario.
- **Migrazione:** `supabase/migrations/20261221_bottega_2.sql`.

## Bottega, terza parte (21/12/2026)

- **Aiuti per i giochi** (extra dell'app, non nel manuale): solo dal mercante ambulante. Esca luccicante 5 (alla prossima pesca il galleggiante resta sotto 1,4 s invece di 0,7), Pala robusta 5 (primo colpo nelle sabbie o sul ghiaccio senza rischio), Dado dell'oste 5 (con l'oste ritiri il tuo primo dado, una volta: mossa 2), Amuleto di corteccia 10 (para il primo contrattacco della bestia), Mappa sgualcita 10 (rivela la riga del tesoro della settimana; serve un tesoro nascosto). Diventano **segni** dell'eroe, uno per tipo; `gioca_minigioco` e `_aggiorna_bestia` li consumano da soli. Quando il tesoro viene trovato le mappe spariscono.
- **Collezionista** (`consegna_curiosita`): 5 curiosità diverse dell'album in cambio di un contenitore di cuori o di energie. Il master lo spegne dalla scheda Mappa (`campaigns.collezionista`). Nel Diario come `tipo = 'scambio'`.
- **Saldi** (`saldi_bottega`): il master mette tutto a metà prezzo (per difetto) per oggi, con notifica (tipo `saldi`). La vendita non cambia.
- **Articoli del master** (`aggiungi_articolo`, `togli_articolo`): nome, prezzo, pezzi (vuoto = senza limite) ed effetti come negli scenari; al massimo 6. Spariscono quando la bottega viene riaperta.
- **Migrazione:** `supabase/migrations/20261222_bottega_3.sql` (ridefinisce anche `esito_minigioco`, `gioca_minigioco`, `_aggiorna_bestia`), poi ripubblicare la funzione `notifica`.

## Dungeon della settimana (20/12/2026)

- **Il master lo apre** dalla scheda Mappa (`apri_dungeon`, 7 o 14 giorni): uno dei 3 dungeon pronti (Cripta della Luna, Tana del Pantano, Torre del Vento: le definizioni stanno solo sul server in `_dungeon_pronto`) oppure uno generato a caso sul suo telefono con le tabelle del manuale (`dungeon.js`, `generaDungeon`). Può chiuderlo prima (`chiudi_dungeon`). Notifica ai giocatori: Edge Function `notifica`, azione `gruppo`, tipo `dungeon`.
- **Ogni eroe per conto suo, 3 mosse al giorno** (ora di Roma, `MOSSE_AL_GIORNO` in `dungeon.js` uguale a `v_mosse_max` sul server). Il dungeon è condiviso: porte aperte, mostri sconfitti, enigmi risolti e forzieri presi valgono per tutti. Mosse (`mossa_dungeon`): spostarsi, agire sulla sfida con un attributo, chiave su porta chiusa, bomba su muro crepato o mostro, ispezionare (Intuito: porte nascoste, luce), mangiare, usare l'oggetto speciale (1 energia). Aprire forzieri e rompere vasi non costa mosse.
- **Regole:** mostri e boss con il tiro di combattimento del manuale (1–2 perdi un cuore, 3 entrambi, 4 colpisci, due 4 = 2 danni); enigmi con N riuscite sommate tra gli eroi; con i mostri vivi si può solo tornare da dove si è venuti; stanze buie −1D. Il boss risponde a ogni attacco (colpo, polvere −1D, vola: solo Intuito, riprende fiato solo se mancato). A 0 cuori si sviene e il giorno dopo ci si risveglia all'ingresso con 1 cuore.
- **Premi:** vasi (1D gemme o una bomba), forzieri (chiavi, gemme, oggetto speciale, chiave del boss, contenitori); boss: +10 gemme e un contenitore di cuori a chi l'ha colpito, +5 gemme al colpo finale.
- **Segreti:** la definizione e lo stato completi stanno in `dungeoni_segreti` (solo il master); i giocatori leggono `dungeoni.vista`, ricalcolata a ogni mossa. Tabelle `dungeoni`, `eroi_dungeon`, `mosse_dungeon` (nel Diario del master).
- **Debug:** con il debug della campagna acceso, un giocatore apre un dungeon pronto e si ridà le mosse da Avventure (`debug_dungeon`).
- **Migrazione:** `supabase/migrations/20261223_dungeon.sql`, poi ripubblicare la funzione `notifica`. Provata su Postgres locale: i 3 dungeon pronti e 40 generati sono stati finiti da un eroe-bot.
- **Editor del master (21/12):** `editor.js`. Dalla scheda Mappa: "Nuovo dungeon da zero", "Copia" di un dungeon pronto (`copia_dungeon_pronto`) o "Modificalo" su quello generato. Griglia 8×8: si tocca una casella per aggiungere una stanza, lo spazio tra due stanze per la porta (muro → aperta → a chiave → crepata → sbarrata → boss), una stanza per modificarne nome, descrizione, buio, vasi, sfida (mostri, enigma, boss), forziere e porte (nascoste, sbarrate con la stanza che le apre). Sotto: il boss (nome, cuori, debolezza, mosse). `controllaDungeon` in `dungeon.js` ripete le regole di `_dungeon_valido` (errori che bloccano l'apertura) e aggiunge consigli di gioco (stanze irraggiungibili, chiavi mancanti, niente boss). La bozza resta nel telefono (localStorage) finché non si salva nella libreria del master (tabella `dungeoni_master`, solo sue, valgono per tutte le sue campagne). Migrazione `20261224_dungeon_editor.sql`.
- **Sprite dei mostri (21/12):** `sprite/mostri/*.png`, pixel art 32×32 (mostri) e 48×48 (boss) ingrandita 4×. Il nome del mostro sceglie il disegno con la prima parola chiave (`SPRITE_MOSTRI` in `sprite.js`, boss prima dei mostri: "Drago del Teschio" è un drago). Si vedono nella stanza, nel ritratto del boss e nell'editor. Disegnati da script Python (tre versioni per creatura) in `/mnt/project-files/sprite-mostri/sorgenti/` (kit.py, mostri.py, boss.py, foglio.py); nel repo c'è la versione scelta.
- **Stanze illustrate (22/12):** `stanze.js`, nello stile delle mappe dei dungeon in PDF. Nome, descrizione e sfida della stanza diventano disegni con le tabelle `FONDI` (pozze, fosse, passerelle…), `DETTAGLI` (tappeti, fango…), `MURI` (specchi, torce, ragnatele…) e `OGGETTI` (statue, bracieri, letti…): per una parola nuova basta una riga lì e, se serve, un disegno in `ARTE`. Il nome del dungeon sceglie i colori (`TEMI`). Il disegno segue lo stato (bracieri accesi, tronco spostato, forzieri aperti, vasi rotti, mostri sconfitti, porte). Usa solo i dati di `dungeoni.vista`, quindi ai giocatori non svela segreti. Mappa a 2 px per pixel del disegno (scorre di lato se è larga), stanza dell'eroe in grande; nell'editor c'è l'anteprima.

## Correzioni (22/12/2026)

- **Risposta libera:** quello che il giocatore scrive resta nella bozza del telefono (`S.libere`, insieme alle bozze del master) finché non parte. Tornare nell'app o ricevere un aggiornamento non ridisegna la pagina mentre si scrive (`ridisegnaSeLibero`), e il ridisegno rimandato aspetta che il dito si alzi dal bottone.
- **"Perde oggetto" e "Perde segno"** tolgono una copia sola; per toglierne due si mette l'effetto due volte. Migrazione `supabase/migrations/20261226_togli_una_copia.sql`.

## Falò degli eroi e gemme protette (23/12/2026)

- **Falò:** pagina aperta da Avventure (giocatori) o da Eventi (master). Tutti si scrivono (`falo_scrivi`, massimo 300 caratteri); gli eroi si regalano gemme, spuntini, pasti, bombe e oggetti della borsa (`falo_dona`, doppio tocco per confermare). Le chiavi non si regalano. Se la borsa di chi riceve è piena il dono non parte. Tabella `falo`; `hero_id` vuoto = il master.
- **Togliere un messaggio:** chi l'ha scritto o il master (`falo_togli`). I doni non si tolgono e compaiono nel Diario del master.
- **Notifiche** (Edge Function `notifica`, azione `falo`): un dono avvisa chi lo riceve; un messaggio avvisa tutti, ma solo se al falò nessuno scriveva da 10 minuti.
- **Gemme e chiavi protette:** il trigger `blocca_gemme_chiavi` rifiuta le modifiche dirette dei giocatori; nella scheda i tasti + e − di gemme e chiavi li vede solo il master.
- **Migrazione:** `supabase/migrations/20261228_falo_gemme.sql`, poi ripubblicare la funzione `notifica`.

## Eventi programmati e critici (23/12/2026)

- **Eventi preparati** (tabella `eventi_programmati`, la legge solo il master): nell'editor dell'evento si sceglie "Subito", "Scelgo giorno e ora" o "Lo tengo da parte". Finché non partono si possono modificare, eliminare o mandare subito (`manda_programmato`). Le date sono sempre in ora italiana, anche con il telefono in un altro fuso (`romaInIso`, `isoInRoma`, `dataRoma` in `data.js`).
- **Invio:** il cron `eventi-programmati` chiama ogni minuto `invia_programmati()`, che crea un evento per ogni eroe e poi chiama la funzione `notifica` (azione `programmati`, col segreto `x-cron`). Se gli eroi scelti non esistono più, l'evento torna "da parte". Il cron `pulizia-registro-cron` tiene 7 giorni di registro.
- **Due 4 (molto riuscita):** ogni scelta con tiro ha un quarto esito facoltativo, `esiti.critico` in `events_segreti`. Se è vuoto vale l'esito del 4. Serve un attributo da almeno 2 dadi.
- **Migrazione:** `supabase/migrations/20261227_eventi_programmati.sql` (ridefinisce `rispondi_evento`), poi i due cron in fondo al file e ripubblicare `notifica`.

## La borsa si riempie solo giocando (23/12/2026)

- Il giocatore può togliere, usare, vendere e regalare le sue cose, ma non aggiungere oggetti, cibo, bombe o curiosità: prima poteva scriversi un oggetto e venderlo in bottega. Le aggiunte le fanno il gioco e il master (scheda Eroi).
- Usare una bottiglia piena lascia ancora la bottiglia vuota. Cuori ed energie restano liberi.
- **Migrazione:** `supabase/migrations/20261229_solo_togliere.sql` (trigger `blocca_aggiunte_eroe`).

## Prossima sessione ed eroe in pausa (23/12/2026)

- **Prossima sessione:** il master la fissa da Eventi (`fissa_sessione`, tabella `sessioni`: una riga per campagna, data e nota). Tutti vedono data e conto alla rovescia in Avventure e in Home; i giocatori rispondono Ci sono / Forse / Non posso (`rispondi_sessione`, tabella `presenze`). La risposta vale per la data in cui è stata data: se il master sposta la sessione si richiede a tutti. Notifica: Edge Function `notifica`, azione `gruppo`, tipo `sessione`.
- **Riassunto per tutti** (`riassunto_campagna`, scheda nascosta `#/c/<id>/riassunto`): scenari conclusi, strade, bestie, dungeon, tesoro, minigiochi, curiosità e acquisti dall'ultima sessione. Lo prepara il server perché i giocatori non leggono gli eventi dei compagni. Il master toglie un evento segreto dal Diario ("Nel riassunto del gruppo", `events.fuori_riassunto`).
- **"Inizia nuova sessione"** (`inizia_sessione`) apre il riassunto: per 12 ore racconta il periodo appena chiuso (`campaigns.sessione_prima`), poi riparte. Toglie la data fissata se era quella serata.
- **Eroe in pausa** (`heroes.pausa_dal`, `metti_in_pausa`): dalla scheda, il giocatore per il suo eroe o il master per tutti. Non conta nei voti, nell'obiettivo di gruppo e nei contrattacchi della bestia, non perde cuori per lei, non riceve il promemoria serale. Intanto non gioca minigiochi, voti e bestia, e non prende i premi di gruppo (il bottino della bestia sì, se l'aveva già colpita). La pausa non vale all'indietro: i giorni già finiti della bestia si contano com'era prima. Se mancava solo lui, la pausa chiude il voto o fa scattare l'obiettivo.
- **Migrazione:** `supabase/migrations/20261230_sessione_e_pausa.sql` (ridefinisce `gioca_minigioco`, `vota_strada`, `_aggiorna_bestia`, `attacca_bestia`), poi ripubblicare la funzione `notifica`.
