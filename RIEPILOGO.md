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
| Stile | pixel art 8 bit, font *Press Start 2P* e *VT323* |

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
| `sprite.js` | pixel art generata in codice: cuori, energie e sprite degli eroi |
| `style.css` | tema pixel |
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
   - sprite degli eroi: tre versioni generate in codice (16×24, 24×36, poi 26–28×46 disegnati a mano per stirpe), **non ancora approvati**.

---

## 4. Stato attuale e cose da fare

### Modifiche locali non ancora pubblicate
- Cuori ed energie in pixel art (approvati).
- Sprite degli eroi: bozza disegnata in codice, da sostituire con gli sprite fatti da te.
- Correzione del controllo dei caratteri dell'username: sul sito attuale il browser lo ignora.

### Sprite degli eroi: come prepararli
Nella creazione dell'eroe si scelgono **Tipo** (1–2), **Acconciatura** (1–3), **Corporatura** (1–3) e **Colore** (1–8, una tavolozza diversa per stirpe).
L'aspetto è salvato nella colonna `aspetto` dell'eroe. Capelli e Abiti del manuale non si scelgono più.

**File**, uno strato sopra l'altro, nella cartella `sprite/<stirpe>/` (`elfo`, `aviano`, `geone`, `acquariano`, `piantide`):

| File | Cosa contiene | Quanti |
|---|---|---|
| `corpo-<tipo>-<corporatura>.png` | il personaggio intero **senza capelli** (testa "calva" sotto la chioma) | 2 × 3 = 6 |
| `capelli-<tipo>-<acconciatura>.png` | **solo** la chioma, sfondo trasparente | 2 × 3 = 6 |

Esempio: un Elfo di Tipo 2, Acconciatura 3, Corporatura 1 usa `sprite/elfo/corpo-2-1.png` con sopra `sprite/elfo/capelli-2-3.png`.

**Regole:**
- Tutti i PNG della stessa stirpe hanno **le stesse dimensioni**, e i capelli sono allineati alla testa del corpo. I segnaposto sono 36×51; puoi usare un'altra misura, purché uguale per tutti i file della stirpe.
- Sfondo trasparente, nessuna sfumatura o antialiasing: pixel pieni.
- **Zona Colore:** le parti che devono cambiare col Colore scelto vanno disegnate esattamente con questi 4 magenta, e l'app li sostituisce con la tonalità scelta:

  | Ruolo | Colore |
  |---|---|
  | luce | `#ff80ff` |
  | base | `#ff00ff` |
  | ombra | `#b000b0` |
  | ombra scura | `#700070` |

  Tutto il resto resta com'è. Nei segnaposto la zona Colore è la chioma per Elfo, Aviano e Piantide, il masso per il Geone e la pelle per l'Acquariano.
- Gli 8 colori di ogni stirpe sono in `data.js` (`COLORI_STIRPE`) e si possono cambiare liberamente.

Per caricarli basta sostituire i file in `sprite/` con lo stesso nome. Gli attuali sono segnaposto generati in automatico dai miei disegni: servono a vedere la struttura, non come stile finale.

### Prima della prossima pubblicazione
- Aggiornare la versione della cache in `sw.js` (ora `always-on-cerulea-v5`), così i telefoni scaricano i file nuovi.
- Controllare la scheda e la creazione dell'eroe su un telefono vero.

### Dati reali da non toccare
Nel database ci sono l'utente "Test", la campagna "Prova" e l'eroe "Iros" (Elfo).
