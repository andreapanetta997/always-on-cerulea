# Always On Cerulea

Web app (PWA) per giocare a Heroes of Cerulea anche tra una sessione e l'altra:
il master manda eventi ai singoli giocatori, loro scelgono dal telefono, i dadi
si tirano sul server e le conseguenze finiscono direttamente sulla scheda dell'eroe.

## Com'è fatta

- **Pagine**: HTML/CSS/JS senza build (`index.html`, `app.js`, `data.js`, `style.css`).
- **Backend**: progetto Supabase `heroes-of-cerulea` (database, login, tempo reale).
- **Notifiche**: funzione Supabase `notifica` (Web Push). Le chiavi VAPID sono
  generate e conservate nel database (tabella `app_secrets`, leggibile solo dal server).
- **Service worker** (`sw.js`): riceve le notifiche e permette di installare l'app.

## Pubblicare su Vercel

Indirizzo pubblico: https://always-on-cerulea.vercel.app (progetto Vercel `always-on-cerulea`).

1. Installa Node.js (LTS) se non ce l'hai.
2. Da questa cartella esegui `npx vercel` e segui le domande (login con il tuo account).
3. Per pubblicare in produzione: `npx vercel --prod`.

## Impostazioni Supabase da fare una volta (dalla dashboard)

- **Authentication → Sign In / Providers → Email**: disattiva *Confirm email*.
  Così i tuoi amici entrano subito: l'email gratuita di Supabase ne manda solo poche all'ora.
- **Authentication → URL Configuration**: imposta *Site URL* sull'indirizzo Vercel.

## Come si gioca

- **Master**: crea la campagna, condivide il codice, poi da *Eventi* scrive lo scenario e le scelte.
  Ogni scelta può avere un esito fisso, un tiro di attributo (con esiti per 1–2, 3 e 4)
  o "decido io dopo". Il pulsante *🎲 Ispirazione* tira sulla tabella delle aree.
- **Giocatore**: crea l'eroe con il codice, attiva le notifiche, risponde agli eventi.
- **In sessione**: dalla scheda (o dal tab *Eroi* per il master) si aggiornano cuori, energie e oggetti.
  Il *Diario* raccoglie tutto quello che è successo dall'ultima sessione.
