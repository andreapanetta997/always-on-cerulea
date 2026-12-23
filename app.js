import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import * as D from './data.js';
import * as G from './dungeon.js';
import * as E from './editor.js';
import * as I from './stanze.js';
import { paesaggio, disegnino } from './paesaggi.js';
import { iconaOggetto } from './icone.js';
import { dado, lancio, atterra, SKIN, skinDadi, scegliSkin } from './dadi.js';
import { cuore, energia, segnaposto, spriteEroe, contaCorporatura, cespuglio, roccia, luce, galleggiante, ic, lago, LAGO_GALLEGGIANTE, stemma, ritrattoBestia, haRitratto, spriteMostro } from './sprite.js';

// shortcut: sprite degli eroi nascosti finché non arrivano quelli definitivi, poi rimettere true
const SPRITE_EROI = true;
// strumenti di prova per i giocatori: li accende e spegne il master dalle Opzioni (campaigns.debug)
const debug = () => S.c?.debug === true;

const SUPABASE_URL = 'https://haztqbqjxcajbwgvdhvg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhhenRxYnFqeGNhamJ3Z3ZkaHZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDQ2ODIsImV4cCI6MjExMzAyMDY4Mn0.tj1U9ZC6YKpdSNH3VTQDMbcjxweUARS5M50KCzwDzZY';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = document.getElementById('app');
const S = {
  user: null, profile: null,
  campagne: [],          // [{...campaign, ruolo, eroe}]
  c: null,               // campagna aperta
  eroi: [], profili: {}, eventi: [], segreti: {}, minigiochi: [], prove: {},
  tab: null,
  editor: null,          // bozza nuovo evento (master)
  programmati: [],       // eventi preparati dal master, non ancora partiti
  risolvi: {},           // bozze di risoluzione per evento
  libere: {},            // risposte libere che il giocatore sta scrivendo, per evento
  authMode: 'login',
  dadi: { mod: 0, ultimo: null },
  canale: null,
  dungeon: null, eroiDungeon: [], mosseDungeon: [], segretiDungeon: null, dungeonBozza: null, ultimaMossa: null,
  ded: null, libreriaDungeon: [], // editor dei dungeon del master e la sua libreria
  sessione: null, presenze: [], sessioneBozza: null, riassunto: null, // prossima sessione e racconto per tutti
  falo: [], faloBozza: null, // il falò: messaggi e doni, e quello che si sta scrivendo
  daRidisegnare: false,
};

// ---------- utilità ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const d4 = () => 1 + Math.floor(Math.random() * 4);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Bozze (editor e verdetti del master, risposte libere del giocatore) nel telefono: iOS può ricaricare l'app se si passa ad altro
const bozza = {
  chiave: () => S.c && 'bozza-' + S.c.id,
  salva() { if (!S.c) return; const v = { editor: S.editor, risolvi: S.risolvi, libere: S.libere }; localStorage.setItem(this.chiave(), JSON.stringify(v)); },
  leggi() { try { return S.c && JSON.parse(localStorage.getItem(this.chiave()) || 'null'); } catch { return null; } },
};
// Doppio tocco per le azioni che non si annullano: il primo arma il tasto (per 4 s), il secondo conferma
function confermato(el, avviso = 'Tocca di nuovo per confermare') {
  if (el.classList.contains('armato')) return true;
  document.querySelectorAll('.armato').forEach((b) => b.classList.remove('armato'));
  el.classList.add('armato');
  toast(avviso);
  setTimeout(() => el.classList.remove('armato'), 4000);
  return false;
}
let toastT;
function toast(msg, errore = false) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'show' + (errore ? ' errore' : '');
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = ''), 3200);
}
function errore(e) {
  console.error(e);
  const m = e?.message || String(e);
  const traduzioni = {
    'Invalid login credentials': 'Username o password errati.',
    'User already registered': 'Questo username è già preso.',
    'Password should be at least 6 characters.': 'La password deve avere almeno 6 caratteri.',
    'Email not confirmed': 'Account non attivo: in Supabase va disattivata la conferma email.',
  };
  toast(traduzioni[m] || m, true);
}
const quando = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), ora = new Date();
  const giorno = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const g = Math.round((giorno(ora) - giorno(d)) / 86400000); // giorni di calendario, non ore
  const hh = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (g === 0) return 'oggi ' + hh;
  if (g === 1) return 'ieri ' + hh;
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ' ' + hh;
};
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isMaster = () => S.c && S.user && S.c.master_id === S.user.id;
const mioEroe = () => S.eroi.find((h) => h.player_id === S.user?.id);
const eroeDi = (id) => S.eroi.find((h) => h.id === id);
// un eroe in pausa non conta nei voti, nell'obiettivo di gruppo e per la bestia (il server fa lo stesso)
const inGioco = () => S.eroi.filter((h) => !h.pausa_dal);
const mioInGioco = () => { const h = mioEroe(); return h?.pausa_dal ? null : h; };

async function notifica(event_id, tipo) {
  try { await sb.functions.invoke('notifica', { body: { action: 'evento', event_id, tipo } }); }
  catch (e) { console.warn('notifica non inviata', e); }
}

// avvisa tutti i giocatori della campagna (solo il master può)
const avvisaGruppo = (tipo) => sb.functions.invoke('notifica', { body: { action: 'gruppo', campaign_id: S.c.id, tipo } }).catch((e) => console.warn('notifica non inviata', e));

// ---------- routing ----------
function vai(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener('hashchange', () => route());

async function route() {
  if (!S.user) return render();
  document.body.classList.add('caricando');
  try { await routeDentro(); } finally { document.body.classList.remove('caricando'); }
}
async function routeDentro() {
  const [, sez, id, tab] = (location.hash || '#/').split('/');
  if (sez === 'c' && id) {
    if (!S.c || S.c.id !== id) await apriCampagna(id);
    if (!S.c) return vai('#/');
    S.tab = tab || (isMaster() ? 'eventi' : 'avventure');
    if (S.tab === 'riassunto') await caricaRiassunto();
  } else {
    chiudiCampagna();
    if (sez !== 'eroe') await caricaCampagne();
  }
  render();
}

// ---------- dati ----------
async function caricaProfilo() {
  const { data } = await sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
  S.profile = data;
}

async function caricaCampagne() {
  const [{ data: cs, error }, { data: hs }] = await Promise.all([
    sb.from('campaigns').select('*').order('created_at', { ascending: false }),
    sb.from('heroes').select('*').eq('player_id', S.user.id),
  ]);
  if (error) return errore(error);
  const ids = (cs || []).map((c) => c.id);
  let pendenti = {};
  if (ids.length) {
    const { data: ev } = await sb.from('events').select('campaign_id,stato,hero_id').in('campaign_id', ids).neq('stato', 'risolto');
    for (const e of ev || []) {
      const c = cs.find((x) => x.id === e.campaign_id);
      const mio = (hs || []).some((h) => h.id === e.hero_id);
      const conta = c.master_id === S.user.id ? e.stato === 'risposto' : (mio && e.stato === 'in_attesa');
      if (conta) pendenti[e.campaign_id] = (pendenti[e.campaign_id] || 0) + 1;
    }
  }
  // minigioco di oggi già fatto? e la serie di ieri, per l'avviso in Home
  const mini = hs?.length ? (await sb.from('minigiochi').select('hero_id,giorno,serie,riposo').in('hero_id', hs.map((h) => h.id)).gte('giorno', giornoRoma(7))).data || [] : [];
  const { data: sess } = ids.length ? await sb.from('sessioni').select('*').in('campaign_id', ids) : {};
  S.campagne = (cs || []).map((c) => {
    const eroe = (hs || []).find((h) => h.campaign_id === c.id);
    const suoi = eroe ? mini.filter((m) => m.hero_id === eroe.id) : [];
    return {
      ...c,
      ruolo: c.master_id === S.user.id ? 'master' : 'giocatore',
      eroe,
      pendenti: pendenti[c.id] || 0,
      sessione: (sess || []).find((x) => x.campaign_id === c.id && !sessionePassata(x)),
      minigioco: !!eroe && !eroe.pausa_dal && !suoi.some((m) => m.giorno === giornoRoma()),
      serie: serieViva(suoi),
    };
  });
}

async function apriCampagna(id) {
  const { data: c, error } = await sb.from('campaigns').select('*').eq('id', id).maybeSingle();
  if (error || !c) { toast('Campagna non trovata', true); S.c = null; return; }
  S.c = c; S.editor = null; S.risolvi = bozza.leggi()?.risolvi || {}; S.libere = bozza.leggi()?.libere || {};
  await caricaDatiCampagna();
  if (S.canale) sb.removeChannel(S.canale);
  S.canale = sb.channel('c-' + id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'events', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'minigiochi', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'heroes', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'strade', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'voti_strada', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bestie', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'colpi_bestia', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'botteghe', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'acquisti', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dungeoni', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eroi_dungeon', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mosse_dungeon', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessioni', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'presenze', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'falo', filter: `campaign_id=eq.${id}` }, aggiornaLive)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'campaigns', filter: `id=eq.${id}` }, (p) => { if (S.c?.id === id) Object.assign(S.c, p.new); aggiornaLive(); })
    .subscribe();
}

function chiudiCampagna() {
  if (S.canale) { sb.removeChannel(S.canale); S.canale = null; }
  S.c = null; S.eroi = []; S.eventi = []; S.editor = null; S.stradaBozza = null; S.falo = []; S.faloBozza = null;
  S.sessione = null; S.presenze = []; S.sessioneBozza = null; S.riassunto = null;
  S.dungeon = null; S.eroiDungeon = []; S.mosseDungeon = []; S.segretiDungeon = null; S.dungeonBozza = null; S.ultimaMossa = null;
}

async function caricaDatiCampagna() {
  const id = S.c.id;
  const [{ data: eroi }, { data: eventi }, { data: minigiochi }, { data: tesoro }, { data: strada }, { data: voti }, { data: bestia }, { data: colpi }, { data: bottega }, { data: acquisti }, { data: dungeon }, { data: eroiDungeon }, { data: mosseDungeon }, { data: sessione }, { data: presenze }, { data: falo }] = await Promise.all([
    sb.from('heroes').select('*').eq('campaign_id', id).order('created_at'),
    sb.from('events').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(300),
    sb.from('minigiochi').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(300),
    sb.from('tesori').select('*').eq('campaign_id', id).maybeSingle(), // i giocatori lo vedono solo dopo che è stato trovato
    sb.from('strade').select('*').eq('campaign_id', id).eq('aperta', true).maybeSingle(),
    // shortcut: legge tutti i voti della campagna e filtra per strada aperta; con centinaia di votazioni conviene filtrare per strada_id
    sb.from('voti_strada').select('*').eq('campaign_id', id),
    sb.from('bestie').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('colpi_bestia').select('*').eq('campaign_id', id).gte('giorno', giornoRoma(8)),
    sb.from('botteghe').select('*').eq('campaign_id', id).maybeSingle(),
    sb.from('acquisti').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(200),
    sb.from('dungeoni').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('eroi_dungeon').select('*').eq('campaign_id', id),
    sb.from('mosse_dungeon').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(150),
    sb.from('sessioni').select('*').eq('campaign_id', id).maybeSingle(),
    sb.from('presenze').select('*').eq('campaign_id', id),
    sb.from('falo').select('*').eq('campaign_id', id).order('created_at', { ascending: false }).limit(100),
  ]);
  S.eroi = eroi || []; S.eventi = eventi || []; S.minigiochi = minigiochi || []; S.tesoro = tesoro;
  S.strada = strada; S.voti = (voti || []).filter((v) => v.strada_id === strada?.id); S.bestia = bestia; S.colpi = (colpi || []).filter((c) => c.bestia_id === bestia?.id);
  // se il master sposta la sessione, le risposte date per la data vecchia non valgono più
  S.sessione = sessione; S.presenze = (presenze || []).filter((p) => p.quando === sessione?.quando);
  if (S.tab === 'riassunto') await caricaRiassunto();
  S.bottega = bottega; S.acquisti = acquisti || [];
  S.dungeon = dungeon; S.eroiDungeon = (eroiDungeon || []).filter((x) => x.dungeon_id === dungeon?.id); S.mosseDungeon = mosseDungeon || [];
  S.falo = falo || [];
  if (dungeon && isMaster()) {
    const { data: seg } = await sb.from('dungeoni_segreti').select('*').eq('dungeon_id', dungeon.id).maybeSingle();
    S.segretiDungeon = seg;
  } else S.segretiDungeon = null;
  if (isMaster()) {
    const { data: lib } = await sb.from('dungeoni_master').select('id, nome, def, updated_at').order('updated_at', { ascending: false });
    S.libreriaDungeon = lib || [];
    const { data: prog } = await sb.from('eventi_programmati').select('*').eq('campaign_id', id).order('invio', { nullsFirst: false }).order('created_at');
    S.programmati = prog || [];
  } else S.programmati = [];
  const pids = [...new Set([S.c.master_id, ...S.eroi.map((h) => h.player_id)])];
  const { data: profs } = await sb.from('profiles').select('id,display_name').in('id', pids);
  S.profili = Object.fromEntries((profs || []).map((p) => [p.id, p.display_name]));
  if (isMaster() && S.eventi.length) {
    const { data: seg } = await sb.from('events_segreti').select('*').in('event_id', S.eventi.map((e) => e.id));
    S.segreti = Object.fromEntries((seg || []).map((s) => [s.event_id, s.esiti]));
  }
}

// il riassunto lo prepara il server: gli eventi dei compagni non si leggono dalle tabelle
async function caricaRiassunto() {
  const { data, error } = await sb.rpc('riassunto_campagna', { p_campaign: S.c.id });
  if (error) return errore(error);
  S.riassunto = data;
}

let liveT;
function aggiornaLive() {
  clearTimeout(liveT);
  liveT = setTimeout(async () => {
    if (!S.c) return;
    await caricaDatiCampagna();
    ridisegnaSeLibero();
  }, 400);
}
const staScrivendo = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
// non ridisegnare mentre il master sta scrivendo un evento o qualcuno sta scrivendo: lo farà focusout
function ridisegnaSeLibero() {
  if (S.editor || staScrivendo() || S.pescaAttiva || S.tab === 'editor') { S.daRidisegnare = true; return; }
  render();
}

// ---------- render ----------
function render() {
  S.daRidisegnare = false;
  if (!S.user) return (app.innerHTML = vistaAuth());
  const [, sez, arg] = (location.hash || '#/').split('/');
  if (sez === 'eroe') { app.innerHTML = vistaCreaEroe(decodeURIComponent(arg || '')); return anteprimaEroe(); }
  if (sez === 'c' && S.c) { if (isMaster()) bozza.salva(); app.innerHTML = vistaCampagna(); return centraMappa(); }
  app.innerHTML = vistaHome();
}

// le mappe più larghe dello schermo si scorrono: si parte dalla stanza dell'eroe (o dal centro)
function centraMappa() {
  document.querySelectorAll('.dscorri').forEach((d) => {
    const q = d.querySelector('.dstanza.qui');
    d.scrollLeft = (q ? q.offsetLeft + q.offsetWidth / 2 : d.scrollWidth / 2) - d.clientWidth / 2;
  });
}

function barra(titolo, indietro) {
  return `<div class="topbar">
    ${indietro ? `<button class="secondario mini" data-act="vai" data-to="${indietro}" aria-label="Indietro">◀</button>` : ''}
    <h1>${esc(titolo)}</h1>
  </div>`;
}

// ---- Vedute: il paesaggio della casella del gruppo, all'ora vera (paesaggi.js) ----
const terrenoGruppo = (c = S.c) => (c?.posizione ? D.terrenoDi(c.posizione) : 'G');
// gli eroi in fila sul paesaggio; il proprio sta davanti
const inFila = (eroi, mioId) => `<div class="fila">${[...eroi].sort((a, b) => (a.id === mioId) - (b.id === mioId))
  .map((h) => `<span class="${h.id === mioId ? 'mio' : ''}">${spriteEroe(h)}</span>`).join('')}</div>`;
function vedutaCampagna() {
  const t = terrenoGruppo(), pos = S.c.posizione;
  return `<div class="veduta ${paesaggio(t, undefined, 88, 54)}">
    <span class="targa">${ic('mappa')} ${pos ? `${D.TERRENI[t].nome} · ${pos}` : 'In viaggio'}</span>
    ${SPRITE_EROI ? inFila(S.eroi, mioEroe()?.id) : ''}</div>`;
}

// ---- Accesso ----
function vistaAuth() {
  const reg = S.authMode === 'registrati';
  return `
  <div class="veduta accesso ${paesaggio('C', undefined, 170, 128)}"><div class="logo">${stemma(4)}<span>Always On</span><big>Cerulea</big></div></div>
  <p class="motto">L'avventura continua tra una sessione e l'altra</p>
  <form class="box" data-form="auth">
    <h2 style="margin-top:0">${reg ? 'Nuovo avventuriero' : 'Bentornato, eroe'}</h2>
    ${reg ? `<label for="f-nome">Il tuo nome (quello vero, non dell'eroe)</label><input id="f-nome" name="nome" required maxlength="40" autocomplete="nickname">` : ''}
    <label for="f-user">Username</label><input id="f-user" name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9._\\-]+" title="Lettere, numeri, punto, trattino e trattino basso" autocomplete="username" autocapitalize="none" spellcheck="false">
    <label for="f-pass">Password</label><input id="f-pass" name="password" type="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}">
    <p></p>
    <button class="full" type="submit">${reg ? 'Crea account' : 'Entra'}</button>
    <p style="text-align:center"><button type="button" class="link" data-act="authMode">${reg ? 'Hai già un account? Entra' : 'Prima volta? Crea un account'}</button></p>
  </form>`;
}

// ---- Home ----
function vistaHome() {
  const master = S.campagne.filter((c) => c.ruolo === 'master');
  const gioco = S.campagne.filter((c) => c.ruolo === 'giocatore');
  const card = (c) => `
    <div class="box click campagna" data-act="vai" data-to="#/c/${c.id}">
      <div class="striscia ${paesaggio(terrenoGruppo(c), undefined, 70, 47)}">${c.eroe && SPRITE_EROI ? inFila([c.eroe], c.eroe.id) : ''}</div>
      <div class="row spread">
        <h3 style="margin:0">${esc(c.name)}</h3>
        ${c.pendenti ? `<span class="stato risposto">${c.pendenti} ${c.ruolo === 'master' ? 'da risolvere' : c.pendenti === 1 ? 'nuova' : 'nuove'}</span>` : ''}
      </div>
      ${c.minigioco ? `<p class="small pronto">${ic('scintilla')} Minigioco del giorno pronto${c.serie ? ` · ${ic('fiamma')} non perdere la serie di ${c.serie} ${c.serie === 1 ? 'giorno' : 'giorni'}!` : ''}</p>` : ''}
      ${c.sessione ? `<p class="small">${ic('tenda')} Prossima sessione: <b>${dataSessione(c.sessione.quando)}</b> · <span data-conto="${c.sessione.quando}">${conto(c.sessione.quando)}</span></p>` : ''}
      <p class="muted small">${c.ruolo === 'master' ? 'Sei il master' : `Giochi come <b>${esc(c.eroe?.name)}</b> (${esc(c.eroe?.stirpe)})`}</p>
    </div>`;
  return `
  ${barra('Ciao, ' + (S.profile?.display_name || 'eroe'))}
  ${bannerInstalla()}
  ${gioco.length ? `<h2>Le tue avventure</h2>${gioco.map(card).join('')}` : ''}
  ${master.length ? `<h2>Campagne che guidi</h2>${master.map(card).join('')}` : ''}
  ${!S.campagne.length ? `<div class="box vuoto-stato">${ic('mappa')}Non sei ancora in nessuna campagna.<br>Unisciti con il codice del master, oppure creane una.</div>` : ''}
  <h2>Unisciti a una campagna</h2>
  <form class="box row" data-form="unisciti">
    <input name="codice" placeholder="Codice (es. A1B2C3)" maxlength="6" class="grow" style="text-transform:uppercase" required>
    <button type="submit">Crea eroe</button>
  </form>
  <details class="box"><summary>Sono il master: crea campagna</summary>
    <form data-form="crea-campagna" class="row" style="margin-top:8px">
      <input name="nome" placeholder="Nome della campagna" class="grow" required maxlength="60">
      <button type="submit">Crea</button>
    </form>
  </details>
  <p style="text-align:center"><button class="link" data-act="esci">Esci dall'account</button></p>`;
}

function bannerInstalla() {
  if (isStandalone || !(isIOS || /android/i.test(navigator.userAgent))) return '';
  return `<div class="box evidenza small">
    <b>Installa l'app</b> per ricevere le notifiche:
    ${isIOS ? 'in Safari tocca <b>Condividi</b> ⬆️ e poi <b>Aggiungi alla schermata Home</b>. Poi apri l\'app dall\'icona.'
            : 'apri il menu ⋮ del browser e scegli <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>).'}
  </div>`;
}

// ---- Creazione eroe ----
// Tasti numerati (comodi al tocco). Negli attributi scegliere un valore già usato lo scambia, così restano sempre 3, 2 e 1
const tasti = (campo, nome, val, max, azione = 'anteprima-eroe') => `<div class="stat" role="radiogroup" aria-label="${nome}"><span class="nome">${nome}</span><div class="scelta-num">${
  Array.from({ length: max }, (_, i) => i + 1).map((n) => `<label class="tasto-stirpe"><input type="radio" name="${campo}" value="${n}" ${n === val ? 'checked' : ''} data-act-change="${azione}">${n}</label>`).join('')}</div></div>`;
function vistaCreaEroe(codice) {
  const st = Object.keys(D.STIRPI);
  return `
  ${barra('Nuovo eroe', '#/')}
  ${S.nomeCampagna ? `<p class="small">Ti unisci a <b>${esc(S.nomeCampagna)}</b>.</p>` : ''}
  <form class="box pergamena" data-form="crea-eroe">
    <input type="hidden" name="codice" value="${esc(codice)}">
    ${SPRITE_EROI ? `<div class="sprite-anteprima ${paesaggio('G', undefined, 120, 84)}" id="sprite-anteprima"></div>` : ''}
    <label for="f-eroe">Nome dell'eroe</label>
    <div class="row"><input id="f-eroe" name="nome" required maxlength="30" class="grow" value="${esc(pick(D.NOMI))}"><button type="button" class="icona secondario" data-act="dado-campo" data-campo="nome" data-lista="NOMI" title="Tira un nome">${ic('dado')}</button></div>
    <label>Stirpe</label>
    <div class="scelta-stirpe">${st.map((s, i) => `<label class="tasto-stirpe"><input type="radio" name="stirpe" value="${s}" ${i ? '' : 'checked'} data-act-change="anteprima-eroe">${s}</label>`).join('')}</div>
    <p class="small muted" id="desc-stirpe"></p>
    <label>Aspetto</label>
    ${tasti('tipo', 'Tipo', 1, 2)}<div id="scelta-corporatura">${tasti('corporatura', 'Corporatura', 1, 3)}</div>
    <label>Distribuisci 3, 2 e 1 tra gli attributi</label>
    ${Object.entries(D.ATTRIBUTI).map(([k, a], i) => tasti(k, a.nome, 3 - i, 3, 'valore-attributo')).join('')}
    <p class="small" id="anteprima-attributi"></p>
    <label for="f-oggetto">Oggetto speciale</label>
    <div class="row"><select id="f-oggetto" name="oggetto" class="grow">${D.OGGETTI_SPECIALI.map((o) => `<option value="${o.nome}">${o.nome} — ${o.desc}</option>`).join('')}</select>
    <button type="button" class="icona secondario" data-act="dado-campo" data-campo="oggetto" data-lista="OGGETTI" title="Tira l'oggetto">${ic('dado')}</button></div>
    <p class="small muted">Partirai con 3 cuori, 3 energie, 15 gemme, una borsa piccola (4 slot) e l'arma della tua stirpe.</p>
    <button class="full" type="submit">Entra a Cerulea</button>
  </form>`;
}

const aspettoDa = (f) => ({ tipo: +f.tipo.value, acconciatura: 1, corporatura: +f.corporatura.value, colore: 1 });

function anteprimaEroe() {
  const f = document.querySelector('[data-form="crea-eroe"]');
  if (!f) return;
  const s = D.STIRPI[f.stirpe.value];
  const v = (k) => +f[k].value + (s.mod[k] || 0);
  const somma = [+f.forza.value, +f.coraggio.value, +f.intuito.value].sort().join();
  document.getElementById('desc-stirpe').textContent = `Arma: ${s.arma}. Speciale: ${s.speciale}`;
  document.getElementById('scelta-corporatura').hidden = !contaCorporatura(f.stirpe.value, f.tipo.value);
  if (SPRITE_EROI) {
    // cambia solo il src dell'immagine esistente: ricrearla la fa sparire per un attimo (lampeggio)
    const box = document.getElementById('sprite-anteprima'), nuovo = spriteEroe({ stirpe: f.stirpe.value, aspetto: aspettoDa(f) }, 3);
    const img = box.querySelector('img'), src = nuovo.match(/src="([^"]+)"/)[1];
    if (!img) box.innerHTML = nuovo; else if (img.getAttribute('src') !== src) { img.src = src; img.classList.toggle('fine', nuovo.includes(' fine"')); }
  }
  document.getElementById('anteprima-attributi').innerHTML = somma !== '1,2,3'
    ? '<span class="chip neg">Usa ogni valore (3, 2, 1) una sola volta</span>'
    : `Valori finali: <b>Forza ${v('forza')}</b> · <b>Coraggio ${v('coraggio')}</b> · <b>Intuito ${v('intuito')}</b>`;
}

// ---- Campagna ----
function vistaCampagna() {
  const m = isMaster();
  const daRisolvere = S.eventi.filter((e) => e.stato === 'risposto').length;
  const mio = mioEroe();
  // +1 sulla scheda Avventure finché il minigioco di oggi non è stato giocato
  const nuovi = mio ? S.eventi.filter((e) => e.hero_id === mio.id && e.stato === 'in_attesa').length + sessioneDaConfermare(mio)
    + (mio.pausa_dal ? 0 : !S.minigiochi.some((x) => x.hero_id === mio.id && x.giorno === giornoRoma())
      + (!!S.strada && !S.voti.some((v) => v.hero_id === mio.id)) + (bestiaViva() && !S.colpi.some((c) => c.hero_id === mio.id && c.giorno === giornoRoma()))) + (S.tab !== 'falo' && faloNuovi() > 0) : 0;
  const tabs = m
    ? [['eventi', 'Eventi', daRisolvere, 'pergamena'], ['eroi', 'Eroi', 0, 'elmo'], ['mappa', 'Mappa', 0, 'mappa'],
      ...(dungeonVisibile() || S.tab === 'dungeon' ? [['dungeon', 'Dungeon', 0, 'fiamma']] : []), ['diario', 'Diario', 0, 'libro'], ['opzioni', 'Altro', 0, 'ingranaggio']]
    : [['avventure', 'Avventure', nuovi, 'pergamena'], ['scheda', 'Scheda', 0, 'cuore'], ['mappa', 'Mappa', 0, 'mappa'],
      // la scheda Dungeon c'è mentre un dungeon è aperto; il numero sono le mosse rimaste oggi
      ...(dungeonVisibile() || S.tab === 'dungeon' ? [['dungeon', 'Dungeon', mosseRimaste(mio), 'fiamma']] : []),
      // la scheda Bottega c'è solo mentre il master la tiene aperta
      ...(bottegaAperta() || S.tab === 'bottega' ? [['bottega', 'Bottega', 0, 'bottega']] : []), ['dadi', 'Dadi', 0, 'dado'], ['opzioni', 'Altro', 0, 'ingranaggio']];
  // falò e riassunto si aprono da Avventure (o da Eventi): in basso resta accesa quella scheda
  const attiva = ['falo', 'riassunto'].includes(S.tab) ? (m ? 'eventi' : 'avventure') : S.tab;
  let corpo = '';
  if (S.tab === 'falo' && (m || mio)) corpo = tabFalo(mio);
  else if (S.tab === 'mappa') corpo = tabMappa();
  else if (S.tab === 'riassunto') corpo = tabRiassunto();
  else if (S.tab === 'editor' && m) corpo = E.vistaEditor(editorDungeon());
  else if (S.tab === 'dungeon' && (m || mio)) corpo = tabDungeon(mio);
  else if (m) {
    corpo = S.tab === 'eroi' ? tabEroiMaster() : S.tab === 'diario' ? tabDiario() : S.tab === 'opzioni' ? tabOpzioni() : tabEventiMaster();
  } else {
    if (!mio) corpo = `<div class="box vuoto-stato">${ic('elmo')}Non hai un eroe in questa campagna.</div>`;
    else corpo = S.tab === 'scheda' ? schedaEroe(mio, true) : S.tab === 'bottega' ? tabBottega(mio) : S.tab === 'dadi' ? tabDadi(mio) : S.tab === 'opzioni' ? tabOpzioni() : tabAvventure(mio);
  }
  return `
  ${barra(S.c.name, '#/')}
  <nav class="tabs">${tabs.map(([k, l, n, i]) => `<button class="${attiva === k ? 'attivo' : ''}" ${attiva === k ? 'aria-current="page"' : ''} data-act="vai" data-to="#/c/${S.c.id}/${k}"><span class="tab-ic">${ic(i)}${n ? `<span class="badge">${n}</span>` : ''}</span>${l}</button>`).join('')}</nav>
  ${['avventure', 'eventi'].includes(S.tab) ? vedutaCampagna() : ''}
  ${corpo}`;
}

// ---- Effetti ----
function chipsEffetti(e) {
  if (!e) return '';
  const out = [];
  for (const [k, v] of Object.entries(e)) {
    const def = D.EFFETTI[k];
    if (!def) continue;
    if (def.num) { if (+v) out.push(`<span class="chip ${v > 0 ? 'pos' : 'neg'}">${def.pix ? ic(def.pix) : def.icona} ${v > 0 ? '+' : ''}${v} ${def.nome}</span>`); }
    else for (const x of v || []) {
      const cls = k.startsWith('segni') ? 'segno' : k.endsWith('remove') ? 'neg' : 'pos';
      out.push(`<span class="chip ${cls}">${k === 'oggetti_add' ? ic(iconaOggetto(x)) : def.icona} ${esc(x)}</span>`);
    }
  }
  return out.join('');
}
const listaEffetti = (obj) => {
  const l = [];
  for (const [k, v] of Object.entries(obj || {})) {
    if (!D.EFFETTI[k]) continue;
    if (D.EFFETTI[k].num) l.push({ tipo: k, valore: String(v) });
    else for (const x of v) l.push({ tipo: k, valore: x });
  }
  return l;
};
const oggettoEffetti = (lista) => {
  const o = {};
  for (const { tipo, valore } of lista || []) {
    const def = D.EFFETTI[tipo];
    if (!def || String(valore).trim() === '') continue;
    if (def.num) { const n = parseInt(valore, 10); if (n) o[tipo] = (o[tipo] || 0) + n; }
    else (o[tipo] ||= []).push(String(valore).trim());
  }
  return o;
};

// ---- Dadi ----
// attesa: il risultato resta nascosto finché atterra() non ci posa sopra i dadi in volo (dadi.js)
function htmlDadi(t, attesa = false) {
  if (!t) return '';
  // conta il primo dado col risultato; se il risultato è 4 contano (e fanno critico) tutti i 4
  const top = t.dadi.indexOf(t.risultato), conta = (v, i) => i === top || (v === 4 && t.risultato === 4);
  return `<div class="dadi ${attesa ? 'attesa' : ''}">${t.dadi.map((v, i) => dado(v, conta(v, i) ? 'top' : 'scarto')).join('')}</div>`;
}
const VERDETTI = { fallimento: 'Fallimento', parziale: 'Riuscita, ma con un costo', successo: 'Riuscita!' };
function htmlVerdetto(t) {
  if (!t) return '';
  return `<div class="verdetto ${t.fascia}">${t.molto_riuscita ? 'Molto riuscita!' : VERDETTI[t.fascia]}${t.attributo ? ` <span class="small">(${D.ATTRIBUTI[t.attributo].nome} ${t.n}D)</span>` : ''}</div>`;
}

// ---- Giocatore: avventure ----
function tabAvventure(eroe) {
  const miei = S.eventi.filter((e) => e.hero_id === eroe.id);
  const attesa = miei.filter((e) => e.stato === 'in_attesa');
  const altri = miei.filter((e) => e.stato !== 'in_attesa');
  const ciao = S.benvenuto; S.benvenuto = null; // solo alla prima apertura dopo la creazione
  return `
  ${ciao ? `<div class="box pergamena benvenuto"><h2 style="margin-top:0">Benvenuto a Cerulea, ${esc(ciao)}!</h2>
    <p>Qui arrivano gli scenari del master: scegli cosa fa il tuo eroe e tira i dadi.</p>
    <p>Ogni giorno, qui sotto, c'è anche un minigioco che dipende da dove si trova il gruppo sulla mappa.</p></div>` : ''}
  ${bannerNotifiche()}
  ${eroe.pausa_dal ? `<div class="box evidenza"><p>${ic('luna')} <b>${esc(eroe.name)} è in pausa</b> dal ${dataBreve(eroe.pausa_dal)}. ${NOTA_PAUSA}</p>
    <button class="full" data-act="pausa" data-h="${eroe.id}">Torna in gioco</button></div>` : ''}
  ${boxSessione(eroe)}
  ${boxStrada(mioInGioco())}
  ${boxBestia(mioInGioco())}
  ${bottegaAperta() ? `<div class="box pergamena row spread"><span>${ic('bottega')} <b>${D.BOTTEGHE[S.bottega.tipo].arrivo}</b>: resta fino al ${dataBreve(S.bottega.chiude)}.</span>
    <button class="mini" data-act="vai" data-to="#/c/${S.c.id}/bottega">Entra</button></div>` : ''}
  ${dungeonAperto() ? `<div class="box pergamena row spread"><span>${ic('fiamma')} <b>${esc(S.dungeon.nome)}</b> è aperto: ${mosseRimaste(eroe) ? `oggi hai ancora ${mosseRimaste(eroe)} ${mosseRimaste(eroe) === 1 ? 'mossa' : 'mosse'}` : 'per oggi hai finito le mosse'}.</span>
    <button class="mini" data-act="vai" data-to="#/c/${S.c.id}/dungeon">Entra</button></div>` : ''}
  ${boxFalo()}
  ${eroe.pausa_dal ? '' : boxMinigioco(eroe)}
  ${debug() ? `<div class="box pergamena"><h2 style="margin-top:0">Dungeon · DEBUG</h2>
    <p class="small">Apre un dungeon pronto nella campagna (senza notifiche) o ridà le mosse di oggi.</p>
    <div class="stack">${[...G.PRONTI.map((p) => [p.cod, `Apri ${p.nome}`]), ['mosse', 'Ridammi le 3 mosse e svegliami']]
      .map(([a, t]) => `<button class="secondario" data-act="debug-dungeon" data-azione="${a}">${t}</button>`).join('')}</div></div>` : ''}
  ${debug() ? `<div class="box pergamena"><h2 style="margin-top:0">Giochi di gruppo · DEBUG</h2>
    <p class="small">Fa le mosse del master e il passare dei giorni. Dati veri della campagna: niente notifiche.</p>
    <div class="stack">${[['strada', 'Proponi 3 strade a caso'], ['chiudi', 'Chiudi il voto'], ['bestia', 'Fai comparire una bestia (12 PV)'], ['giorno', 'Fai passare un giorno (puoi riattaccare)']]
      .map(([a, t]) => `<button class="secondario" data-act="debug-gruppo" data-azione="${a}">${t}</button>`).join('')}</div></div>` : ''}
  ${debug() ? Object.keys(MINIGIOCHI).map((g) => boxMinigioco(eroe, g)).join('') : ''}
  ${attesa.length ? attesa.map((e) => cardEventoGiocatore(e)).join('') : `<div class="box vuoto-stato">${ic('pergamena')}Nessuna nuova avventura per ora.<br>Il master ti scriverà presto…</div>`}
  ${altri.length ? `<h2>Il tuo diario</h2>${altri.map((e) => cardEventoGiocatore(e)).join('')}` : ''}`;
}

const NOTA_PAUSA = 'Un eroe in pausa non blocca voti e obiettivo di gruppo, non fa arrabbiare la bestia e non perde cuori per lei. Intanto non gioca i minigiochi e non prende i premi di gruppo.';

// ---- Prossima sessione: data, conto alla rovescia, presenze ----
const ORE = 3600e3, SERATA = 12 * ORE; // dopo 12 ore dall'inizio la serata è finita (come sul server)
const sessionePassata = (x) => Date.parse(x.quando) + SERATA < Date.now();
const dataSessione = (iso) => new Date(iso).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
function conto(iso) {
  const min = Math.ceil((Date.parse(iso) - Date.now()) / 60e3);
  if (min <= 0) return 'si gioca adesso!';
  const g = Math.floor(min / 1440), h = Math.floor(min / 60) % 24, m = min % 60;
  const n = (v, uno, tanti) => (v ? `${v} ${v === 1 ? uno : tanti}` : '');
  const parti = g ? [n(g, 'giorno', 'giorni'), n(h, 'ora', 'ore')] : [n(h, 'ora', 'ore'), n(m, 'minuto', 'minuti')];
  return `tra ${parti.filter(Boolean).join(' e ')}`;
}
setInterval(() => document.querySelectorAll('[data-conto]').forEach((x) => { x.textContent = conto(x.dataset.conto); }), 20e3);
const PRESENZE = { si: ['spunta', 'Ci sono'], forse: ['luna', 'Forse'], no: ['croce', 'Non posso'] };
const sessioneViva = () => (S.sessione && !sessionePassata(S.sessione) ? S.sessione : null);
const presenzaDi = (h) => S.presenze.find((p) => p.hero_id === h.id)?.risposta;
const sessioneDaConfermare = (h) => +(!!sessioneViva() && Date.parse(S.sessione.quando) > Date.now() && !presenzaDi(h));
function boxSessione(eroe) {
  const m = isMaster(), x = sessioneViva(), b = S.sessioneBozza;
  const vaiRiassunto = `<button class="full secondario" data-act="vai" data-to="#/c/${S.c.id}/riassunto">${ic('libro')} Cosa è successo nel frattempo</button>`;
  const titolo = `<h2 style="margin-top:0">${ic('tenda')} Prossima sessione</h2>`;
  if (m && b) return `<div class="box pergamena sessione">${titolo}
    <form data-form="sessione"><label for="s-quando">Giorno e ora (ora italiana)</label>
      <input id="s-quando" name="quando" type="datetime-local" required min="${D.isoInRoma(Date.now())}" data-bind="sessione.quando" value="${esc(b.quando)}">
      <label for="s-nota">Nota per il gruppo (facoltativa)</label>
      <input id="s-nota" name="nota" maxlength="120" data-bind="sessione.nota" value="${esc(b.nota)}" placeholder="es. Da Marco, portate i dadi">
      <p class="small muted">I giocatori ricevono una notifica e dicono se ci sono. Se cambi giorno o ora, lo richiediamo a tutti.</p>
      <div class="row"><button type="submit" class="grow">Salva</button><button type="button" class="secondario" data-act="sessione-chiudi">Annulla</button></div></form></div>`;
  if (!x) return `<div class="box pergamena sessione">${titolo}
    <p class="small">${m ? 'Scegli quando si gioca: il gruppo vede il conto alla rovescia e ti dice chi c\'è.' : 'Il master non ha ancora scelto la data.'}</p>
    <div class="stack">${m ? '<button class="full" data-act="sessione-modifica">Fissa la data</button>' : ''}${vaiRiassunto}</div></div>`;
  const mia = eroe && presenzaDi(eroe);
  const righe = [...Object.entries(PRESENZE).map(([k, [icona, testo]]) => [icona, { si: 'Ci sono', forse: 'Forse', no: 'Non possono' }[k] || testo, S.eroi.filter((h) => presenzaDi(h) === k)]),
    ['pergamena', 'Devono rispondere', S.eroi.filter((h) => !presenzaDi(h) && !h.pausa_dal)]].filter(([, , l]) => l.length);
  return `<div class="box pergamena sessione">${titolo}
    <p class="quando"><b>${dataSessione(x.quando)}</b><span class="conto" data-conto="${x.quando}">${conto(x.quando)}</span></p>
    ${x.nota ? `<p>${esc(x.nota)}</p>` : ''}
    ${eroe ? `<div class="row presenza" role="group" aria-label="Ci sarai?">${Object.entries(PRESENZE).map(([k, [icona, testo]]) =>
      `<button class="mini grow ${mia === k ? '' : 'secondario'}" data-act="presenza" data-r="${k}" aria-pressed="${mia === k}">${ic(icona)} ${testo}</button>`).join('')}</div>` : ''}
    ${righe.map(([icona, testo, l]) => `<p class="small">${ic(icona)} ${testo}: <b>${l.map((h) => esc(h.name)).join(', ')}</b></p>`).join('')}
    <div class="stack">${vaiRiassunto}
    ${m ? `<div class="row"><button class="mini secondario grow" data-act="sessione-modifica">Cambia</button><button class="mini secondario grow" data-act="sessione-annulla">Togli la data</button></div>` : ''}</div></div>`;
}

// ---- Riassunto per tutti: cosa è successo dall'ultima sessione ----
function tabRiassunto() {
  const r = S.riassunto, indietro = `<button class="mini secondario" data-act="vai" data-to="#/c/${S.c.id}">◀ Torna alla campagna</button>`;
  if (!r) return `<div class="box vuoto-stato">${ic('libro')}Il riassunto non è arrivato.<br>${indietro}</div>`;
  const nome = (id) => esc(eroeDi(id)?.name || 'un eroe');
  const giorno = (iso) => new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  const fatti = [
    r.strade.length && [ic('mappa'), `Il gruppo ha scelto la strada per ${r.strade.map(nomeCasella).join(', poi ')}.`],
    ...r.bestie.map((b) => [ic('fiamma'), b.stato === 'sconfitta' ? `La bestia <b>${esc(b.nome)}</b> è stata abbattuta: colpo finale di ${nome(b.finale)}.`
      : b.stato === 'fuggita' ? `La bestia <b>${esc(b.nome)}</b> è fuggita.` : `La bestia <b>${esc(b.nome)}</b> minaccia ancora il gruppo.`]),
    ...r.dungeon.map((d) => [ic('spada'), d.stato === 'completato' ? `<b>${esc(d.nome)}</b> è stato completato${d.finale ? `: colpo finale di ${nome(d.finale)}` : ''}.`
      : d.stato === 'aperto' ? `Il gruppo sta esplorando <b>${esc(d.nome)}</b>.` : `<b>${esc(d.nome)}</b> si è richiuso prima che il gruppo lo finisse.`]),
    r.tesoro && [ic('scrigno'), `${nome(r.tesoro.hero_id)} ha trovato il tesoro nascosto: <b>${esc(r.tesoro.cosa)}</b>.`],
  ].filter(Boolean);
  const eroi = r.eroi.map((x) => {
    const parti = [x.partite && `${x.partite} ${x.partite === 1 ? 'minigioco' : 'minigiochi'}${x.gemme > 0 ? ` e ${x.gemme} ${x.gemme === 1 ? 'gemma vinta' : 'gemme vinte'}` : ''}`,
      x.acquisti && `${x.acquisti} ${x.acquisti === 1 ? 'acquisto' : 'acquisti'} in bottega`, x.curiosita.length && `curiosità: ${x.curiosita.map(esc).join(', ')}`];
    return `<p><b>${nome(x.hero_id)}</b> · ${parti.filter(Boolean).join(' · ')}</p>`;
  });
  const vuoto = !fatti.length && !eroi.length && !r.eventi.length;
  return `<div class="box pergamena"><h2 style="margin-top:0">${ic('libro')} Cosa è successo nel frattempo</h2>
      <p class="small">${r.prima ? 'Dall\'inizio della campagna' : `Dalla sessione del ${giorno(r.da)}`}${r.serata ? ' fino a stasera' : ' a oggi'}.</p>
      ${isMaster() ? '<p class="small muted">Lo vedono tutti i giocatori. Dal Diario puoi togliere un evento che deve restare segreto.</p>' : ''}
      ${fatti.map(([i, t]) => `<p class="fatto">${i}<span>${t}</span></p>`).join('')}${indietro}</div>
    ${r.eventi.length ? `<h2>Avventure</h2>${r.eventi.map((e) => `<div class="box pergamena"><div class="evento-luogo">${nome(e.hero_id)}${e.luogo ? ` · ${esc(e.luogo)}` : ''} · ${quando(e.quando)}</div>
      <p class="small">${esc(e.scenario)}</p>${e.scelta ? `<p><b>→ ${esc(e.scelta)}</b></p>` : ''}<p>${esc(e.esito)}</p><div>${chipsEffetti(e.effetti)}</div></div>`).join('')}` : ''}
    ${eroi.length ? `<h2>Tra un'avventura e l'altra</h2><div class="box">${eroi.join('')}</div>` : ''}
    ${vuoto ? `<div class="box vuoto-stato">${ic('tenda')}Tutto tranquillo: ancora niente da raccontare.</div>` : ''}`;
}

// ---- Falò: gli eroi (e il master) si scrivono; gli eroi si regalano gemme, cibo, bombe e oggetti ----
// Tutto passa dal server (falo_scrivi, falo_dona). L'ultimo messaggio visto resta nel telefono, per contare i nuovi.
const CONTATI_FALO = { gemme: ['gemme', 'gemma', 'gemme'], spuntino: ['spuntini', 'spuntino', 'spuntini'], pasto: ['pasti', 'pasto', 'pasti'], bomba: ['bombe', 'bomba', 'bombe'] }; // campo, uno, tanti
const nomeDono = (cosa, n) => (cosa in CONTATI_FALO ? `${n} ${CONTATI_FALO[cosa][n === 1 ? 1 : 2]}` : cosa);
const bozzaFalo = () => (S.faloBozza ||= { testo: '', a: '', cosa: 'gemme', quanti: '1', nota: '' });
const faloVisto = () => localStorage.getItem('falo-visto-' + S.c.id) || '';
const mioFalo = (x) => (isMaster() ? !x.hero_id : x.hero_id === mioEroe()?.id);
const faloNuovi = () => { const v = faloVisto(); return S.falo.filter((x) => x.created_at > v && !mioFalo(x)).length; };
const nomeFalo = (x) => (x.hero_id ? eroeDi(x.hero_id)?.name || 'Un eroe' : 'Il master');
const avvisaFalo = (id) => sb.functions.invoke('notifica', { body: { action: 'falo', id } }).catch((e) => console.warn('notifica non inviata', e));

// l'invito a sedersi, in Avventure e in Eventi
function boxFalo() {
  const n = faloNuovi(), u = S.falo[0];
  const ultimo = !u ? 'Il fuoco è acceso: scrivi ai compagni o fai un dono.'
    : u.dono ? `${esc(nomeFalo(u))} ha fatto un dono a ${esc(eroeDi(u.a_hero_id)?.name || 'un eroe')}.`
      : `<b>${esc(nomeFalo(u))}:</b> «${esc(u.testo.length > 70 ? u.testo.slice(0, 70) + '…' : u.testo)}»`;
  return `<div class="box pergamena row spread invito-falo"><span>${ic('fiamma')} <b>Il falò</b>${n ? ` <span class="stato risposto">${n} ${n === 1 ? 'nuovo' : 'nuovi'}</span>` : ''}<br><span class="small">${ultimo}</span></span>
    <button class="mini" data-act="vai" data-to="#/c/${S.c.id}/falo">Siediti</button></div>`;
}

function tabFalo(eroe) {
  const m = isMaster(), b = bozzaFalo(), visto = faloVisto();
  // metà eroi per lato, tutti rivolti al fuoco
  const meta = Math.ceil(S.eroi.length / 2), lato = (l) => l.map((h) => `<span>${spriteEroe(h)}</span>`).join('');
  const scenaFalo = `<div class="scena-falo ${paesaggio(terrenoGruppo(), 'notte', 100, 58)}" role="img" aria-label="Gli eroi attorno al falò">
    <div class="lato">${lato(S.eroi.slice(0, meta))}</div><div class="fuoco">${[0, 1, 2].map((i) => disegnino('falo' + i)).join('')}</div><div class="lato destra">${lato(S.eroi.slice(meta))}</div></div>`;
  const riga = (x) => {
    const chi = eroeDi(x.hero_id), togli = !x.dono && (m || mioFalo(x));
    return `<div class="voce-falo ${x.created_at > visto && !mioFalo(x) ? 'nuova' : ''} ${x.dono ? 'dono' : ''}">
      <span class="faccia">${chi ? spriteEroe(chi, 1) : ic('pergamena')}</span>
      <div class="grow"><div class="small"><b>${esc(nomeFalo(x))}</b> <span class="muted">· ${quando(x.created_at)}</span></div>
        ${x.dono ? `<div>Regala a <b>${esc(eroeDi(x.a_hero_id)?.name || 'un eroe')}</b> ${chipsEffetti(x.dono)}</div>` : ''}
        ${x.testo ? `<p class="testo">${esc(x.testo)}</p>` : ''}</div>
      ${togli ? `<button class="mini secondario" data-act="falo-togli" data-id="${x.id}" aria-label="Togli il messaggio">✕</button>` : ''}</div>`;
  };
  const html = `${scenaFalo}
  <div class="box pergamena"><h2 style="margin-top:0">${ic('fiamma')} Il falò</h2>
    <label for="falo-testo">${m ? 'Scrivi agli eroi come master' : `Cosa dice ${esc(eroe.name)}?`}</label>
    <textarea id="falo-testo" data-bind="falo.testo" maxlength="300" style="min-height:70px" placeholder="${m ? 'Una voce dal buio racconta…' : 'Racconta, chiedi, prendi in giro…'}">${esc(b.testo)}</textarea>
    <button class="full" style="margin-top:8px" data-act="falo-scrivi">Scrivi al falò</button></div>
  ${m ? '' : boxDono(eroe, b)}
  <div class="box pergamena">${S.falo.map(riga).join('') || '<p class="muted">Nessuno ha ancora parlato. Rompi il ghiaccio!</p>'}</div>`;
  if (S.falo[0]) localStorage.setItem('falo-visto-' + S.c.id, S.falo[0].created_at);
  return html;
}

function boxDono(eroe, b) {
  const altri = S.eroi.filter((h) => h.id !== eroe.id);
  if (!altri.length) return '<div class="box pergamena small">Quando arriverà un altro eroe potrai fargli un dono.</div>';
  const cose = [...Object.keys(CONTATI_FALO).filter((k) => eroe[CONTATI_FALO[k][0]] > 0).map((k) => [k, `${CONTATI_FALO[k][2][0].toUpperCase()}${CONTATI_FALO[k][2].slice(1)} (ne hai ${eroe[CONTATI_FALO[k][0]]})`]),
    ...[...new Set(eroe.oggetti)].map((o) => [o, o])];
  if (!altri.some((h) => h.id === b.a)) b.a = altri[0].id;
  if (!cose.some(([k]) => k === b.cosa)) b.cosa = cose[0]?.[0] || 'gemme';
  const opzioni = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
  return `<div class="box pergamena"><h2 style="margin-top:0">${ic('scrigno')} Fai un dono</h2>
    ${cose.length ? `<label for="dono-a">A chi</label><select id="dono-a" data-bind="falo.a">${opzioni(altri.map((h) => [h.id, h.name]), b.a)}</select>
    <label for="dono-cosa">Che cosa</label><div class="row"><select id="dono-cosa" class="grow" data-bind="falo.cosa" data-rerender="1">${opzioni(cose, b.cosa)}</select>
    ${b.cosa in CONTATI_FALO ? `<input data-bind="falo.quanti" type="number" inputmode="numeric" min="1" max="${eroe[CONTATI_FALO[b.cosa][0]]}" value="${esc(b.quanti)}" aria-label="Quanti" style="width:5em">` : ''}</div>
    <label for="dono-nota">Due parole (facoltative)</label><input id="dono-nota" data-bind="falo.nota" maxlength="300" value="${esc(b.nota)}" placeholder="Ti servirà più che a me">
    <button class="full oro" style="margin-top:10px" data-act="falo-dona">Regala</button>` : '<p class="small muted">Non hai niente da regalare, per ora.</p>'}</div>`;
}

// ---- Minigioco del giorno: il terreno della casella del gruppo decide il gioco (data.js TERRENI) ----
const giornoRoma = (giorniFa = 0) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(Date.now() - giorniFa * 864e5);
// tempo che manca alla mezzanotte di Roma, quando si riapre il minigioco
const traQuanto = () => {
  const [h, m] = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).format(new Date()).split(':').map(Number);
  const min = 24 * 60 - (h * 60 + m);
  return min >= 60 ? `${Math.floor(min / 60)} ${min < 120 ? 'ora' : 'ore'}` : `${min} minuti`;
};
// serie ancora viva: ieri giocato, oppure altroieri con il riposo settimanale non ancora usato (come gioca_minigioco)
const serieViva = (miei) => {
  const g = (n) => miei.find((m) => m.giorno === giornoRoma(n));
  if (g(1)) return g(1).serie;
  const riposoUsato = miei.some((m) => m.riposo && m.giorno > giornoRoma(7));
  return g(2) && !riposoUsato ? g(2).serie : 0;
};
// lunedì della settimana corrente (ora di Roma), per l'obiettivo di gruppo
const lunediRoma = () => { const d = new Date(giornoRoma() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const RISCHIO = [20, 35, 45, 55, 65]; // % di perdere tutto a ogni colpo: uguale a esito_minigioco sul server
// sfondo delle scene: terreno, ora (vuota = adesso) e riga dell'orizzonte
const SFONDI = { cespugli: ['G', undefined, 30], rocce: ['R', undefined, 24], luci: ['P', 'notte', 34], scava: ['D', undefined, 34], ghiaccio: ['N', undefined, 32], bivacco: ['F', 'notte', 46] };
const scena = (g) => `scena scena-${g} ${SFONDI[g] ? paesaggio(SFONDI[g][0], SFONDI[g][1], g === 'bivacco' ? 80 : 100, SFONDI[g][2]) : ''}`;
const MINIGIOCHI = {
  cespugli: { nome: 'Cespugli', tipo: 'scegli', n: 6, disegno: cespuglio, invito: 'Scuoti un cespuglio: chissà cosa ci trovi.' },
  rocce: { nome: 'Rocce', tipo: 'scegli', n: 6, disegno: roccia, invito: 'Spacca una roccia: a volte dentro c\'è qualcosa che luccica.' },
  luci: { nome: 'Luci fatue', tipo: 'scegli', n: 3, disegno: luce, invito: 'Tre luci danzano nella nebbia della palude. Seguine una…' },
  pesca: { nome: 'Pesca', tipo: 'pesca', invito: 'Lancia la lenza e tira appena il galleggiante va sotto. Né prima, né dopo!' },
  scava: { nome: 'Sabbie', tipo: 'rischio', verbo: 'Scava', perdita: 'Uno scorpione! Scappi a mani vuote.', invito: 'Ogni buca può nascondere una gemma… o uno scorpione. Fermati quando vuoi.' },
  ghiaccio: { nome: 'Lastrone di ghiaccio', tipo: 'rischio', verbo: 'Colpisci', perdita: 'Il ghiaccio cede! Le gemme scivolano nel crepaccio.', invito: 'Ogni colpo stacca una gemma dal ghiaccio, ma il lastrone può cedere. Fermati quando vuoi.' },
  oste: { nome: 'Dadi con l\'oste', tipo: 'oste', invito: 'L\'oste ti sfida: due dadi a testa, vince chi fa di più. Vittoria 2 gemme, pareggio 1.' },
  bivacco: { nome: 'Bivacco', tipo: 'bivacco', invito: 'Siete in viaggio e vi accampate per la notte. Cosa fai prima di dormire?' },
};
const BIVACCO = [`${ic('legna')} Cerco legna da vendere`, `${ic('freccia')} Vado a caccia`, `${ic('luna')} Riposo`];
// prova: nome del gioco in modalità debug (S.prove), altrimenti la partita vera di oggi
function boxMinigioco(eroe, prova = null) {
  const t = prova ? null : D.TERRENI[D.terrenoDi(S.c.posizione)];
  const miei = prova ? [] : S.minigiochi.filter((m) => m.hero_id === eroe.id);
  const p = prova ? S.prove[prova] : miei.find((m) => m.giorno === giornoRoma());
  const gioco = prova || p?.gioco || t?.gioco || 'bivacco', g = MINIGIOCHI[gioco];
  const finita = p?.stato === 'fine';
  const serie = p ? p.serie : serieViva(miei);
  // obiettivo di gruppo: ogni eroe della campagna con 5 partite finite da lunedì
  const lun = lunediRoma(), pronti = prova ? 0 : inGioco().filter((x) => S.minigiochi.filter((m) => m.hero_id === x.id && m.stato === 'fine' && m.giorno >= lun).length >= 5).length;
  // aiuti comprati dal mercante ambulante (segni): si consumano da soli sul server
  const aiuto = (nome) => !prova && eroe.segni.includes(nome);
  const tasto = (mossa, testo, cls = '') => `<button class="${cls}" data-act="minigioco" data-gioco="${gioco}" data-mossa="${mossa}" ${prova ? 'data-prova="1"' : ''}>${testo}</button>`;
  // appena rivelato: le icone del premio schizzano fuori (oro per chiave e spuntino), il "niente" fa spallucce
  const premio = () => {
    const festa = S.rivela === p.id, pr = p.premio;
    const raro_ = (pr.tesoro ? `<span class="chip curiosita">${ic('chiave')} Tesoro trovato: ${esc(pr.tesoro)}${pr.tesoro_gemme ? ` (+${pr.tesoro_gemme} gemme)` : ''}!</span>` : '')
      + (pr.curiosita ? `<span class="chip curiosita">${ic('scintilla')} Curiosità: ${esc(pr.curiosita)}!</span>` : '');
    if (raro_) return chipsEffetti(pr) + raro_ + (festa ? `<span class="scoppio raro" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}">${ic('scintilla')}</i>`).join('')}</span>` : '');
    if (!Object.values(pr).some((v) => v > 0)) return Object.keys(pr).length ? `<span class="${festa ? 'sbuffo' : ''}">${chipsEffetti(pr)}</span>` : `<span class="small ${festa ? 'sbuffo' : ''}">Niente…</span>`;
    const raro = pr.chiavi || pr.spuntini, icona = pr.chiavi ? 'chiave' : pr.spuntini ? 'mela' : pr.energie ? 'energia' : 'gemma';
    return chipsEffetti(pr) + (festa ? `<span class="scoppio ${raro ? 'raro' : ''}" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}">${ic(icona)}</i>`).join('')}</span>` : '');
  };
  let corpo = '';
  if (g.tipo === 'scegli') {
    // un'unica scena: gli oggetti sono sparsi a mano, quelli più in alto sono più lontani e più piccoli
    const posti = g.n === 3 ? [[22, 48], [52, 30], [80, 56]] : [[16, 42], [48, 34], [82, 44], [28, 76], [62, 72], [86, 82]];
    corpo = `<div class="${scena(gioco)}">${posti.map(([x, y], i) => {
      const dove = `style="--i:${i};--x:${x}%;--y:${y}%;--s:${(0.6 + y / 100 * 0.6).toFixed(2)}"`;
      if (!finita) return tasto(i, g.disegno(), 'mini-casella').replace('<button', `<button ${dove} aria-label="${g.nome} ${i + 1}"`);
      if (i !== p.casella) return `<div class="mini-casella spento" ${dove}>${g.disegno()}</div>`;
      return `<div class="mini-casella scelto ${S.rivela === p.id ? 'rivela' : ''}" ${dove}>${premio()}</div>`;
    }).join('')}</div>`;
  } else if (g.tipo === 'pesca') {
    const { x, y } = LAGO_GALLEGGIANTE;
    corpo = `<div class="lago ${paesaggio('W', undefined, 100, 34)} ${finita ? 'fermo' : ''}" style="--gx:${x / 96 * 100}%;--gy:${y / 56 * 100}%">${lago()}<i class="ombra"></i><i class="cerchio"></i><i class="cerchio due"></i><i class="spruzzo"></i>${galleggiante()}</div>${finita
      ? `<div class="mini-esito ${S.rivela === p.id ? 'rivela' : ''}">${premio()}</div>`
      : `${aiuto('Esca luccicante') || p?.dati?.esca ? `<p class="small">${ic('amo')} Esca luccicante: il galleggiante resta sotto il doppio del tempo.</p>` : ''}<button class="full" data-act="pesca-lancia">${ic('amo')} Lancia la lenza</button>${tasto(0, 'Tira!', 'full pesca-tira').replace('<button', '<button hidden')}`}`;
  } else if (g.tipo === 'rischio') {
    const passi = p?.passi || 0, perso = finita && passi > 0 && !p.premio.gemme;
    corpo = `<div class="${scena(gioco)}"><div class="buche">${Array.from({ length: 5 }, (_, i) => `<div class="buca ${i < passi ? (perso && i === passi - 1 ? 'persa' : 'presa') : ''}">${i < passi ? (perso && i === passi - 1 ? ic('croce') : ic('gemma')) : ''}</div>`).join('')}</div></div>
      ${finita ? `<div class="mini-esito ${S.rivela === p.id ? 'rivela' : ''}">${perso ? `<span class="small">${g.perdita}</span>` : premio()}</div>`
        : `<p class="small">Gemme in mano: <b>${passi}</b></p><div class="row">${tasto(1, !passi && aiuto('Pala robusta') ? `${g.verbo} (${ic('pala')} senza rischio)` : `${g.verbo} (rischio ${RISCHIO[passi]}%)`, 'grow')}${passi ? tasto(0, `Fermati e tieni ${passi}`, 'secondario grow') : ''}</div>`}`;
  } else if (g.tipo === 'oste') {
    const d = p?.dati;
    // un giro = un dado tuo e uno dell'oste; l'ultimo giro atterra dopo il lancio
    const giri = d?.tu ? d.tu.map((v, i) => `<div class="dadi ${S.atterra === p.id && i === d.tu.length - 1 ? 'attesa' : ''}">${dado(v)}${dado(d.oste[i], 'oste')}</div>`).join('') : '';
    corpo = !d?.tu ? `<div class="scena scena-oste"><span class="arredo">${ic('boccale')}${ic('dado')}${ic('boccale')}</span></div>${tasto(0, `${ic('dado')} Accetta la sfida`, 'full')}`
      : !finita ? `<div class="scena scena-oste"><div class="giri">${giri}</div></div>
        <p class="small">Primo giro: tu ${d.tu[0]}, l'oste ${d.oste[0]}. Ora decidi la posta dell'ultimo dado.</p>
        <div class="row">${tasto(0, 'Prudente: vinci o pari 1', 'secondario grow')}${tasto(1, 'Raddoppia: vinci 3, perdi 2', 'grow')}</div>
        ${aiuto('Dado dell\'oste') && !d.ritirato ? tasto(2, `${ic('dado')} Ritira il tuo dado (Dado dell'oste)`, 'full secondario') : d.ritirato ? '<p class="small muted">Hai già ritirato il dado.</p>' : ''}`
      : `<div class="scena scena-oste"><div class="giri">${giri}</div></div>
        <div class="verdetto">Tu ${d.tu[0] + d.tu[1]} · Oste ${d.oste[0] + d.oste[1]}${d.raddoppio ? ' · posta raddoppiata' : ''}</div><div class="mini-esito">${premio()}</div>`;
  } else {
    corpo = `<div class="${scena('bivacco')}"><span class="tenda">${ic('tenda')}</span><span class="falo">${ic('fiamma')}</span></div>` + (finita ? `<p><b>${BIVACCO[p.casella]}</b></p><div class="mini-esito ${S.rivela === p.id ? 'rivela' : ''}">${premio()}</div>`
      : `<div class="bivacco">${BIVACCO.map((b, i) => tasto(i, b, 'opzione')).join('')}</div>`);
  }
  return `<div class="box pergamena minigioco" data-gioco="${gioco}">
    <div class="row spread"><div class="evento-luogo">${g.nome} ${prova ? '· DEBUG' : 'del giorno'}${t ? ` · ${t.nome}` : ''}</div><span class="small">${serie ? `${ic('fiamma')} ${serie} ${serie === 1 ? 'giorno' : 'giorni'}` : `${ic('fiamma')} nuova serie`}</span></div>
    <p class="small">${finita ? (prova ? 'Prova finita: nessun premio reale.' : `Per oggi hai già tentato la sorte. Nuovo tentativo tra ${traQuanto()}.`) : `${prova ? 'Prova, nessun premio reale. ' : ''}${!p && serie ? `<b>Non perdere la serie di ${serie} ${serie === 1 ? 'giorno' : 'giorni'}!</b> ` : ''}${g.invito}`}</p>
    ${corpo}
    ${prova && finita ? `<button class="full secondario" data-act="minigioco-prova-reset" data-gioco="${gioco}">Riprova</button>` : `<p class="small muted">Ogni 7 giorni di fila: +3 gemme bonus${serie % 7 ? ` (ne mancano ${7 - (serie % 7)})` : ''}. Un giorno saltato a settimana non spezza la serie.</p>
    ${inGioco().length > 1 ? `<p class="small">${ic('chiave')} Obiettivo del gruppo: tutti giocano 5 giorni da lunedì, +1 chiave a testa. <b>${pronti}/${inGioco().length}</b> eroi ci sono già.</p>` : ''}`}
  </div>`;
}

function cardEventoGiocatore(e) {
  const scelta = e.scelta != null ? e.opzioni[e.scelta] : null;
  const evid = new URLSearchParams(location.search).get('evento') === e.id;
  if (e.stato === 'in_attesa') {
    return `<div class="box pergamena ${evid ? 'evidenza' : ''}" id="ev-${e.id}">
      <div class="row spread"><div class="evento-luogo">${esc(e.luogo || 'Da qualche parte a Cerulea')}</div><span class="stato in_attesa">NUOVO</span></div>
      <div class="scenario">${esc(e.scenario)}</div>
      ${e.opzioni.map((o, i) => `<button class="opzione" data-act="scegli" data-ev="${e.id}" data-i="${i}">
        <span>▶ ${esc(o.testo)}</span>${o.attributo ? `<span class="tag">${ic('dado')} ${D.ATTRIBUTI[o.attributo].nome}</span>` : ''}</button>`).join('')}
      ${e.risposta_libera ? `<label for="libero-${e.id}">${e.opzioni.length ? 'Oppure scrivi tu cosa fai' : 'Cosa fai?'}</label>
        <textarea id="libero-${e.id}" data-bind="libere.${e.id}" placeholder="Descrivi l'azione del tuo eroe…">${esc(S.libere[e.id])}</textarea>
        <button class="secondario full" style="margin-top:8px" data-act="rispondi-libero" data-ev="${e.id}">Invia al master</button>` : ''}
    </div>`;
  }
  return `<div class="box ${e.stato === 'risposto' ? '' : 'pergamena'}">
    <div class="row spread"><div class="evento-luogo">${esc(e.luogo || 'Cerulea')} · ${quando(e.created_at)}</div>
    <span class="stato ${e.stato}">${e.stato === 'risposto' ? 'AL MASTER' : 'CONCLUSO'}</span></div>
    <div class="scenario small">${esc(e.scenario)}</div>
    <p><b>Hai scelto:</b> ${esc(scelta ? scelta.testo : e.testo_libero)}</p>
    ${scelta && e.testo_libero ? `<p class="small muted">«${esc(e.testo_libero)}»</p>` : ''}
    ${htmlDadi(e.tiro)}${htmlVerdetto(e.tiro)}
    ${e.stato === 'risolto' ? `<p class="scenario">${esc(e.esito)}</p><div>${chipsEffetti(e.effetti)}</div>` : `<p class="muted">Il master deciderà cosa succede…</p>`}
  </div>`;
}

async function scegli(evId, i, testo) {
  // blocca tutta la card: un secondo tocco mentre il server risponde non deve partire
  document.querySelectorAll(`#ev-${evId} button`).forEach((b) => { b.disabled = true; });
  const ev = S.eventi.find((e) => e.id === evId);
  const opt = i != null ? ev.opzioni[i] : null;
  const eroe = mioEroe();
  let strato;
  if (opt?.attributo) {
    const n = Math.max(eroe[opt.attributo], 0);
    dialog(`<h3>${esc(opt.testo)}</h3><div class="verdetto">Tiro di ${D.ATTRIBUTI[opt.attributo].nome}…</div>`);
    strato = await lancio(n, 1100);
  }
  const { data, error } = await sb.rpc('rispondi_evento', { p_event: evId, p_scelta: i, p_testo: testo || null });
  if (error) { strato?.remove(); chiudiDialog(); render(); return errore(error); }
  delete S.libere[evId]; bozza.salva();
  notifica(evId, 'risposta');
  dialog(`
    <h3>${esc(opt ? opt.testo : 'La tua scelta')}</h3>
    ${htmlDadi(data.tiro, !!strato)}${htmlVerdetto(data.tiro)}
    ${data.stato === 'risolto'
      ? `<p class="scenario">${esc(data.esito)}</p><div>${chipsEffetti(data.effetti)}</div>`
      : `<p>Risposta inviata! Il master deciderà cosa succede e riceverai una notifica.</p>`}
    <p></p><button class="full" data-act="chiudi-dialog">Continua</button>`);
  if (strato) atterra(strato, document.getElementById('dialog'));
  await caricaDatiCampagna();
  render();
}

// ---- Scheda eroe (giocatore e master) ----
const ICONE_ATTRIBUTI = { forza: 'pugno', coraggio: 'scudo', intuito: 'occhio' };
function schedaEroe(h, modificabile) {
  const slot = h.borsa_grande ? 8 : 4, usati = slotUsati(h);
  const pips = (n, max, icona) => Array.from({ length: max }, (_, i) => icona(i < n)).join('');
  // piu: il tasto + (false per quello che il giocatore può solo togliere: lo aggiungono il gioco e il master)
  const ctl = (campo, nome, val, edit = modificabile, piu = true) => {
    const aria = esc(nome.replace(/<[^>]+>/g, '').replace(/\(.*\)/, '').trim());
    return `<div class="stat"><span class="nome">${nome}</span>
    ${edit ? `<button class="icona secondario" data-act="mod" data-h="${h.id}" data-campo="${campo}" data-d="-1" aria-label="meno ${aria}">−</button>` : ''}
    <span class="val">${val}</span>
    ${edit && piu ? `<button class="icona secondario" data-act="mod" data-h="${h.id}" data-campo="${campo}" data-d="1" aria-label="più ${aria}">+</button>` : ''}</div>`;
  };
  const st = D.STIRPI[h.stirpe];
  const piuMeno = (campo, meno, piu) => (modificabile ? `<div class="piumeno"><button class="icona secondario" data-act="mod" data-h="${h.id}" data-campo="${campo}" data-d="-1" aria-label="${meno}">−</button><button class="icona secondario" data-act="mod" data-h="${h.id}" data-campo="${campo}" data-d="1" aria-label="${piu}">+</button></div>` : '');
  // la borsa è una griglia di caselle: bombe, oggetti e posti liberi
  const casella = (o, i) => (modificabile ? `<button class="slot" data-act="togli-oggetto" data-h="${h.id}" data-i="${i}" title="Tocca per rimuovere" aria-label="${esc(o)}, tocca per rimuovere">` : '<div class="slot">')
    + `${ic(iconaOggetto(o))}<span>${esc(o)}</span>${modificabile ? '<i aria-hidden="true">✕</i></button>' : '</div>'}`;
  return `<div class="box scheda">
    <div class="ritratto-eroe ${paesaggio(terrenoGruppo(), undefined, 88, 54)}">${SPRITE_EROI ? spriteEroe(h) : ''}
      <div class="nome-eroe"><h2>${esc(h.name)}</h2><span class="small">${esc(h.stirpe)} · ${esc(S.profili[h.player_id] || '')}</span>${h.pausa_dal ? `<span class="stato">IN PAUSA</span>` : ''}</div></div>
    <div class="row spread barra-vita"><div class="risorse">${pips(h.cuori, h.cuori_max, cuore)}</div>${piuMeno('cuori', 'perdi cuore', 'recupera cuore')}</div>
    <div class="row spread barra-vita"><div class="risorse">${pips(h.energie, h.energie_max, energia)}</div>${piuMeno('energie', 'spendi energia', 'recupera energia')}</div>
    <div class="attributi" style="margin:12px 0">${Object.entries(D.ATTRIBUTI).map(([k, a]) => `<div class="attributo">${ic(ICONE_ATTRIBUTI[k])}<div class="n">${h[k]}</div><div class="l">${a.nome}</div></div>`).join('')}</div>
    <p class="small speciale">${ic('scintilla')} <span>${esc(st?.speciale || '')}</span></p>
    ${ctl('gemme', `${ic('gemma')} Gemme`, h.gemme, isMaster())}
    ${ctl('chiavi', `${ic('chiave')} Chiavi`, h.chiavi, isMaster())}
    ${isMaster() || !modificabile ? '' : `<p class="small muted">Gemme, chiavi, cibo, bombe e oggetti li aggiungono solo il gioco e il master. Per fare un dono a un compagno vai al <button class="link" style="padding:0" data-act="vai" data-to="#/c/${S.c.id}/falo">falò</button>.</p>`}
    ${ctl('spuntini', `${ic('mela')} Spuntini <span class="muted small">(+1♥ +1✦)</span>`, h.spuntini, modificabile, isMaster())}
    ${ctl('pasti', `${ic('carne')} Pasti <span class="muted small">(+3♥ +3✦)</span>`, h.pasti, modificabile, isMaster())}
    ${ctl('bombe', `${ic('bomba')} Bombe`, h.bombe ?? 0, modificabile, isMaster())}
    ${ctl('frammenti', `${ic('frammento')} Frammenti della Trinità`, h.frammenti, isMaster())}
    ${isMaster() ? ctl('cuori_max', `${ic('cuore_max')} Cuori massimi`, h.cuori_max) + ctl('energie_max', `${ic('energia_max')} Energie massime`, h.energie_max) : ''}
    <h3 class="titoletto">${ic('borsa')} Borsa ${h.borsa_grande ? 'grande' : 'piccola'} <span class="small muted">${usati}/${slot}</span></h3>
    <div class="borsa">${h.bombe ? `<div class="slot">${ic('bomba')}<span>Bombe (${h.bombe})</span></div>` : ''}${h.oggetti.map(casella).join('')}${'<div class="slot libero"></div>'.repeat(Math.max(0, slot - usati))}</div>
    ${isMaster() ? `<form class="row" data-form="aggiungi-oggetto" data-h="${h.id}" style="margin-top:8px"><input name="o" placeholder="Aggiungi oggetto" class="grow" maxlength="40"><button class="mini" type="submit">+</button></form>` : ''}
    <h3 class="titoletto">${ic('scintilla')} Album delle curiosità <span class="small muted">${(h.curiosita || []).length}/16</span></h3>
    <div>${(h.curiosita || []).map((o, i) => `<span class="chip curiosita ${isMaster() ? 'x' : ''}" ${isMaster() ? `data-act="togli-curiosita" data-h="${h.id}" data-i="${i}"` : ''}>${esc(o)}${isMaster() ? ' ✕' : ''}</span>`).join('') || '<span class="muted small">Ancora vuoto: i minigiochi a volte nascondono qualcosa di raro.</span>'}</div>
    ${boxCollezionista(h, modificabile)}
    <h3 class="titoletto">${ic('pergamena')} Segni e indizi</h3>
    <div>${h.segni.map((o, i) => `<span class="chip segno ${isMaster() ? 'x' : ''}" ${isMaster() ? `data-act="togli-segno" data-h="${h.id}" data-i="${i}"` : ''}>✎ ${esc(o)}${isMaster() ? ' ✕' : ''}</span>`).join('') || '<span class="muted small">nessuno</span>'}</div>
    ${isMaster() ? `<form class="row" data-form="aggiungi-segno" data-h="${h.id}" style="margin-top:8px"><input name="o" placeholder="Nuovo segno (debito, alleato, indizio…)" class="grow" maxlength="80"><button class="mini" type="submit">+</button></form>
      <div class="row" style="margin-top:10px"><label class="row small" style="margin:0"><input type="checkbox" data-act-change="borsa" data-h="${h.id}" ${h.borsa_grande ? 'checked' : ''}> Borsa grande (8 slot)</label></div>` : ''}
    ${modificabile ? `<div class="row" style="margin-top:12px">
      <button class="mini secondario" data-act="usa-cibo" data-h="${h.id}" data-cibo="spuntini" ${h.spuntini ? '' : 'disabled'}>Mangia spuntino</button>
      <button class="mini secondario" data-act="usa-cibo" data-h="${h.id}" data-cibo="pasti" ${h.pasti ? '' : 'disabled'}>Mangia pasto</button>
      ${h.oggetti.map((o, i) => (o.startsWith('Bottiglia: ') ? `<button class="mini secondario" data-act="usa-bottiglia" data-h="${h.id}" data-i="${i}">${o.includes('Vespa') ? 'Libera' : 'Usa'} ${esc(o.slice(11).toLowerCase())}</button>` : '')).join('')}</div>` : ''}
    ${modificabile ? `<h3 class="titoletto">${ic('luna')} Pausa</h3><p class="small muted">${h.pausa_dal ? `In pausa dal ${dataBreve(h.pausa_dal)}. ` : ''}${NOTA_PAUSA}</p>
      <button class="mini secondario" data-act="pausa" data-h="${h.id}">${h.pausa_dal ? 'Torna in gioco' : 'Metti in pausa'}</button>` : ''}
  </div>`;
}

// il collezionista (se il master non l'ha spento): il giocatore sceglie 5 curiosità e un contenitore
function boxCollezionista(h, modificabile) {
  const n = (h.curiosita || []).length;
  if (S.c.collezionista === false) return '<p class="small muted">Con 5 curiosità diverse puoi chiedere al master una ricompensa speciale.</p>';
  if (n < 5 || isMaster() || !modificabile) return `<p class="small muted">Il collezionista dà un contenitore di cuori o di energie per 5 curiosità diverse${n < 5 ? ` (ne mancano ${5 - n})` : ''}.</p>`;
  return `<div class="box collezionista" style="margin-top:8px"><p class="small"><b>Il collezionista</b> ti dà un contenitore di cuori o di energie in cambio di 5 curiosità diverse${n > 5 ? '. Scegli quali consegnare:' : ': le consegni tutte.'}</p>
    ${n > 5 ? `<div class="stack small">${h.curiosita.map((o) => `<label class="row" style="margin:0"><input type="checkbox" data-curiosita value="${esc(o)}"> ${esc(o)}</label>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:6px"><button class="mini grow" data-act="consegna-curiosita" data-premio="cuori">${ic('cuore_max')} Contenitore di cuori</button>
    <button class="mini grow" data-act="consegna-curiosita" data-premio="energie">${ic('energia_max')} Contenitore di energie</button></div></div>`;
}

async function aggiornaEroe(id, patch) {
  const h = eroeDi(id);
  Object.assign(h, patch);
  render();
  const { error } = await sb.from('heroes').update(patch).eq('id', id);
  if (error) { errore(error); await caricaDatiCampagna(); render(); }
}

// ---- Giocatore: dadi ----
// ---- Mappa: griglia A-H × 1-16 sopra l'immagine img/mappa.png (16×8 caselle uguali) ----
function tabMappa() {
  const m = isMaster(), pos = S.c.posizione;
  const colonne = Array.from({ length: 16 }, (_, i) => i + 1);
  const proposte = (S.stradaBozza || S.strada?.opzioni || []).map((o) => o.casella);
  const caselle = [...'ABCDEFGH'].map((r) => colonne.map((c) => {
    const id = r + c, qui = id === pos, dentro = qui ? segnaposto() : '', t = D.terrenoDi(id), np = proposte.indexOf(id) + 1;
    const aria = `Casella ${id}, ${D.TERRENI[t].nome}${qui ? ', il gruppo è qui' : ''}`;
    return m ? `<button class="casella t-${t} ${qui ? 'qui' : ''} ${np ? 'proposta' : ''}" data-act="posizione" data-pos="${id}" aria-label="${aria}" title="${id} · ${D.TERRENI[t].nome}">${dentro}</button>`
      : `<div class="casella t-${t} ${qui ? 'qui' : ''} ${np ? 'proposta' : ''}" role="img" aria-label="${aria}">${dentro}</div>`;
  }).join('')).join('');
  return `<div class="box pergamena">
    <h2 style="margin-top:0">Mappa del mondo di superficie</h2>
    <p>${pos ? `Il gruppo si trova in <b>${pos}</b> · ${D.TERRENI[D.terrenoDi(pos)].nome}.` : 'Il master non ha ancora indicato dove si trova il gruppo.'}</p>
    <div class="mappa"><div></div><div class="mappa-colonne">${colonne.map((c) => `<div class="int">${c}</div>`).join('')}</div>
      <div class="mappa-righe">${[...'ABCDEFGH'].map((r) => `<div class="int">${r}</div>`).join('')}</div><div class="mappa-img">${caselle}</div></div>
    <div class="legenda">${Object.entries(D.TERRENI).map(([k, t]) => `<span><i class="t-${k}"></i>${t.nome}</span>`).join('')}</div>
    ${m && !S.stradaBozza ? `<p class="small muted">Tocca una casella e poi toccala di nuovo per spostare lì il segnaposto del gruppo.</p>
      ${pos ? '<button class="secondario" data-act="posizione" data-pos="">Togli il segnaposto</button>' : ''}` : ''}
  </div>
  ${boxStrada(mioInGioco())}
  ${m ? boxBestia(null) : ''}
  ${m ? boxBottegaMaster() : ''}
  ${m ? boxDungeonMaster() : ''}
  ${boxTesoro(m)}`;
}

// ---- Scelta della strada: il master propone 2-3 caselle, il gruppo vota; quando hanno votato tutti si sposta ----
const nomeCasella = (c) => `<b>${c}</b> · ${D.TERRENI[D.terrenoDi(c)]?.nome || ''}`;
function boxStrada(eroe) {
  const s = S.strada, m = isMaster();
  if (m && S.stradaBozza) {
    const b = S.stradaBozza;
    return `<div class="box pergamena strada"><h2 style="margin-top:0">${ic('mappa')} Proponi la strada</h2>
      <p class="small">Tocca sulla mappa 2 o 3 caselle dove il gruppo potrebbe andare. Tocca di nuovo una casella per toglierla.</p>
      <form data-form="strada" class="stack">${b.map((o, i) => `<label for="ind-${i}">${nomeCasella(o.casella)}</label>
        <input id="ind-${i}" name="ind-${i}" data-casella="${o.casella}" maxlength="80" value="${esc(o.indizio)}" placeholder="Indizio facoltativo (es. si sente odore di fumo)">`).join('') || '<p class="muted small">Nessuna casella scelta.</p>'}
        <div class="row"><button type="submit" class="grow" ${b.length < 2 ? 'disabled' : ''}>Fai votare i giocatori</button><button type="button" class="secondario" data-act="strada-annulla">Annulla</button></div>
      </form></div>`;
  }
  if (!s) return m ? `<div class="box pergamena"><h2 style="margin-top:0">${ic('mappa')} Scelta della strada</h2>
    <p class="small muted">Proponi 2 o 3 caselle: i giocatori votano e, quando hanno votato tutti, il gruppo si sposta sulla più votata (pareggio a sorte).</p>
    <button class="full" data-act="strada-bozza">Proponi una strada</button></div>` : '';
  const mio = eroe && S.voti.find((v) => v.hero_id === eroe.id);
  const chi = (c) => S.voti.filter((v) => v.casella === c).map((v) => esc(eroeDi(v.hero_id)?.name || '?')).join(', ');
  return `<div class="box pergamena strada"><h2 style="margin-top:0">${ic('mappa')} Dove va il gruppo?</h2>
    <div class="stack">${s.opzioni.map((o) => {
      const dentro = `<span>${nomeCasella(o.casella)}</span>${o.indizio ? `<span class="small">«${esc(o.indizio)}»</span>` : ''}<span class="small muted">${chi(o.casella) || 'nessun voto'}</span>`;
      return eroe ? `<button class="opzione vota ${mio?.casella === o.casella ? 'scelta' : ''}" data-act="vota-strada" data-casella="${o.casella}" ${mio?.casella === o.casella ? 'aria-pressed="true"' : ''}>${dentro}</button>`
        : `<div class="opzione">${dentro}</div>`;
    }).join('')}</div>
    <p class="small">Hanno votato <b>${inGioco().filter((h) => S.voti.some((v) => v.hero_id === h.id)).length}/${inGioco().length}</b>. ${eroe ? (mio ? 'Puoi cambiare voto finché non votano tutti.' : 'Tocca la strada che preferisci.') : 'Quando votano tutti il gruppo si sposta da solo.'}</p>
    ${m ? '<button class="secondario full" data-act="chiudi-strada">Chiudi il voto ora</button>' : ''}</div>`;
}

// ---- Bestia della settimana: ogni eroe la attacca una volta al giorno; se qualcuno salta un giorno contrattacca tutti ----
const fineBestia = (b) => new Date(Date.parse(b.inizio) + 6 * 864e5).toISOString().slice(0, 10);
const bestiaViva = () => S.bestia?.stato === 'viva' && giornoRoma() <= fineBestia(S.bestia);
const ATTACCHI = {
  forza: 'somma di tutti i dadi',
  coraggio: 'metà danni, +1 scudo al gruppo contro il contrattacco',
  intuito: 'il dado più alto, e il prossimo compagno colpisce doppio',
};
function boxBestia(eroe) {
  const b = S.bestia, m = isMaster(), oggi = giornoRoma();
  const evoca = m ? `<form data-form="bestia" class="stack" style="margin-top:10px">
      <div class="row"><input name="nome" placeholder="Nome (es. Lupo grigio)" maxlength="40" required class="grow" aria-label="Nome della bestia" list="nomi-bestia">
      <datalist id="nomi-bestia"><option value="Lupo grigio"><option value="Cinghiale"><option value="Vedova Nera"><option value="Drago"><option value="Golem"></datalist>
      <input name="pv" type="number" min="5" max="500" value="${10 * Math.max(1, inGioco().length)}" aria-label="Punti vita" style="width:5em"> <span class="small">PV</span></div>
      <button type="submit">${b && bestiaViva() ? 'Sostituisci con una nuova bestia' : 'Fai comparire la bestia'}</button>
    </form>` : '';
  if (!b || (!bestiaViva() && b.inizio < giornoRoma(7))) return m ? `<div class="box pergamena"><h2 style="margin-top:0">${ic('fiamma')} Bestia della settimana</h2>
    <p class="small muted">Per 7 giorni ogni eroe la attacca una volta al giorno con Forza, Coraggio o Intuito. Se la abbattono: +5 gemme e +1 chiave a tutti, +5 gemme a chi dà il colpo finale. Ogni giorno in cui qualcuno non attacca, la bestia toglie 1 cuore a tutti (uno scudo la ferma).</p>${evoca}</div>` : '';
  const viva = bestiaViva(), colpiOggi = S.colpi.filter((c) => c.giorno === oggi);
  const mio = eroe && colpiOggi.find((c) => c.hero_id === eroe.id);
  const nome = (id) => esc(eroeDi(id)?.name || 'un eroe');
  const stato = b.stato === 'sconfitta' ? `<div class="verdetto successo">Abbattuta! Colpo finale di ${nome(b.finale)}.</div><p class="small">Bottino: +5 gemme e +1 chiave a tutti, +5 gemme in più a ${nome(b.finale)}.</p>`
    : !viva ? `<div class="verdetto fallimento">${esc(b.nome)} è fuggita.</div>` : '';
  const attacca = viva && eroe && !mio ? `<div class="stack">${Object.entries(ATTACCHI).map(([k, d]) => `<button class="opzione" data-act="attacca" data-attr="${k}">
      <span>${ic(ICONE_ATTRIBUTI[k])} <b>${D.ATTRIBUTI[k].nome}</b> · ${Math.max(1, eroe[k])} ${ic('dado')}</span><span class="small">${d}</span></button>`).join('')}</div>` : '';
  const fatto = mio ? `<div class="dadi ${S.atterra === 'bestia' ? 'attesa' : ''}">${mio.dadi.map((v) => dado(v)).join('')}</div>
    <div class="verdetto">${mio.danno} ${mio.danno === 1 ? 'danno' : 'danni'} con ${D.ATTRIBUTI[mio.attributo].nome}</div><p class="small muted">Torna domani per il prossimo attacco.</p>` : '';
  return `<div class="box pergamena bestia"><h2 style="margin-top:0">${ic('fiamma')} ${esc(b.nome)}</h2>
    <div class="ritratto-box arena ${paesaggio(terrenoGruppo(), undefined, 116, 78)} ${b.stato === 'sconfitta' ? 'abbattuta' : !viva ? 'fuggita' : ''}" role="img" aria-label="${esc(b.nome)}">${ritrattoBestia(b.nome, b.id)}</div>
    <div class="vita" role="meter" aria-label="Punti vita" aria-valuemin="0" aria-valuemax="${b.pv_max}" aria-valuenow="${b.pv}"><i style="width:${Math.round(100 * b.pv / b.pv_max)}%"></i></div>
    <p class="small">${b.pv}/${b.pv_max} punti vita${viva ? ` · fugge dopo il ${fineBestia(b).split('-').reverse().slice(0, 2).join('/')}` : ''}</p>
    ${stato}
    ${viva ? `<p class="small">Oggi hanno attaccato <b>${inGioco().filter((h) => colpiOggi.some((c) => c.hero_id === h.id)).length}/${inGioco().length}</b>${colpiOggi.length ? `: ${colpiOggi.map((c) => nome(c.hero_id)).join(', ')}` : ''}.
      ${b.scudi ? `Il gruppo ha ${b.scudi} ${b.scudi === 1 ? 'scudo' : 'scudi'}.` : ''}
      ${b.debole ? `${nome(b.debole)} ha trovato il punto debole: il prossimo compagno colpisce doppio.` : ''}</p>
      <p class="small muted">Se a fine giornata qualcuno non ha attaccato, la bestia toglie 1 cuore a tutti (uno scudo la ferma).</p>` : ''}
    ${fatto}${attacca}
    ${S.colpi.length ? `<details><summary class="small">Diario della battaglia</summary>${S.colpi.slice().sort((a, c) => (a.giorno < c.giorno ? 1 : -1)).map((c) => `<p class="small">${c.giorno.slice(8)}/${c.giorno.slice(5, 7)} · ${nome(c.hero_id)} · ${D.ATTRIBUTI[c.attributo].nome} [${c.dadi.join(' ')}] → ${c.danno}</p>`).join('')}</details>` : ''}
    ${evoca}</div>`;
}

// Tesoro della settimana: il master lo nasconde in una casella, lo trova chi finisce il minigioco mentre il gruppo è lì
function boxTesoro(m) {
  const t = S.tesoro, chi = t?.trovato_da && S.eroi.find((h) => h.id === t.trovato_da)?.name;
  if (!m) return t?.trovato_da ? `<div class="box pergamena small">${ic('chiave')} Il tesoro <b>${esc(t.descrizione)}</b> è stato trovato da <b>${esc(chi || 'un eroe')}</b>.</div>` : '';
  return `<div class="box pergamena">
    <h2 style="margin-top:0">${ic('chiave')} Tesoro della settimana</h2>
    ${t ? `<p>${t.trovato_da ? `Trovato da <b>${esc(chi || 'un eroe')}</b>: ` : `Nascosto in <b>${t.casella}</b>: `}${esc(t.descrizione)}${t.gemme ? ` (+${t.gemme} gemme)` : ''}.</p>` : ''}
    <p class="small muted">Lo trova il primo eroe che finisce il minigioco del giorno mentre il gruppo è su quella casella. Va nei suoi oggetti: poi tocca a te raccontare cosa sblocca.</p>
    <form data-form="tesoro" class="stack">
      <div class="row"><input name="casella" placeholder="Casella (es. B7)" maxlength="3" required pattern="[A-Ha-h]([1-9]|1[0-6])" style="width:8em;text-transform:uppercase">
      <input name="gemme" type="number" min="0" max="50" value="0" aria-label="Gemme in più" style="width:4.3em"> <span class="small">gemme</span></div>
      <input name="descrizione" placeholder="Cosa trova (es. Mappa del faro)" maxlength="80" required aria-label="Cosa trova">
      <button type="submit">${t ? 'Nascondi un nuovo tesoro' : 'Nascondi il tesoro'}</button>
    </form>
    ${t && !t.trovato_da ? '<button class="secondario full" data-act="togli-tesoro" style="margin-top:8px">Togli il tesoro</button>' : ''}
  </div>`;
}

// ---- Dungeon della settimana: il master lo apre, ogni eroe lo esplora per conto suo con 3 mosse al giorno ----
// Le regole stanno sul server (mossa_dungeon); qui si disegna la vista che il server prepara (dungeoni.vista).
const dungeonAperto = () => S.dungeon?.stato === 'aperto' && giornoRoma() >= S.dungeon.apre && giornoRoma() <= S.dungeon.chiude;
// la scheda resta anche qualche giorno dopo la fine, per vedere com'è andata
const dungeonVisibile = () => !!S.dungeon && (dungeonAperto() || (S.dungeon.stato === 'completato' && giornoRoma() <= S.dungeon.chiude));
const ATTR_DUNGEON = { forza: 'Forza', coraggio: 'Coraggio', intuito: 'Intuito' };
// posizione e mosse dell'eroe (prima di entrare è all'ingresso con tutte le mosse)
function inDungeon(eroe) {
  const e = S.eroiDungeon.find((x) => x.hero_id === eroe.id);
  const oggi = giornoRoma();
  return { stanza: e?.stanza || S.dungeon.vista.ingresso, prima: e?.prima || null, mosse: e && e.giorno === oggi ? e.mosse : 0,
    svenuto: e?.svenuto === oggi, malus: e?.malus || 0, chiave_boss: !!e?.chiave_boss };
}
const mosseRimaste = (eroe) => (dungeonAperto() && eroe ? Math.max(0, G.MOSSE_AL_GIORNO - inDungeon(eroe).mosse) : 0);

// la vista completa per il master: tutte le stanze, anche quelle nascoste
const vistaMaster = () => (S.segretiDungeon?.def ? { ...I.vistaDaDef(S.segretiDungeon.def, S.segretiDungeon.stato), nome: S.dungeon.nome } : null);
// stanze.js disegna le stanze dal loro testo; qui si aggiunge chi c'è dentro
const opzioniMappa = (qui) => ({ qui, eroi: (k) => S.eroi.filter((x) => inDungeon(x).stanza === k), mioId: S.user?.id });
const mappaDungeon = (v, qui) => I.mappaIllustrata({ nome: S.dungeon.nome, ...v }, opzioniMappa(qui));

const cuoricini = (n, max) => Array.from({ length: max }, (_, i) => `<span class="${i < n ? '' : 'vuoto'}">${ic('cuore')}</span>`).join('');
function boxSfida(s, v) {
  const f = s.sfida;
  if (!f) return '';
  if (f.tipo === 'mostri') {
    return `<div class="dsfida"><p><b>${esc(f.testo)}</b></p>${f.mostri.map((m) => `<div class="stat ${m.cuori ? '' : 'sconfitto'}"><span class="nome">${spriteMostro(m.nome, 40)} ${esc(m.nome)}</span><span class="cuoricini">${m.cuori ? cuoricini(m.cuori, m.max) : 'sconfitto'}</span></div>`).join('')}
      ${s.libera ? '<p class="small">La stanza è libera.</p>' : '<p class="small muted">Ogni attacco: 1–2 perdi 1 cuore; 3 colpisci ma perdi 1 cuore; 4 colpisci. Con i mostri vivi puoi solo tornare da dove sei venuto.</p>'}</div>`;
  }
  if (f.tipo === 'enigma') {
    return `<div class="dsfida"><p><b>${esc(f.testo)}</b></p>
      ${f.risolta ? '<p class="small">Risolto!</p>' : `<div class="vita progresso" role="meter" aria-label="Avanzamento" aria-valuemin="0" aria-valuemax="${f.serve}" aria-valuenow="${f.progresso}"><i style="width:${Math.round(100 * f.progresso / f.serve)}%"></i></div>
      <p class="small">${f.progresso}/${f.serve} riuscite · serve ${f.attributi.map((a) => ATTR_DUNGEON[a]).join(' o ')}. I tiri di tutti gli eroi si sommano.
      ${f.pericolosa ? ' È pericoloso: con 1–3 perdi 1 cuore.' : ''}${f.azzera ? ' Un fallimento riporta il conto a zero.' : ''}${f.bomba ? ' Una bomba lo risolve subito.' : ''}</p>`}</div>`;
  }
  const b = v.boss;
  if (!b) return '';
  return `<div class="dsfida boss"><h3 style="margin:0">${esc(b.nome)}</h3>
    ${spriteMostro(b.nome) ? `<div class="ritratto-box pixel ${b.cuori <= 0 ? 'abbattuta' : ''}" role="img" aria-label="${esc(b.nome)}">${spriteMostro(b.nome, 144)}</div>`
      : haRitratto(b.nome) ? `<div class="ritratto-box ${b.cuori <= 0 ? 'abbattuta' : ''}" role="img" aria-label="${esc(b.nome)}">${ritrattoBestia(b.nome)}</div>` : ''}
    <p class="small">${esc(b.testo || '')}</p>
    <div class="vita" role="meter" aria-label="Cuori del boss" aria-valuemin="0" aria-valuemax="${b.max}" aria-valuenow="${b.cuori}"><i style="width:${Math.round(100 * b.cuori / b.max)}%"></i></div>
    <p class="small">${b.cuori}/${b.max} cuori${b.stordito ? ' · stordito: il prossimo colpo vale doppio' : ''}${b.in_alto ? ' · è in alto: solo Intuito lo raggiunge' : ''}</p>
    ${b.cuori > 0 ? `<p class="small muted">Dopo ogni tuo attacco il boss risponde. Si dice che ${esc(b.debolezza)} lo possa stordire.</p>` : ''}</div>`;
}

function azioniDungeon(eroe, v, io) {
  const k = io.stanza, s = v.stanze[k], f = s.sfida, rimaste = mosseRimaste(eroe);
  const bottone = (az, arg, testo, sotto = '', off = false) => `<button class="opzione" data-act="dmossa" data-az="${az}" ${arg != null ? `data-arg="${esc(arg)}"` : ''} ${off ? 'disabled' : ''}><span>${testo}</span>${sotto ? `<span class="small">${sotto}</span>` : ''}</button>`;
  const gratis = [];
  if (s.forziere === 'chiuso') gratis.push(bottone('forziere', null, `${ic('scrigno')} Apri il forziere`, 'non costa mosse'));
  if (s.vasi > 0 && s.libera) gratis.push(bottone('vaso', null, `${ic('gemma')} Rompi un vaso (${s.vasi})`, 'non costa mosse'));
  if (io.svenuto) return `<div class="verdetto fallimento">Sei svenuto.</div><p class="small">Domani ti risvegli all'ingresso con 1 cuore. Il dungeon resta com'è per gli altri.</p>`;
  if (!rimaste) return `${gratis.length ? `<div class="stack">${gratis.join('')}</div>` : ''}<p class="small muted">Hai usato le ${G.MOSSE_AL_GIORNO} mosse di oggi: torna domani!</p>`;
  const attiva = f && !s.libera;
  const dadi = (a) => Math.max(0, eroe[a] - io.malus - (s.buio ? 1 : 0));
  const lista = [];
  if (attiva) {
    const attr = f.tipo === 'enigma' ? f.attributi : f.tipo === 'boss' && v.boss?.in_alto ? ['intuito'] : Object.keys(ATTR_DUNGEON);
    const verbo = f.tipo === 'enigma' ? 'Prova con' : 'Attacca con';
    lista.push(...attr.map((a) => bottone('agisci', a, `${verbo} <b>${ATTR_DUNGEON[a]}</b> · ${dadi(a)} ${ic('dado')}`, dadi(a) < 1 ? 'con 0 dadi ne tiri 2 e tieni il più basso' : '')));
    if (eroe.bombe > 0 && (f.tipo !== 'enigma' || f.bomba)) lista.push(bottone('bomba', 'sfida', `${ic('bomba')} Usa una bomba`, `ne hai ${eroe.bombe}`));
    if (f.tipo === 'boss' && v.boss && eroe.oggetti.includes(v.boss.debolezza) && !v.boss.stordito) lista.push(bottone('oggetto', null, `Usa ${esc(v.boss.debolezza)}`, '1 energia: stordisce il boss', eroe.energie < 1));
  }
  if (s.buio && eroe.oggetti.includes('Lanterna')) lista.push(bottone('oggetto', null, 'Accendi la Lanterna', '1 energia: illumina la stanza', eroe.energie < 1));
  lista.push(bottone('ispeziona', null, `Ispeziona la stanza · ${dadi('intuito')} ${ic('dado')}`, s.buio ? 'Intuito: passaggi nascosti, e forse una torcia' : 'Intuito: cerca passaggi nascosti'));
  if (eroe.cuori < eroe.cuori_max && eroe.spuntini > 0) lista.push(bottone('mangia', 'spuntino', `${ic('mela')} Mangia uno spuntino`, `+1 cuore e +1 energia · ne hai ${eroe.spuntini}`));
  if (eroe.cuori < eroe.cuori_max && eroe.pasti > 0) lista.push(bottone('mangia', 'pasto', `${ic('carne')} Mangia un pasto`, `+3 cuori e +3 energie · ne hai ${eroe.pasti}`));
  // uscite
  const uscite = v.porte.filter((p) => p.a === k || p.b === k).map((p) => {
    const altra = p.a === k ? p.b : p.a, dest = v.stanze[altra] || v.ombre[altra];
    const dove = `${G.direzione(s, dest)}: ${v.stanze[altra] ? esc(v.stanze[altra].nome) : 'stanza da scoprire'}`;
    if (p.aperta) {
      const bloccata = attiva && f.tipo !== 'enigma' && altra !== io.prima;
      return bottone('vai', altra, `Vai a ${dove}`, bloccata ? 'i mostri ti sbarrano la strada' : '', bloccata);
    }
    if (p.tipo === 'chiave') return bottone('chiave', p.i, `${ic('chiave')} Porta chiusa a ${dove}`, `usa una chiave · ne hai ${eroe.chiavi}`, eroe.chiavi < 1);
    if (p.tipo === 'boss') return bottone('chiave', p.i, `${ic('chiave')} Grande porta a ${dove}`, io.chiave_boss ? 'usa la chiave del boss' : 'serve la chiave del boss', !io.chiave_boss);
    if (p.tipo === 'crepata') return bottone('bomba', p.i, `${ic('bomba')} Muro crepato a ${dove}`, `fallo saltare con una bomba · ne hai ${eroe.bombe}`, eroe.bombe < 1);
    return `<div class="opzione"><span>Porta sbarrata a ${dove}</span><span class="small">si apre risolvendo la sfida di una stanza</span></div>`;
  });
  return `<div class="stack">${gratis.join('')}${lista.join('')}</div><h3>Uscite</h3><div class="stack">${uscite.join('') || '<p class="small muted">Nessuna uscita visibile.</p>'}</div>`;
}

function diarioDungeon() {
  const m = S.mosseDungeon.filter((x) => x.dungeon_id === S.dungeon.id);
  if (!m.length) return '';
  return `<details class="box pergamena"><summary class="small">Diario del dungeon (${m.length})</summary>
    ${m.map((x) => `<p class="small">${x.giorno.slice(8)}/${x.giorno.slice(5, 7)}${x.dadi?.length ? ` [${x.dadi.join(' ')}]` : ''} · ${esc(x.testo)}</p>`).join('')}</details>`;
}

function tabDungeon(eroe) {
  const dg = S.dungeon;
  if (!dg) return `<div class="box vuoto-stato">${ic('fiamma')}Nessun dungeon aperto.</div>`;
  const m = isMaster(), aperto = dungeonAperto(), v = dg.vista;
  const testa = `<div class="box pergamena"><h2 style="margin-top:0">${ic('fiamma')} ${esc(dg.nome)}</h2>
    ${dg.intro ? `<p class="small">${esc(dg.intro)}</p>` : ''}
    ${dg.stato === 'completato' ? `<div class="verdetto successo">Completato! Colpo finale di ${esc(eroeDi(dg.finale)?.name || 'un eroe')}.</div><p class="small">Chi ha colpito il boss ha ricevuto +10 gemme e un contenitore di cuori.</p>`
      : aperto ? `<p class="small">Aperto fino al ${dataBreve(dg.chiude)} · stanze scoperte ${Object.keys(v.stanze).length}/${v.totale}.</p>` : '<p class="small">Il dungeon è chiuso.</p>'}</div>`;
  if (m) {
    const vm = vistaMaster();
    return `${testa}<div class="box pergamena"><h3 style="margin-top:0">Mappa completa</h3>
      ${vm ? mappaDungeon(vm, null) : ''}
      <p class="small muted">Vedi tutte le stanze: quelle velate gli eroi non le hanno ancora scoperte, le porte sbiadite sono nascoste.</p>
      ${S.eroi.map((x) => { const io = inDungeon(x); return `<p class="small"><b>${esc(x.name)}</b> · ${esc(S.segretiDungeon?.def.stanze[io.stanza]?.nome || io.stanza)} · ${io.mosse}/${G.MOSSE_AL_GIORNO} mosse oggi${io.svenuto ? ' · svenuto' : ''}</p>`; }).join('')}
      ${aperto ? '<button class="secondario full" data-act="chiudi-dungeon">Chiudi il dungeon ora</button>' : ''}</div>${diarioDungeon()}`;
  }
  const io = inDungeon(eroe), s = v.stanze[io.stanza], u = S.ultimaMossa;
  return `${testa}
  <div class="box pergamena"><div class="row spread"><h3 style="margin:0">Mappa</h3>${aperto ? `<span class="chip">mosse rimaste oggi: ${mosseRimaste(eroe)}/${G.MOSSE_AL_GIORNO}</span>` : ''}</div>
    ${mappaDungeon(v, io.stanza)}</div>
  ${u ? `<div class="box pergamena dungeon-esito">${u.dadi?.length ? `<div class="dadi ${S.atterra === 'dungeon' ? 'attesa' : ''}">${u.dadi.map((x, i) => dado(x, i === u.dadi.indexOf(u.risultato) || (x === 4 && u.risultato === 4) ? 'top' : 'scarto')).join('')}</div>` : ''}<p>${esc(u.testo)}</p></div>` : ''}
  <div class="box pergamena dstanza-box"><h2 style="margin-top:0">${esc(s.nome)}</h2>
    ${I.stanzaIllustrata({ nome: dg.nome, ...v }, io.stanza, opzioniMappa(io.stanza))}
    ${s.buio ? '<p class="small"><b>È buio:</b> −1 dado a ogni tiro finché qualcuno non fa luce.</p>' : ''}
    <ul class="small punti">${s.punti.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    ${boxSfida(s, v)}
    ${aperto ? azioniDungeon(eroe, v, io) : ''}
  </div>
  ${diarioDungeon()}`;
}

// il master apre un dungeon dalla scheda Mappa
function boxDungeonMaster() {
  const dg = S.dungeon, aperto = dungeonAperto(), b = S.dungeonBozza;
  return `<div class="box pergamena"><h2 style="margin-top:0">${ic('fiamma')} Dungeon</h2>
    ${aperto ? `<p><b>${esc(dg.nome)}</b> è aperto fino al ${dataBreve(dg.chiude)}. <button class="mini" data-act="vai" data-to="#/c/${S.c.id}/dungeon">Guarda</button></p>` : ''}
    <p class="small muted">Ogni eroe lo esplora per conto suo con ${G.MOSSE_AL_GIORNO} mosse al giorno; porte aperte, mostri sconfitti e forzieri presi valgono per tutti. Chi colpisce il boss riceve +10 gemme e un contenitore di cuori.${aperto ? ' Aprirne uno nuovo chiude quello di adesso.' : ''}</p>
    <form data-form="dungeon" class="stack">
      ${G.PRONTI.map((p, i) => `<label class="opzione"><span><input type="radio" name="cod" value="${p.cod}" ${!b && i === 0 ? 'checked' : ''}> <b>${esc(p.nome)}</b> · ${p.stanze} stanze · boss ${esc(p.boss)}</span><span class="small">${esc(p.intro)}</span></label>`).join('')}
      <label class="opzione"><span><input type="radio" name="cod" value="casuale" ${b ? 'checked' : ''}> <b>${b ? esc(b.nome) : 'Generato a caso'}</b>${b ? ` · ${Object.keys(b.stanze).length} stanze · boss ${esc(b.boss.nome)}` : ''}</span>
        <span class="small">${b ? esc(b.intro) : 'Nome, stanze e sfide tirati con le tabelle del manuale (pag. 19–20).'}</span></label>
      <div class="row"><button type="button" class="secondario" data-act="genera-dungeon">${b ? 'Rigenera' : 'Genera un dungeon a caso'}</button>
        ${b ? '<button type="button" class="secondario" data-act="ed-da-bozza">Modificalo</button>' : ''}</div>
      <div class="row"><label for="dg-giorni" class="small">Aperto per</label><select id="dg-giorni" name="giorni"><option value="7">7 giorni</option><option value="14">14 giorni</option></select></div>
      <button type="submit">Apri il dungeon</button>
    </form>
    <h3>I tuoi dungeon</h3>
    <p class="small muted">Scrivili con l'editor: stanze, porte, mostri, enigmi, forzieri e boss. Restano nella tua libreria e li puoi aprire in qualsiasi campagna.</p>
    <div class="stack">
      ${S.libreriaDungeon.map((x) => `<div class="opzione"><span><b>${esc(x.nome)}</b> · ${Object.keys(x.def.stanze).length} stanze${x.def.boss ? ` · boss ${esc(x.def.boss.nome)}` : ''}</span>
        <button class="mini" data-act="ed-modifica" data-id="${x.id}">Modifica o apri</button></div>`).join('')}
      <button class="secondario" data-act="ed-nuovo">${ic('pergamena')} Nuovo dungeon da zero</button>
      <div class="row">${G.PRONTI.map((p) => `<button class="mini secondario" data-act="ed-copia" data-cod="${p.cod}">Copia ${esc(p.nome)}</button>`).join('')}</div>
    </div></div>`;
}

// ---- Editor dei dungeon (editor.js): la bozza resta nel telefono finché non la salvi nella libreria ----
const chiaveEditor = () => 'editor-dungeon-' + S.user.id;
function editorDungeon() {
  if (!S.ded) {
    try { S.ded = JSON.parse(localStorage.getItem(chiaveEditor()) || 'null'); } catch { S.ded = null; }
    S.ded ||= { id: null, def: G.nuovoDungeon(), sel: null, modificato: false };
  }
  return S.ded;
}
const salvaEditorLocale = () => S.ded && localStorage.setItem(chiaveEditor(), JSON.stringify(S.ded));
function apriEditor(def, id = null) {
  S.ded = { id, def: structuredClone(def), sel: null, modificato: false };
  salvaEditorLocale();
  vai(`#/c/${S.c.id}/editor`);
}
function esciEditor(dove = 'mappa') {
  S.ded = null; localStorage.removeItem(chiaveEditor());
  vai(`#/c/${S.c.id}/${dove}`);
}

// ---- Bottega: la apre il master (mercante ambulante in viaggio, bottega di città); listino in data.js LISTINO ----
const dataBreve = (iso) => iso.split('-').reverse().slice(0, 2).join('/');
const bottegaAperta = () => !!S.bottega && giornoRoma() >= S.bottega.apre && giornoRoma() <= S.bottega.chiude;
const saldiOggi = () => bottegaAperta() && S.bottega.saldi === giornoRoma();
// le bombe stanno tutte in una sacca che occupa 1 slot
const slotUsati = (h) => h.oggetti.length + (h.bombe > 0 ? 1 : 0);
const nomeArticolo = (a) => D.LISTINO[a]?.nome || a;
const capienza = (h) => (h.borsa_grande ? 8 : 4);
// un articolo in vendita: dal listino oppure tra quelli del master (codice m_…), con il prezzo di oggi
function voce(a) {
  const x = D.LISTINO[a] || { ...(S.bottega?.personali || []).find((p) => p.cod === a), tipo: 'master', pix: 'scrigno' };
  return x.nome ? { ...x, oggi: D.prezzoDelGiorno(x.prezzo, saldiOggi()) } : null;
}
// perché un articolo non si può comprare ('' = si può) e dove andrà
function statoArticolo(eroe, a) {
  const x = voce(a), pieno = slotUsati(eroe) >= capienza(eroe), bottiglia = eroe.oggetti.includes('Bottiglia vuota');
  if (x.tipo === 'master' && x.pezzi != null && x.pezzi < 1) return { perche: 'Esaurito' };
  if (eroe.gemme < x.oggi) return { perche: `Mancano ${x.oggi - eroe.gemme}` };
  if (x.tipo === 'borsa' && eroe.borsa_grande) return { perche: 'Ce l\'hai già' };
  if ((x.tipo === 'oggetto' || x.tipo === 'bottiglia' || (a === 'bomba' && !eroe.bombe)) && pieno) return { perche: 'Borsa piena' };
  if (x.tipo === 'master' && slotUsati(eroe) + (x.effetti.oggetti_add?.length || 0) > capienza(eroe)) return { perche: 'Borsa piena' };
  if (x.tipo === 'aiuto') {
    if (a === 'mappa' ? eroe.segni.some((g) => g.startsWith('Mappa sgualcita')) : eroe.segni.includes(x.nome)) return { perche: 'Ce l\'hai già' };
    return { perche: '' };
  }
  if (x.tipo === 'pozione') {
    if (bottiglia) return { perche: '', nota: 'Andrà nella tua bottiglia vuota.' };
    if (a === 'vespa') return { perche: 'Serve bottiglia', nota: 'Senza una bottiglia vuota la vespa vola via.' };
    return { perche: '', nota: 'Senza bottiglia vuota la consumi subito.' };
  }
  return { perche: '' };
}
function rigaArticolo(eroe, a) {
  const x = voce(a), { perche, nota } = statoArticolo(eroe, a);
  const prezzo = x.oggi < x.prezzo ? `<s>${x.prezzo}</s> ${x.oggi}` : x.prezzo;
  const desc = x.tipo === 'master' ? `${chipsEffetti(x.effetti)}${x.pezzi != null ? ` <span class="small muted">ne restano ${x.pezzi}</span>` : ''}` : `<span class="small">${esc(x.desc)}</span>`;
  return `<div class="articolo">
    <span class="articolo-ic">${ic(x.pix)}</span>
    <span class="grow"><b>${esc(x.nome)}</b><br>${desc}${nota ? `<br><span class="small muted">${nota}</span>` : ''}</span>
    <button class="mini" data-act="compra" data-articolo="${esc(a)}" ${perche ? 'disabled' : ''} aria-label="Compra ${esc(x.nome)} per ${x.oggi} gemme">${perche || `${ic('gemma')} ${prezzo}`}</button>
  </div>`;
}
// cose che il mercante compra: cibo e bombe a metà prezzo, oggetti della borsa secondo il manuale (data.js valoreVendita)
function daVendere(eroe) {
  const l = [];
  for (const [a, campo] of [['spuntino', 'spuntini'], ['pasto', 'pasti'], ['bomba', 'bombe']]) {
    if (eroe[campo] > 0) l.push({ cosa: a, nome: `${D.LISTINO[a].nome} (ne hai ${eroe[campo]})`, pix: D.LISTINO[a].pix, valore: Math.floor(D.LISTINO[a].prezzo / 2) });
  }
  for (const o of [...new Set(eroe.oggetti)]) {
    const v = D.valoreVendita(o);
    if (v != null) l.push({ cosa: o, nome: o, pix: o.startsWith('Bottiglia') ? 'bottiglia' : 'scrigno', valore: v });
  }
  return l;
}
// una riga del registro della bottega: compra, vende o scambia con il collezionista
const descrizioneAcquisto = (x) => `${x.tipo === 'vendita' ? 'vende ' : ''}${x.quanti > 1 ? x.quanti + ' × ' : ''}${esc(nomeArticolo(x.articolo))}`;
function tabBottega(eroe) {
  const b = S.bottega;
  if (!bottegaAperta()) return `<div class="box vuoto-stato">${ic('bottega')}Il banco è vuoto: la bottega è chiusa.<br>Te lo dirà il master quando arriva il prossimo mercante.</div>`;
  const miei = S.acquisti.filter((x) => x.hero_id === eroe.id && x.created_at >= b.created_at);
  const vetrina = b.articoli.filter((a) => D.LISTINO[a] && !D.BASE.includes(a) && !D.EXTRA.includes(a));
  const extra = b.articoli.filter((a) => D.EXTRA.includes(a));
  const personali = (b.personali || []).map((p) => p.cod);
  const vendibili = daVendere(eroe);
  const sezione = (titolo, lista, nota = '') => (lista.length ? `${titolo ? `<h3>${titolo}</h3>` : ''}${nota ? `<p class="small muted">${nota}</p>` : ''}<div class="stack">${lista.map((a) => rigaArticolo(eroe, a)).join('')}</div>` : '');
  return `<div class="box pergamena bottega">
    <h2 style="margin-top:0">${ic('bottega')} ${D.BOTTEGHE[b.tipo].nome}</h2>
    ${saldiOggi() ? `<p class="saldi">${ic('saldi')} <b>Saldi!</b> Solo oggi tutto a metà prezzo.</p>` : ''}
    <p class="small">Resta fino al <b>${dataBreve(b.chiude)}</b>. Hai <b>${ic('gemma')} ${eroe.gemme} gemme</b> e la borsa ${eroe.borsa_grande ? 'grande' : 'piccola'} (${slotUsati(eroe)}/${capienza(eroe)}).</p>
    ${sezione('Dal master', personali)}
    ${sezione('Vetrina', vetrina)}
    ${sezione('Aiuti per i giochi', extra, 'Uno per tipo: finiscono tra i tuoi segni e si consumano da soli quando servono.')}
    ${sezione(vetrina.length || extra.length || personali.length ? 'Sempre in vendita' : '', D.BASE.filter((a) => b.articoli.includes(a)))}
    <p class="small muted">Tocca il prezzo due volte per comprare. Quello che compri va subito nella scheda.</p>
    ${miei.length ? `<p class="small">Questa volta: ${miei.map(descrizioneAcquisto).join(', ')}.</p>` : ''}
  </div>
  <div class="box pergamena bottega">
    <h2 style="margin-top:0">${ic('gemma')} Vendi</h2>
    <p class="small">Il mercante paga metà prezzo la sua merce e il valore del manuale per gli oggetti generici e speciali. Le armi e gli oggetti trovati negli scenari li valuta il master.</p>
    <div class="stack">${vendibili.map((v) => `<div class="articolo">
      <span class="articolo-ic">${ic(v.pix)}</span><span class="grow"><b>${esc(v.nome)}</b></span>
      <button class="mini secondario" data-act="vendi" data-cosa="${esc(v.cosa)}" aria-label="Vendi ${esc(v.nome)} per ${v.valore} gemme">+${v.valore} ${ic('gemma')}</button></div>`).join('') || '<p class="small muted">Niente che il mercante voglia comprare.</p>'}</div>
  </div>`;
}
const nuovoArticolo = () => ({ nome: '', prezzo: '20', pezzi: '1', effetti: [{ tipo: 'oggetti_add', valore: '' }] });
function boxBottegaMaster() {
  const b = S.bottega, aperta = bottegaAperta();
  const fatti = aperta ? S.acquisti.filter((x) => x.created_at >= b.created_at) : [];
  const vetrina = aperta ? b.articoli.filter((a) => !D.BASE.includes(a) && !D.EXTRA.includes(a)) : [];
  S.articolo ||= nuovoArticolo();
  const A = S.articolo;
  return `<div class="box pergamena">
    <h2 style="margin-top:0">${ic('bottega')} Bottega</h2>
    ${aperta ? `<p><b>${D.BOTTEGHE[b.tipo].nome}</b> · resta fino al <b>${dataBreve(b.chiude)}</b>.${saldiOggi() ? ` ${ic('saldi')} <b>Saldi oggi.</b>` : ''}</p>
      ${b.tipo === 'citta' ? `<p class="small">Vetrina: ${vetrina.map((a) => `${esc(nomeArticolo(a))} (${D.LISTINO[a]?.prezzo})`).join(', ') || 'solo merce base (i tiri hanno dato doppioni)'}.</p>` : '<p class="small">Il mercante porta anche gli aiuti per i giochi: esca, pala, dado dell\'oste, amuleto e mappa del tesoro.</p>'}
      <p class="small">${fatti.length ? fatti.map((x) => `${esc(eroeDi(x.hero_id)?.name || '?')}: ${descrizioneAcquisto(x)} (${x.tipo === 'vendita' ? '+' : ''}${x.prezzo} gemme)`).join('<br>') : 'Nessun acquisto finora.'}</p>
      <h3>I tuoi articoli</h3>
      ${(b.personali || []).map((p) => `<div class="articolo"><span class="grow"><b>${esc(p.nome)}</b> · ${ic('gemma')} ${p.prezzo}${p.pezzi != null ? ` · ne restano ${p.pezzi}` : ''}<br>${chipsEffetti(p.effetti)}</span>
        <button class="mini secondario" data-act="togli-articolo" data-cod="${esc(p.cod)}" aria-label="Togli ${esc(p.nome)}">✕</button></div>`).join('') || '<p class="small muted">Puoi vendere qualcosa di tuo, per esempio un oggetto trovato in sessione.</p>'}
      <div class="stack" style="margin-top:6px">
        <input data-bind="articolo.nome" value="${esc(A.nome)}" maxlength="40" placeholder="Nome (es. Spada arrugginita)" aria-label="Nome dell'articolo">
        <div class="row"><input data-bind="articolo.prezzo" value="${esc(A.prezzo)}" type="number" min="0" max="999" inputmode="numeric" aria-label="Prezzo in gemme" style="width:5em"> <span class="small">gemme</span>
          <input data-bind="articolo.pezzi" value="${esc(A.pezzi)}" type="number" min="1" max="20" inputmode="numeric" aria-label="Pezzi" style="width:4em"> <span class="small">pezzi (vuoto = senza limite)</span></div>
        <p class="small muted" style="margin:0">Cosa riceve chi lo compra (gli stessi effetti degli scenari; "Ottiene oggetto" lo mette in borsa):</p>
        ${editorEffetti('articolo.effetti', A.effetti)}
        <button class="secondario" data-act="aggiungi-articolo">Metti in vendita</button>
      </div>
      <div class="row" style="margin-top:10px">${saldiOggi() ? '' : '<button class="secondario grow" data-act="saldi">Saldi: oggi tutto a metà prezzo</button>'}
        <button class="secondario grow" data-act="chiudi-bottega">Chiudi la bottega ora</button></div>`
    : `<p class="small muted">In viaggio fai arrivare il mercante ambulante: spuntini (5 gemme), pasti (10), bombe (5) e gli aiuti per i giochi. In un villaggio o in una città apri la bottega di città: in più tira 1D+1 articoli sulla tabella del manuale (pozioni, bottiglie, contenitori, oggetti generici). I giocatori ricevono una notifica.</p>`}
    <form data-form="bottega" class="stack" style="margin-top:10px">
      <div class="row"><select name="tipo" class="grow" aria-label="Tipo di bottega">${Object.entries(D.BOTTEGHE).map(([k, t]) => `<option value="${k}" ${k === (['V', 'C'].includes(D.terrenoDi(S.c.posizione)) ? 'citta' : 'ambulante') ? 'selected' : ''}>${t.nome}</option>`).join('')}</select>
      <input name="giorni" type="number" min="1" max="7" value="3" aria-label="Giorni di apertura" style="width:4em"> <span class="small">giorni</span></div>
      <button type="submit">${aperta ? 'Riapri da oggi (nuovi tiri)' : 'Apri la bottega'}</button>
    </form>
    <label class="row small" style="margin-top:12px"><input type="checkbox" data-act-change="collezionista" ${S.c.collezionista !== false ? 'checked' : ''}> Collezionista di curiosità: 5 curiosità diverse valgono un contenitore di cuori o di energie</label>
  </div>`;
}

function tabDadi(eroe) {
  const m = S.dadi.mod;
  const u = S.dadi.ultimo;
  return `<div class="box">
    <h2 style="margin-top:0">Tiro di azione</h2>
    <p class="small muted">Tira tanti d4 quanto l'attributo, conta il più alto. 1–2 fallisci, 3 riesci con un costo, 4 riesci.</p>
    <div class="row" style="justify-content:center;margin:10px 0">
      <button class="icona secondario" data-act="dado-mod" data-d="-1">−1D</button>
      <span class="pixel modificatore">${m > 0 ? '+' : ''}${m}D</span>
      <button class="icona secondario" data-act="dado-mod" data-d="1">+1D</button>
    </div>
    <div class="attributi">${Object.entries(D.ATTRIBUTI).map(([k, a]) => `<button data-act="tira" data-attr="${k}">${ic(ICONE_ATTRIBUTI[k])}<br>${a.nome}<br>${Math.max(eroe[k] + m, 0)}D</button>`).join('')}</div>
    <div id="esito-dadi" class="vassoio">${u ? htmlDadi(u) + htmlVerdetto(u) : `<p class="invito">Scegli un attributo e tira i dadi</p>`}</div>
  </div>
  <div class="box">
    <h2 style="margin-top:0">Altri tiri</h2>
    <div class="row"><button class="secondario" data-act="tira-dd">Tira DD (11–44)</button><button class="secondario" data-act="tira-1d">Tira 1D</button></div>
    <div id="esito-altro" class="vassoio"></div>
  </div>`;
}

// i dadi in volo seguono il loro posto mentre la pagina scorre
const mostraTiro = (box) => box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
// Tiri senza verdetto (DD e 1D): contano tutti i dadi
async function tiroLibero(dadi, testo) {
  if (document.querySelector('.lancio:not(.finito)')) return;
  const box = document.getElementById('esito-altro');
  box.innerHTML = '';
  const strato = await lancio(dadi.length, 900);
  box.innerHTML = `<div class="dadi attesa">${dadi.map((v) => dado(v)).join('')}</div><div class="verdetto">${testo}</div>`;
  mostraTiro(box);
  atterra(strato, box);
}
function tiroLocale(n) {
  const dadi = Array.from({ length: n > 0 ? n : 2 }, d4);
  const r = n > 0 ? Math.max(...dadi) : Math.min(...dadi);
  return { dadi, risultato: r, fascia: r <= 2 ? 'fallimento' : r === 3 ? 'parziale' : 'successo', molto_riuscita: n > 0 && dadi.filter((x) => x === 4).length >= 2 };
}

// ---- Master: eventi ----
function tabEventiMaster() {
  if (S.editor) return editorEvento();
  const risp = S.eventi.filter((e) => e.stato === 'risposto');
  const att = S.eventi.filter((e) => e.stato === 'in_attesa');
  const ris = S.eventi.filter((e) => e.stato === 'risolto').slice(0, 15);
  return `
  ${boxSessione(null)}
  ${S.eroi.length ? `<button class="full oro" data-act="nuovo-evento">+ Nuovo evento</button>` : `<div class="box">Nessun eroe ancora. Condividi il codice <b class="pixel" style="color:var(--oro)">${esc(S.c.join_code)}</b> con i tuoi amici: lo trovi anche in ⚙.</div>`}
  ${S.eroi.length ? boxFalo() : ''}
  ${risp.length ? `<h2>Da risolvere (${risp.length})</h2>${risp.map(cardRisolvi).join('')}` : ''}
  ${S.programmati.length ? `<h2>Preparati (${S.programmati.length})</h2>${S.programmati.map(cardProgrammato).join('')}` : ''}
  ${att.length ? `<h2>In attesa di risposta (${att.length})</h2>${att.map((e) => cardEventoMaster(e)).join('')}` : ''}
  ${ris.length ? `<h2>Conclusi di recente</h2>${ris.map((e) => cardEventoMaster(e)).join('')}` : ''}
  ${!S.eventi.length && !S.programmati.length && S.eroi.length ? `<div class="box vuoto-stato">${ic('pergamena')}Nessun evento ancora. Manda la prima avventura!</div>` : ''}`;
}

function cardEventoMaster(e) {
  const h = eroeDi(e.hero_id);
  const scelta = e.scelta != null ? e.opzioni[e.scelta] : null;
  const seg = S.segreti[e.id] || [];
  return `<div class="box ${e.stato === 'risolto' ? '' : 'evidenza'}">
    <div class="row spread"><div class="evento-luogo">${esc(h?.name)} · ${esc(e.luogo || '')} · ${quando(e.created_at)}</div><span class="stato ${e.stato}">${e.stato.replace('_', ' ').toUpperCase()}</span></div>
    <div class="scenario small">${esc(e.scenario)}</div>
    ${e.stato === 'in_attesa' ? `${riassuntoOpzioni(e.opzioni, seg)}
      <div class="row"><button class="mini pericolo" data-act="elimina-evento" data-ev="${e.id}">Annulla evento</button></div>` : ''}
    ${e.stato === 'risolto' ? `<p><b>Scelta:</b> ${esc(scelta ? scelta.testo : e.testo_libero)}</p>${htmlDadi(e.tiro)}${htmlVerdetto(e.tiro)}<p>${esc(e.esito)}</p><div>${chipsEffetti(e.effetti)}</div>` : ''}
  </div>`;
}

const riassuntoOpzioni = (opzioni, esiti) => `<details><summary>Opzioni ed esiti</summary>${opzioni.map((o, i) => `<p>▶ ${esc(o.testo)} ${o.attributo ? `<span class="chip">${ic('dado')} ${D.ATTRIBUTI[o.attributo].nome}</span>` : ''}</p>${riassuntoSegreto(esiti[i])}`).join('') || '<p class="muted">Solo risposta libera</p>'}</details>`;

// evento pronto che non è ancora partito: con la data parte da solo, senza data aspetta il master
function cardProgrammato(p) {
  const nomi = p.eroi.map((id) => eroeDi(id)?.name).filter(Boolean);
  return `<div class="box" id="prog-${p.id}">
    <div class="row spread"><div class="evento-luogo">${esc(nomi.join(', ') || 'Nessun eroe scelto')}${p.luogo ? ` · ${esc(p.luogo)}` : ''}</div><span class="stato ${p.invio ? 'in_attesa' : ''}">${p.invio ? 'PROGRAMMATO' : 'DA PARTE'}</span></div>
    ${p.invio ? `<p><b>Parte ${esc(D.dataRoma(p.invio))}</b></p>` : ''}
    <div class="scenario small">${esc(p.scenario)}</div>
    ${riassuntoOpzioni(p.opzioni, p.esiti)}
    <div class="row"><button class="mini" data-act="manda-programmato" data-id="${p.id}">Manda ora</button>
      <button class="mini secondario" data-act="modifica-programmato" data-id="${p.id}">Modifica</button>
      <button class="mini pericolo" data-act="elimina-programmato" data-id="${p.id}">Elimina</button></div>
  </div>`;
}

function riassuntoSegreto(s) {
  if (!s) return '';
  if (s.esito) return `<p class="small muted">→ ${esc(s.esito.testo || 'decidi tu')} ${chipsEffetti(s.esito.effetti)}</p>`;
  if (s.esiti) return ['fallimento', 'parziale', 'successo', ...(s.esiti.critico?.testo ? ['critico'] : [])].map((f) => `<p class="small muted">${{ fallimento: '1–2', parziale: '3', successo: '4', critico: 'Due 4' }[f]} → ${esc(s.esiti[f]?.testo || 'decidi tu')} ${chipsEffetti(s.esiti[f]?.effetti)}</p>`).join('');
  return '<p class="small muted">→ decidi tu</p>';
}

function cardRisolvi(e) {
  const h = eroeDi(e.hero_id);
  const scelta = e.scelta != null ? e.opzioni[e.scelta] : null;
  const r = (S.risolvi[e.id] ||= { esito: '', effetti: [] });
  return `<div class="box evidenza">
    <div class="row spread"><div class="evento-luogo">${esc(h?.name)} · ${esc(e.luogo || '')} · ${quando(e.responded_at)}</div><span class="stato risposto">TOCCA A TE</span></div>
    <div class="scenario small muted">${esc(e.scenario)}</div>
    <p><b>${esc(h?.name)} ${scelta ? 'sceglie' : 'scrive'}:</b> ${esc(scelta ? scelta.testo : '')}</p>
    ${e.testo_libero ? `<p class="scenario">«${esc(e.testo_libero)}»</p>` : ''}
    ${htmlDadi(e.tiro)}${htmlVerdetto(e.tiro)}
    <label for="esito-${e.id}">Cosa succede?</label>
    <textarea id="esito-${e.id}" data-bind="risolvi.${e.id}.esito" placeholder="Racconta l'esito…">${esc(r.esito)}</textarea>
    ${editorEffetti(`risolvi.${e.id}.effetti`, r.effetti)}
    <button class="full" data-act="risolvi" data-ev="${e.id}">Invia esito a ${esc(h?.name)}</button>
  </div>`;
}

function editorEffetti(path, lista) {
  return `<div class="small">
    ${lista.map((ef, i) => `<div class="effetto-riga">
      <select data-bind="${path}.${i}.tipo" data-rerender="1">${Object.entries(D.EFFETTI).map(([k, d]) => `<option value="${k}" ${k === ef.tipo ? 'selected' : ''}>${d.icona} ${d.nome}</option>`).join('')}</select>
      <input data-bind="${path}.${i}.valore" value="${esc(ef.valore)}" ${D.EFFETTI[ef.tipo]?.num ? 'type="number" inputmode="numeric" placeholder="±1"' : 'placeholder="nome"'}>
      <button class="mini secondario" data-act="togli-effetto" data-path="${path}" data-i="${i}" aria-label="Rimuovi effetto">✕</button></div>`).join('')}
    <button class="mini secondario" data-act="aggiungi-effetto" data-path="${path}">+ effetto</button>
  </div>`;
}

const nuovaOpzione = () => ({ testo: '', tipo: 'tiro', attributo: 'forza', esito: { testo: '', effetti: [] },
  esiti: { fallimento: { testo: '', effetti: [] }, parziale: { testo: '', effetti: [] }, successo: { testo: '', effetti: [] }, critico: { testo: '', effetti: [] } } });
const nuovoEditor = () => ({ id: null, eroi: [], luogo: '', scenario: '', opzioni: [nuovaOpzione()], risposta_libera: true, quando: 'subito', invio: '' });

function editorEvento() {
  const E = S.editor;
  const FASCE = [['fallimento', '1–2 · Fallimento'], ['parziale', '3 · Riuscita con un costo'], ['successo', '4 · Riuscita'], ['critico', 'Due 4 · Molto riuscita']];
  return `<div class="box">
    <div class="row spread"><h2 style="margin:0">${E.id ? 'Modifica evento' : 'Nuovo evento'}</h2><button class="mini secondario" data-act="annulla-editor">Annulla</button></div>
    <label for="modello">Modello di partenza</label>
    <div class="row"><select id="modello" class="grow"><option value="">— scegli un esempio —</option>${[...new Set(D.MODELLI.map((m) => m.luogo || 'In viaggio'))].map((l) => `<optgroup label="${esc(l)}">${
      D.MODELLI.map((m, i) => (m.luogo || 'In viaggio') === l ? `<option value="${i}">${esc(m.titolo)}</option>` : '').join('')}</optgroup>`).join('')}</select><button class="mini secondario" data-act="carica-modello">Usa</button></div>
    <label>A chi lo mandi?</label>
    <div class="row">${S.eroi.map((h) => `<label class="chip row" style="margin:0;color:inherit"><input type="checkbox" data-act-change="dest" value="${h.id}" ${E.eroi.includes(h.id) ? 'checked' : ''}> ${esc(h.name)}${h.pausa_dal ? ' (in pausa)' : ''}</label>`).join('')}</div>
    <p class="small muted">Se scegli più eroi, ognuno riceve la sua copia e risponde da solo.</p>
    <label for="f-luogo">Luogo</label>
    <input id="f-luogo" data-bind="editor.luogo" list="luoghi" value="${esc(E.luogo)}" placeholder="es. Boscombroso">
    <datalist id="luoghi">${D.LUOGHI.map((l) => `<option value="${esc(l)}">`).join('')}</datalist>
    <label class="row spread"><span>Scenario</span><button class="mini secondario" data-act="ispirazione">${ic('dado')} Ispirazione</button></label>
    <textarea data-bind="editor.scenario" placeholder="Sei nella foresta e trovi una cassa…" style="min-height:120px">${esc(E.scenario)}</textarea>
    <h2>Scelte</h2>
    ${E.opzioni.map((o, i) => `<div class="opz-editor">
      <div class="row"><input class="grow" data-bind="editor.opzioni.${i}.testo" value="${esc(o.testo)}" placeholder="Scelta ${i + 1} (es. Apro la cassa)"><button class="mini secondario" data-act="togli-opzione" data-i="${i}" aria-label="Rimuovi scelta">✕</button></div>
      <div class="row" style="margin-top:6px">
        <select data-bind="editor.opzioni.${i}.tipo" data-rerender="1" class="grow">
          <option value="tiro" ${o.tipo === 'tiro' ? 'selected' : ''}>🎲 Tiro di attributo</option>
          <option value="fisso" ${o.tipo === 'fisso' ? 'selected' : ''}>Esito fisso</option>
          <option value="master" ${o.tipo === 'master' ? 'selected' : ''}>Decido io dopo</option>
        </select>
        ${o.tipo === 'tiro' ? `<select data-bind="editor.opzioni.${i}.attributo" class="grow">${Object.entries(D.ATTRIBUTI).map(([k, a]) => `<option value="${k}" ${o.attributo === k ? 'selected' : ''}>${a.nome}</option>`).join('')}</select>` : ''}
      </div>
      ${o.tipo === 'fisso' ? `<div class="esito-editor"><textarea data-bind="editor.opzioni.${i}.esito.testo" placeholder="Cosa succede">${esc(o.esito.testo)}</textarea>${editorEffetti(`editor.opzioni.${i}.esito.effetti`, o.esito.effetti)}</div>` : ''}
      ${o.tipo === 'tiro' ? FASCE.map(([f, l]) => { const x = o.esiti[f], crit = f === 'critico', pieno = x.testo.trim() || x.effetti.length;
        return `<details class="esito-editor" ${pieno ? 'open' : ''}><summary class="titolo">${l} <span class="muted">· ${pieno ? 'scritto' : crit ? 'vuoto: vale l\'esito del 4' : 'vuoto: decidi tu dopo il tiro'}</span></summary>
          <textarea data-bind="editor.opzioni.${i}.esiti.${f}.testo" aria-label="Esito: ${l}" placeholder="${crit ? 'Un esito speciale: serve un attributo da almeno 2 dadi' : 'Lascia vuoto per decidere tu dopo il tiro'}" style="min-height:60px">${esc(x.testo)}</textarea>
          ${editorEffetti(`editor.opzioni.${i}.esiti.${f}.effetti`, x.effetti)}</details>`; }).join('') : ''}
      ${o.tipo === 'master' ? '<p class="small muted">Riceverai la scelta e deciderai tu l\'esito.</p>' : ''}
    </div>`).join('')}
    <button class="secondario full" data-act="aggiungi-opzione">+ Aggiungi scelta</button>
    <label class="row" style="margin-top:14px"><input type="checkbox" data-act-change="libera" ${E.risposta_libera ? 'checked' : ''}> Permetti anche una risposta libera (la risolvi tu)</label>
    <label for="f-quando">Quando lo mandi?</label>
    <select id="f-quando" data-bind="editor.quando" data-rerender="1">
      <option value="subito" ${E.quando === 'subito' ? 'selected' : ''}>Subito</option>
      <option value="programma" ${E.quando === 'programma' ? 'selected' : ''}>Scelgo giorno e ora</option>
      <option value="parte" ${E.quando === 'parte' ? 'selected' : ''}>Lo tengo da parte</option>
    </select>
    ${E.quando === 'programma' ? `<label for="f-invio">Giorno e ora (ora italiana)</label>
    <input id="f-invio" type="datetime-local" data-bind="editor.invio" min="${D.isoInRoma(Date.now())}" value="${esc(E.invio)}">
    <p class="small muted">Parte da solo, con la notifica, anche se hai l'app chiusa.</p>` : ''}
    ${E.quando === 'parte' ? '<p class="small muted">Lo ritrovi tra gli eventi preparati e lo mandi quando vuoi.</p>' : ''}
    <p></p>
    <button class="full oro" data-act="invia-evento">${{ subito: 'Invia evento', programma: 'Programma evento', parte: 'Metti da parte' }[E.quando]}</button>
  </div>`;
}

function opzioneDaModello(o) {
  const x = nuovaOpzione();
  x.testo = o.testo;
  if (o.attributo) {
    x.tipo = 'tiro'; x.attributo = o.attributo;
    for (const f of ['fallimento', 'parziale', 'successo', 'critico']) x.esiti[f] = { testo: o.esiti[f]?.testo || '', effetti: listaEffetti(o.esiti[f]?.effetti) };
  } else if (o.esito) {
    x.tipo = 'fisso'; x.esito = { testo: o.esito.testo, effetti: listaEffetti(o.esito.effetti) };
  } else x.tipo = 'master';
  return x;
}

async function inviaEvento() {
  const E = S.editor;
  if (!E.eroi.length && E.quando !== 'parte') return toast('Scegli almeno un eroe', true);
  if (!E.scenario.trim()) return toast('Scrivi lo scenario', true);
  const opz = E.opzioni.filter((o) => o.testo.trim());
  if (!opz.length && !E.risposta_libera) return toast('Aggiungi una scelta o permetti la risposta libera', true);
  if (opz.some((o) => o.tipo === 'tiro' && !o.esiti.critico.testo.trim() && o.esiti.critico.effetti.length)) return toast('Racconta cosa succede con due 4, o togli i suoi effetti', true);
  const invio = E.quando === 'programma' ? D.romaInIso(E.invio) : null;
  if (E.quando === 'programma' && !invio) return toast('Scegli giorno e ora', true);
  if (invio && Date.parse(invio) <= Date.now()) return toast('Quell\'ora è già passata: scegline una futura', true);
  const pubbliche = opz.map((o) => ({ testo: o.testo.trim(), attributo: o.tipo === 'tiro' ? o.attributo : null }));
  const segrete = opz.map((o) => o.tipo === 'tiro'
    ? { esiti: Object.fromEntries(Object.entries(o.esiti).map(([f, v]) => [f, { testo: v.testo.trim(), effetti: oggettoEffetti(v.effetti) }])) }
    : o.tipo === 'fisso' ? { esito: { testo: o.esito.testo.trim(), effetti: oggettoEffetti(o.esito.effetti) } } : {});
  const base = { campaign_id: S.c.id, luogo: E.luogo.trim() || null, scenario: E.scenario.trim(), opzioni: pubbliche, risposta_libera: E.risposta_libera };
  let fatto;
  if (E.id || E.quando !== 'subito') {
    const riga = { ...base, eroi: E.eroi, esiti: segrete, invio };
    const { data, error } = E.id
      ? await sb.from('eventi_programmati').update(riga).eq('id', E.id).select('id')
      : await sb.from('eventi_programmati').insert(riga).select('id');
    if (error) return errore(error);
    if (!data.length) return toast('Questo evento è già partito o è stato eliminato: le modifiche non sono salvate', true);
    if (E.quando === 'subito') { if (!await mandaProgrammato(E.id)) return; fatto = 'Evento inviato!'; }
    else fatto = invio ? `Evento programmato: parte ${D.dataRoma(invio)}` : 'Evento messo da parte';
  } else {
    const { data, error } = await sb.from('events').insert(E.eroi.map((hero_id) => ({ ...base, hero_id }))).select('id');
    if (error) return errore(error);
    const { error: e2 } = await sb.from('events_segreti').insert(data.map((d) => ({ event_id: d.id, esiti: segrete })));
    if (e2) return errore(e2);
    data.forEach((d) => notifica(d.id, 'nuovo'));
    fatto = data.length > 1 ? `Evento inviato a ${data.length} eroi!` : 'Evento inviato!';
  }
  S.editor = null; bozza.salva();
  toast(fatto);
  await caricaDatiCampagna();
  render();
}

// manda adesso un evento preparato; vero se è partito
async function mandaProgrammato(id) {
  const { data, error } = await sb.rpc('manda_programmato', { p_id: id });
  if (error) { errore(error); return false; }
  data.forEach((ev) => notifica(ev, 'nuovo'));
  return true;
}

// ---- Master: eroi (modalità sessione) ----
function tabEroiMaster() {
  if (!S.eroi.length) return `<div class="box vuoto-stato">${ic('elmo')}Nessun eroe. Il codice della campagna è <b class="pixel" style="color:var(--oro)">${esc(S.c.join_code)}</b></div>`;
  return `<p class="small muted">Durante la sessione puoi aggiornare cuori, energie e oggetti di tutti da qui.</p>${S.eroi.map((h) => schedaEroe(h, true)).join('')}`;
}

// ---- Master: diario ----
function tabDiario() {
  const dal = S.c.ultima_sessione;
  const risolti = S.eventi.filter((e) => e.stato === 'risolto');
  const nuovi = dal ? risolti.filter((e) => e.resolved_at > dal) : risolti;
  const vecchi = dal ? risolti.filter((e) => e.resolved_at <= dal) : [];
  const giocate = S.minigiochi.filter((g) => g.stato === 'fine' && (!dal || g.created_at > dal));
  const spese = S.acquisti.filter((x) => !dal || x.created_at > dal);
  const doni = S.falo.filter((x) => x.dono && (!dal || x.created_at > dal));
  const dmosse = S.mosseDungeon.filter((x) => x.hero_id && (!dal || x.created_at > dal));
  const riga = (e) => {
    const h = eroeDi(e.hero_id);
    const scelta = e.scelta != null ? e.opzioni[e.scelta]?.testo : e.testo_libero;
    return `<div class="box pergamena"><div class="evento-luogo">${esc(h?.name)} · ${esc(e.luogo || '')} · ${quando(e.resolved_at)}</div>
      <p class="small">${esc(e.scenario)}</p><p><b>→ ${esc(scelta)}</b>${e.tiro ? ` <span class="small">(${ic('dado')} ${e.tiro.risultato})</span>` : ''}</p><p>${esc(e.esito)}</p><div>${chipsEffetti(e.effetti)}</div>
      <label class="row small"><input type="checkbox" data-act-change="nel-riassunto" data-ev="${e.id}" ${e.fuori_riassunto ? '' : 'checked'}> Nel riassunto del gruppo</label></div>`;
  };
  return `<div class="box">
    <p class="small">Il diario raccoglie tutto quello che gli eroi hanno fatto da soli, e lo vedi solo tu. I giocatori leggono il riassunto: togli la spunta agli eventi che devono restare segreti.</p>
    <button class="full secondario" data-act="vai" data-to="#/c/${S.c.id}/riassunto">${ic('libro')} Apri il riassunto del gruppo</button>
    <p class="small muted">${dal ? `Ultima sessione iniziata: ${quando(dal)}` : 'Nessuna sessione segnata finora.'}</p>
    <button class="full secondario" data-act="segna-sessione">Inizia nuova sessione da adesso</button></div>
    <h2>${dal ? 'Dall\'ultima sessione' : 'Tutto il diario'} (${nuovi.length})</h2>
    ${nuovi.map(riga).join('') || `<div class="box vuoto-stato">${ic('libro')}Niente di nuovo.</div>`}
    ${vecchi.length ? `<details><summary>Sessioni precedenti (${vecchi.length})</summary>${vecchi.map(riga).join('')}</details>` : ''}
    ${giocate.length ? `<h2>Minigiochi${dal ? ' dall\'ultima sessione' : ''} (${giocate.length})</h2><div class="box">${giocate.map((g) =>
      `<div class="stat"><span class="nome small">${esc(eroeDi(g.hero_id)?.name)} · ${MINIGIOCHI[g.gioco].nome} · ${quando(g.created_at)}</span><span>${Object.keys(g.premio).length ? chipsEffetti(g.premio) : '<span class="small muted">niente</span>'}</span></div>`).join('')}</div>` : ''}
    ${spese.length ? `<h2>Bottega${dal ? ' dall\'ultima sessione' : ''} (${spese.length})</h2><div class="box">${spese.map((x) =>
      `<div class="stat"><span class="nome small">${esc(eroeDi(x.hero_id)?.name)} · ${descrizioneAcquisto(x)} · ${quando(x.created_at)}</span>${x.tipo === 'vendita' ? `<span class="chip pos">${ic('gemma')} +${x.prezzo}</span>` : x.tipo === 'scambio' ? `<span class="chip pos">${ic('scintilla')} 5 curiosità</span>` : `<span class="chip neg">${ic('gemma')} −${x.prezzo}</span>`}</div>`).join('')}</div>` : ''}
    ${doni.length ? `<h2>Doni al falò${dal ? ' dall\'ultima sessione' : ''} (${doni.length})</h2><div class="box">${doni.map((x) =>
      `<div class="stat"><span class="nome small">${esc(nomeFalo(x))} a ${esc(eroeDi(x.a_hero_id)?.name || 'un eroe')} · ${quando(x.created_at)}</span><span>${chipsEffetti(x.dono)}</span></div>`).join('')}</div>` : ''}
    ${dmosse.length ? `<h2>Dungeon${dal ? ' dall\'ultima sessione' : ''} (${dmosse.length})</h2><details class="box"><summary class="small">Tutte le mosse</summary>${dmosse.map((x) =>
      `<p class="small">${quando(x.created_at)}${x.dadi?.length ? ` [${x.dadi.join(' ')}]` : ''} · ${esc(x.testo)}</p>`).join('')}</details>` : ''}`;
}

// ---- Opzioni ----
function bannerNotifiche() {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return `<div class="box evidenza small row spread"><span>${ic('campana')} Attiva le notifiche per sapere quando ti aspetta un'avventura.</span><button class="mini" data-act="vai" data-to="#/c/${S.c.id}/opzioni">Attiva</button></div>`;
  }
  return '';
}

function tabOpzioni() {
  const perm = 'Notification' in window ? Notification.permission : 'non supportate';
  const statoN = { granted: `attive ${ic('spunta')}`, denied: `bloccate ${ic('croce')} (sbloccale dalle impostazioni del browser)`, default: 'non ancora attivate' }[perm] || perm;
  return `
  ${isMaster() ? `<div class="box"><h2 style="margin-top:0">Codice campagna</h2>
    <div class="codice">${esc(S.c.join_code)}</div>
    <p class="small muted" style="text-align:center">I tuoi amici aprono l'app, creano un account e inseriscono questo codice.</p>
    <button class="full secondario" data-act="condividi">Condividi invito</button></div>` : ''}
  <div class="box"><h2 style="margin-top:0">Aspetto dei dadi</h2>
    <div class="skin-dadi">${Object.entries(SKIN).map(([k, s]) => `<button class="secondario ${k === skinDadi() ? 'scelta' : ''}" data-act="skin-dadi" data-skin="${k}" aria-pressed="${k === skinDadi()}">${dado(4, 'neutro', k)}<span>${s.nome}</span></button>`).join('')}</div>
    <button class="full" data-act="tira-dd">Prova il lancio</button>
    <div id="esito-altro" class="vassoio"></div>
    <p class="small muted">La scelta vale per tutti i tuoi tiri su questo dispositivo. Il dado che conta resta sempre d'oro.</p></div>
  <div class="box"><h2 style="margin-top:0">Notifiche</h2>
    <p>Stato: <b>${statoN}</b></p>
    ${isIOS && !isStandalone ? `<p class="small">Su iPhone le notifiche funzionano solo dall'app installata: in Safari tocca <b>Condividi</b> ⬆️ → <b>Aggiungi alla schermata Home</b>, poi apri Cerulea dall'icona e torna qui.</p>` : ''}
    <div class="row"><button data-act="attiva-notifiche">Attiva su questo dispositivo</button><button class="secondario" data-act="prova-notifica">Prova</button></div>
  </div>
  <div class="box"><h2 style="margin-top:0">Profilo</h2>
    <form class="row" data-form="profilo"><input name="nome" value="${esc(S.profile?.display_name)}" class="grow" maxlength="40"><button class="mini" type="submit">Salva</button></form>
    <p></p><button class="link" data-act="esci">Esci dall'account</button></div>
  ${isMaster() ? `<div class="box"><h2 style="margin-top:0">Debug</h2>
    <label class="row small"><input type="checkbox" data-act-change="debug" ${S.c.debug ? 'checked' : ''}> Modalità debug ${S.c.debug ? '<b>accesa</b>' : 'spenta'}</label>
    <p class="small muted">Con il debug acceso i giocatori vedono in Avventure gli strumenti di prova: tutti i minigiochi senza premi né limite, l'apertura dei dungeon pronti, le mosse di nuovo, strade e bestie di prova. Agiscono sui dati veri della campagna, senza notifiche.</p></div>` : ''}
  ${isMaster() ? `<div class="box"><h2 style="margin-top:0">Elimina campagna</h2>
    <p class="small">Cancella per sempre la campagna con tutti gli eroi, le avventure e il diario. Non si può annullare.</p>
    <button class="full pericolo" data-act="elimina-campagna">Elimina "${esc(S.c.name)}"</button></div>` : ''}`;
}

const b64ToUint8 = (b64) => {
  const p = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function attivaNotifiche() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return toast(isIOS ? 'Prima aggiungi l\'app alla schermata Home e aprila da lì.' : 'Questo browser non supporta le notifiche.', true);
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { render(); return toast('Permesso negato: sbloccalo dalle impostazioni.', true); }
  try {
    const reg = await navigator.serviceWorker.ready;
    const { data, error } = await sb.functions.invoke('notifica', { body: { action: 'chiave' } });
    if (error) throw error;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(data.publicKey) });
    const j = sub.toJSON();
    await sb.from('push_subscriptions').delete().eq('endpoint', j.endpoint);
    const { error: e2 } = await sb.from('push_subscriptions').insert({ user_id: S.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
    if (e2) throw e2;
    toast('Notifiche attive! 🔔');
    render();
  } catch (e) { errore(e); }
}

// ---------- dialog ----------
function dialog(html) {
  chiudiDialog();
  const d = document.createElement('div');
  d.className = 'dialog-bg'; d.id = 'dialog';
  d.innerHTML = `<div class="box pergamena" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  document.body.appendChild(d);
  d.firstChild.focus();
  // tocco sullo sfondo: chiude solo quando c'è già il tasto per chiudere (non durante il tiro)
  d.addEventListener('click', (ev) => { if (ev.target === d && d.querySelector('[data-act="chiudi-dialog"]')) chiudiDialog(); });
}
function chiudiDialog() { document.getElementById('dialog')?.remove(); }

// ---------- binding per gli editor ----------
function leggiPath(path) {
  const [radice, ...parti] = path.split('.');
  let o = radice === 'editor' ? S.editor : radice === 'articolo' ? S.articolo : radice === 'libere' ? S.libere : radice === 'sessione' ? S.sessioneBozza : radice === 'falo' ? bozzaFalo() : S.risolvi;
  for (const p of parti.slice(0, -1)) o = o[p];
  return [o, parti[parti.length - 1]];
}
document.addEventListener('input', (ev) => {
  const el = ev.target.closest('[data-bind]');
  if (!el) return;
  const [o, k] = leggiPath(el.dataset.bind);
  o[k] = el.value;
  bozza.salva();
});
document.addEventListener('change', async (ev) => {
  const el = ev.target;
  if (S.ded && S.tab === 'editor' && el.closest('[data-ed],[data-act-ed]')) {
    const ridisegna = E.cambia(S.ded, el.closest('[data-ed],[data-act-ed]'));
    salvaEditorLocale();
    if (ridisegna) render(); else E.aggiornaDisegni(S.ded);
    return;
  }
  if (el.matches('[data-bind][data-rerender]')) { const [o, k] = leggiPath(el.dataset.bind); o[k] = el.value; bozza.salva(); render(); return; }
  const a = el.dataset.actChange;
  if (a === 'nel-riassunto') {
    const e = S.eventi.find((x) => x.id === el.dataset.ev), fuori = !el.checked;
    const { error } = await sb.from('events').update({ fuori_riassunto: fuori }).eq('id', e.id);
    if (error) { el.checked = fuori; return errore(error); }
    e.fuori_riassunto = fuori; toast(fuori ? 'Tolto dal riassunto: lo vedete solo tu e il giocatore' : 'Ora è nel riassunto del gruppo');
  }
  if (a === 'anteprima-eroe') anteprimaEroe();
  if (a === 'valore-attributo') {
    const f = el.form, attr = Object.keys(D.ATTRIBUTI), libero = [1, 2, 3].find((n) => attr.every((k) => +f[k].value !== n));
    const altro = attr.find((k) => k !== el.name && f[k].value === el.value);
    if (altro) f.querySelector(`input[name="${altro}"][value="${libero}"]`).checked = true;
    anteprimaEroe();
  }
  if (a === 'dest') { const s = new Set(S.editor.eroi); el.checked ? s.add(el.value) : s.delete(el.value); S.editor.eroi = [...s]; }
  if (a === 'libera') S.editor.risposta_libera = el.checked;
  if (a === 'borsa') aggiornaEroe(el.dataset.h, { borsa_grande: el.checked });
  if (a === 'debug') {
    const { error } = await sb.from('campaigns').update({ debug: el.checked }).eq('id', S.c.id);
    if (error) { el.checked = !el.checked; return errore(error); }
    S.c.debug = el.checked; render(); toast(el.checked ? 'Debug acceso: i giocatori vedono gli strumenti di prova' : 'Debug spento');
  }
  if (a === 'collezionista') {
    const { error } = await sb.from('campaigns').update({ collezionista: el.checked }).eq('id', S.c.id);
    if (error) { el.checked = !el.checked; return errore(error); }
    S.c.collezionista = el.checked; toast(el.checked ? 'Il collezionista è in città' : 'Collezionista spento: le curiosità le gestisci tu');
  }
});
// il ridisegno rimandato aspetta che il dito si alzi: altrimenti il bottone toccato sparirebbe prima del click
let premuto = false;
const recuperaRidisegno = () => setTimeout(() => { if (S.daRidisegnare && !premuto && !S.editor && !staScrivendo()) render(); }, 50);
document.addEventListener('pointerdown', () => { premuto = true; }, true);
for (const fine of ['pointerup', 'pointercancel']) document.addEventListener(fine, () => { premuto = false; recuperaRidisegno(); }, true);
document.addEventListener('focusout', recuperaRidisegno);

// ---------- azioni (click) ----------
const azioni = {
  vai: (el) => vai(el.dataset.to),
  authMode: () => { S.authMode = S.authMode === 'login' ? 'registrati' : 'login'; render(); },
  esci: async () => { S.authMode = 'login'; await sb.auth.signOut(); },
  'chiudi-dialog': () => chiudiDialog(),
  'falo-scrivi': async (el) => {
    const b = bozzaFalo();
    if (!b.testo.trim()) return toast('Scrivi qualcosa ai compagni', true);
    el.disabled = true;
    const { data, error } = await sb.rpc('falo_scrivi', { p_campaign: S.c.id, p_testo: b.testo.trim() });
    if (error) { el.disabled = false; return errore(error); }
    b.testo = '';
    avvisaFalo(data);
    await caricaDatiCampagna(); render();
  },
  'falo-dona': async (el) => {
    const h = mioEroe(), b = bozzaFalo(), { a, cosa, quanti } = b, n = cosa in CONTATI_FALO ? parseInt(quanti, 10) : 1;
    const chi = eroeDi(a)?.name, che = nomeDono(cosa, n);
    if (!(n >= 1)) return toast('Scegli quanto regalare', true);
    if (cosa in CONTATI_FALO && n > h[CONTATI_FALO[cosa][0]]) return toast('Non ne hai abbastanza', true);
    // se si cambia il dono dopo il primo tocco, la conferma riparte da capo
    const firma = [a, cosa, n].join('|');
    if (el.dataset.firma !== firma) el.classList.remove('armato');
    el.dataset.firma = firma;
    if (!confermato(el, `Tocca di nuovo per regalare ${che} a ${chi}`)) return;
    el.disabled = true;
    const { data, error } = await sb.rpc('falo_dona', { p_hero: h.id, p_a: a, p_cosa: cosa, p_quanti: n, p_testo: b.nota.trim() });
    if (error) { errore(error); await caricaDatiCampagna(); return render(); }
    S.faloBozza = { ...b, cosa: 'gemme', quanti: '1', nota: '' };
    avvisaFalo(data);
    await caricaDatiCampagna(); render();
    toast(`Hai regalato ${che} a ${chi}!`);
  },
  'falo-togli': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per togliere il messaggio')) return;
    const { error } = await sb.rpc('falo_togli', { p_id: el.dataset.id });
    if (error) return errore(error);
    await caricaDatiCampagna(); render();
  },
  'dado-campo': (el) => {
    const f = el.closest('form');
    if (el.dataset.lista === 'NOMI') f.nome.value = pick(D.NOMI);
    else f.oggetto.value = D.OGGETTI_SPECIALI[d4() - 1].nome;
  },
  scegli: (el) => confermato(el) && scegli(el.dataset.ev, +el.dataset.i, document.getElementById('libero-' + el.dataset.ev)?.value?.trim()),
  'rispondi-libero': (el) => {
    const t = document.getElementById('libero-' + el.dataset.ev).value.trim();
    if (!t) return toast('Scrivi cosa fa il tuo eroe', true);
    scegli(el.dataset.ev, null, t);
  },
  mod: (el) => {
    const h = eroeDi(el.dataset.h), c = el.dataset.campo, d = +el.dataset.d;
    let v = Math.max(0, h[c] + d);
    if (c === 'cuori') v = Math.min(v, h.cuori_max);
    if (c === 'energie') v = Math.min(v, h.energie_max);
    if (c === 'cuori_max' || c === 'energie_max') {
      v = Math.max(c === 'cuori_max' ? 1 : 0, v);
      const cur = c === 'cuori_max' ? 'cuori' : 'energie';
      return aggiornaEroe(h.id, { [c]: v, [cur]: Math.min(h[cur] + Math.max(d, 0), v) });
    }
    aggiornaEroe(h.id, { [c]: v });
  },
  'usa-cibo': (el) => {
    const h = eroeDi(el.dataset.h), c = el.dataset.cibo, n = c === 'pasti' ? 3 : 1;
    if (!h[c]) return;
    aggiornaEroe(h.id, { [c]: h[c] - 1, cuori: Math.min(h.cuori_max, h.cuori + n), energie: Math.min(h.energie_max, h.energie + n) });
    toast(`Gnam! +${n}♥ +${n}✦`);
  },
  'togli-oggetto': (el) => { const h = eroeDi(el.dataset.h); if (confirm(`Rimuovere "${h.oggetti[+el.dataset.i]}"?`)) aggiornaEroe(h.id, { oggetti: h.oggetti.filter((_, i) => i !== +el.dataset.i) }); },
  // scambio col master: toglie la curiosità dall'album
  'togli-curiosita': (el) => { const h = eroeDi(el.dataset.h); if (confirm(`Togliere "${h.curiosita[+el.dataset.i]}" dall'album?`)) aggiornaEroe(h.id, { curiosita: h.curiosita.filter((_, i) => i !== +el.dataset.i) }); },
  'togli-tesoro': async () => {
    if (!confirm('Togliere il tesoro nascosto?')) return;
    const { error } = await sb.from('tesori').delete().eq('campaign_id', S.c.id);
    if (error) return errore(error);
    S.tesoro = null; render();
  },
  'togli-segno': (el) => { const h = eroeDi(el.dataset.h); if (confirm(`Rimuovere il segno "${h.segni[+el.dataset.i]}"?`)) aggiornaEroe(h.id, { segni: h.segni.filter((_, i) => i !== +el.dataset.i) }); },
  'dado-mod': (el) => { S.dadi.mod = Math.max(-3, Math.min(3, S.dadi.mod + +el.dataset.d)); render(); },
  tira: async (el) => {
    if (document.querySelector('.lancio:not(.finito)')) return; // un tiro alla volta
    const h = mioEroe(), k = el.dataset.attr, n = h[k] + S.dadi.mod;
    const box = document.getElementById('esito-dadi');
    box.innerHTML = '';
    const strato = await lancio(n, 1100);
    S.dadi.ultimo = { ...tiroLocale(n), attributo: k, n: Math.max(n, 0) };
    box.innerHTML = htmlDadi(S.dadi.ultimo, true) + htmlVerdetto(S.dadi.ultimo);
    mostraTiro(box);
    atterra(strato, box);
  },
  'skin-dadi': (el) => { scegliSkin(el.dataset.skin); render(); },
  'tira-dd': () => { const v = D.tiraDD(); return tiroLibero([Math.floor(v / 10), v % 10], `DD: ${v}`); },
  'tira-1d': () => { const v = d4(); return tiroLibero([v], `1D: ${v}`); },
  'nuovo-evento': () => {
    const b = bozza.leggi();
    S.editor = { ...nuovoEditor(), ...b?.editor };
    for (const o of S.editor.opzioni) o.esiti.critico ||= { testo: '', effetti: [] }; // bozze salvate prima dei critici
    if (b?.editor) toast('Bozza ripresa da dove l\'avevi lasciata');
    render();
  },
  'annulla-editor': () => { if (confirm(S.editor.id ? 'Lasciare l\'evento com\'era prima delle modifiche?' : 'Buttare la bozza?')) { S.editor = null; bozza.salva(); render(); } },
  'carica-modello': () => {
    const i = document.getElementById('modello').value;
    if (i === '') return;
    const m = D.MODELLI[+i];
    Object.assign(S.editor, { luogo: m.luogo, scenario: m.scenario, risposta_libera: m.risposta_libera, opzioni: m.opzioni.map(opzioneDaModello) });
    render();
  },
  ispirazione: () => {
    const a = D.tiraDD(), b = D.tiraDD();
    const luogo = S.editor.luogo || pick(D.LUOGHI);
    S.editor.luogo = luogo;
    S.editor.scenario = (S.editor.scenario ? S.editor.scenario + '\n\n' : '') + `Attraversando ${luogo} scopri ${D.PECULIARITA[a]}… ma ${D.OSTACOLI[b]}.`;
    toast(`Tabella aree: ${a} / ${b}`);
    render();
  },
  'aggiungi-opzione': () => { S.editor.opzioni.push(nuovaOpzione()); render(); },
  'togli-opzione': (el) => { S.editor.opzioni.splice(+el.dataset.i, 1); render(); },
  'aggiungi-effetto': (el) => { const [o, k] = leggiPath(el.dataset.path); o[k].push({ tipo: 'gemme', valore: '' }); render(); },
  'togli-effetto': (el) => { const [o, k] = leggiPath(el.dataset.path); o[k].splice(+el.dataset.i, 1); render(); },
  'invia-evento': async (el) => {
    el.disabled = true;
    try { await inviaEvento(); } finally { el.disabled = false; }
  },
  'modifica-programmato': (el) => {
    const p = S.programmati.find((x) => x.id === el.dataset.id), b = bozza.leggi()?.editor;
    if (b && b.id !== p.id && !confirm('Hai una bozza non inviata: buttarla e modificare questo evento?')) return;
    S.editor = { ...nuovoEditor(), id: p.id, eroi: p.eroi.filter(eroeDi), luogo: p.luogo || '', scenario: p.scenario, risposta_libera: p.risposta_libera,
      opzioni: p.opzioni.map((o, i) => opzioneDaModello({ ...o, ...p.esiti[i] })),
      quando: p.invio ? 'programma' : 'parte', invio: p.invio ? D.isoInRoma(p.invio) : '' };
    bozza.salva(); render(); scrollTo(0, 0);
  },
  'manda-programmato': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per mandarlo subito')) return;
    el.disabled = true;
    if (await mandaProgrammato(el.dataset.id)) toast('Evento inviato!');
    await caricaDatiCampagna(); render();
  },
  'elimina-programmato': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per eliminarlo')) return;
    const { error } = await sb.from('eventi_programmati').delete().eq('id', el.dataset.id);
    if (error) return errore(error);
    await caricaDatiCampagna(); render();
  },
  'elimina-evento': async (el) => {
    if (!confirm('Annullare questo evento? Il giocatore non lo vedrà più.')) return;
    const { error } = await sb.from('events').delete().eq('id', el.dataset.ev);
    if (error) return errore(error);
    await caricaDatiCampagna(); render();
  },
  risolvi: async (el) => {
    const id = el.dataset.ev, r = S.risolvi[id];
    if (!r.esito.trim()) return toast('Scrivi cosa succede', true);
    el.disabled = true;
    const { error } = await sb.rpc('risolvi_evento', { p_event: id, p_esito: r.esito.trim(), p_effetti: oggettoEffetti(r.effetti) });
    if (error) { el.disabled = false; return errore(error); }
    notifica(id, 'risolto');
    delete S.risolvi[id]; bozza.salva();
    toast('Esito inviato!');
    await caricaDatiCampagna(); render();
  },
  'segna-sessione': async () => {
    const { data, error } = await sb.rpc('inizia_sessione', { p_campaign: S.c.id });
    if (error) return errore(error);
    S.c.ultima_sessione = data; toast('Nuova sessione iniziata. Buon divertimento!');
    await caricaDatiCampagna();
    vai(`#/c/${S.c.id}/riassunto`); // si comincia raccontando cosa è successo
  },
  'sessione-modifica': () => { const x = sessioneViva(); S.sessioneBozza = { quando: x ? D.isoInRoma(x.quando) : '', nota: x?.nota || '' }; render(); },
  'sessione-chiudi': () => { S.sessioneBozza = null; render(); },
  'sessione-annulla': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per annullare la sessione')) return;
    const { error } = await sb.rpc('fissa_sessione', { p_campaign: S.c.id, p_quando: null });
    if (error) return errore(error);
    await caricaDatiCampagna(); render(); toast('Sessione annullata');
  },
  presenza: async (el) => {
    el.closest('.presenza').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const { error } = await sb.rpc('rispondi_sessione', { p_hero: mioEroe().id, p_risposta: el.dataset.r });
    if (error) errore(error);
    await caricaDatiCampagna(); render();
  },
  pausa: async (el) => {
    const h = eroeDi(el.dataset.h), pausa = !h.pausa_dal;
    if (pausa && !confermato(el, `Tocca di nuovo per mettere in pausa ${h.name}`)) return;
    el.disabled = true;
    const { data, error } = await sb.rpc('metti_in_pausa', { p_hero: h.id, p_pausa: pausa });
    if (error) { el.disabled = false; return errore(error); }
    await caricaDatiCampagna(); render();
    toast(data.scelta ? `${h.name} è in pausa. Avevano votato tutti gli altri: il gruppo va in ${data.scelta}!`
      : data.gruppo ? `${h.name} è in pausa. Obiettivo del gruppo raggiunto: +1 chiave a chi è in gioco!`
        : pausa ? `${h.name} è in pausa` : `${h.name} è di nuovo in gioco!`);
  },
  'minigioco-prova-reset': (el) => { delete S.prove[el.dataset.gioco]; render(); },
  // Una mossa: sul server vero (gioca_minigioco) o, in debug, solo l'esito senza salvare (prova_minigioco)
  minigioco: async (el) => {
    let pesca = null;
    if (el.classList.contains('pesca-tira')) {
      clearTimeout(S.pescaT1); clearTimeout(S.pescaT2); S.pescaAttiva = false;
      const ora = performance.now();
      pesca = ora < S.pesca.da ? 'presto' : 'tardi';
      el.dataset.mossa = ora >= S.pesca.da && ora <= S.pesca.a ? 1 : 0; // vale solo in prova: nella partita vera giudica il server
    }
    const h = mioEroe(), gioco = el.dataset.gioco, prova = !!el.dataset.prova, mossa = +el.dataset.mossa;
    const box = el.closest('.minigioco');
    box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    el.classList.add('scuoti');
    const oste = MINIGIOCHI[gioco].tipo === 'oste';
    const chiamata = prova
      ? sb.rpc('prova_minigioco', { p_gioco: gioco, p_mossa: mossa, p_passi: S.prove[gioco]?.passi || 0, p_dati: S.prove[gioco]?.dati || {} })
      : sb.rpc('gioca_minigioco', { p_hero: h.id, p_gioco: gioco, p_casella: mossa });
    const [{ data, error }, strato] = await Promise.all([chiamata, oste ? lancio(2, 1100, ['base', 'viola']) : sleep(MINIGIOCHI[gioco].tipo === 'rischio' ? 350 : 700)]);
    if (error) { strato?.remove(); errore(error); return render(); }
    if (pesca) {
      const preso = prova ? mossa === 1 : data.dati?.preso;
      toast(preso ? 'Abboccato!' : pesca === 'presto' ? 'Troppo presto: il pesce scappa!' : 'Troppo tardi: il pesce è scappato!', !preso);
    }
    let id = data.id;
    if (prova) {
      id = `prova-${gioco}`;
      S.prove[gioco] = { id, gioco, casella: S.prove[gioco]?.casella ?? mossa, premio: data.premio, passi: data.passi, dati: data.dati, stato: data.fine ? 'fine' : 'in_corso', serie: 0 };
    } else await caricaDatiCampagna();
    S.rivela = id;
    if (oste) S.atterra = id;
    render();
    if (oste) { S.atterra = null; atterra(strato, document.querySelector(`.minigioco[data-gioco="oste"] .dadi.attesa`)?.closest('.minigioco')); }
    if (data.perso) toast(MINIGIOCHI[gioco].perdita, true);
    if (data.pala) toast('La pala robusta regge: primo colpo senza rischio!');
    if (data.bonus) toast(`🔥 ${data.serie} giorni di fila: +3 gemme bonus!`);
    if (data.gruppo) toast('Obiettivo del gruppo raggiunto: +1 chiave a testa!');
    if (!prova && data.premio?.tesoro) sb.functions.invoke('notifica', { body: { action: 'tesoro', campaign_id: S.c.id } }).catch((e) => console.warn('notifica non inviata', e));
    if (data.riposo) toast('Ieri hai saltato, ma il riposo settimanale ha salvato la serie!');
  },
  // Pesca: il galleggiante va sotto dopo 1,5–4,5 s e resta giù 0,7 s; il tiro conta solo in quella finestra
  // Partita vera: è il server a decidere quando abbocca e a giudicare il tiro (gioca_minigioco, casella 2 = lancio)
  'pesca-lancia': async (el) => {
    const box = el.closest('.minigioco'), lago = box.querySelector('.lago'), tira = box.querySelector('.pesca-tira');
    el.disabled = true;
    let attesa = 1500 + Math.random() * 3000, durata = 700;
    if (!tira.dataset.prova) {
      const { data, error } = await sb.rpc('gioca_minigioco', { p_hero: mioEroe().id, p_gioco: 'pesca', p_casella: 2 });
      if (error) { el.disabled = false; return errore(error); }
      attesa = data.attesa; durata = data.durata || 700; S.pescaAttiva = true;
    }
    el.hidden = true; tira.hidden = false;
    lago.classList.add('lanciato');
    const ora = performance.now();
    S.pesca = { da: ora + attesa, a: ora + attesa + durata };
    clearTimeout(S.pescaT1); clearTimeout(S.pescaT2);
    S.pescaT1 = setTimeout(() => lago.classList.add('abbocca'), attesa);
    S.pescaT2 = setTimeout(() => lago.classList.remove('abbocca'), attesa + durata);
  },
  posizione: async (el) => {
    const pos = el.dataset.pos || null;
    if (S.stradaBozza && pos) { // proposta della strada: la casella entra o esce dalla lista, gli indizi già scritti restano
      document.querySelectorAll('input[data-casella]').forEach((i) => { const o = S.stradaBozza.find((x) => x.casella === i.dataset.casella); if (o) o.indizio = i.value; });
      const b = S.stradaBozza, i = b.findIndex((o) => o.casella === pos);
      if (i >= 0) b.splice(i, 1); else if (b.length < 3) b.push({ casella: pos, indizio: '' }); else return toast('Al massimo 3 strade', true);
      return render();
    }
    if (pos === S.c.posizione || !confermato(el, pos ? `Tocca di nuovo ${pos} per spostare lì il gruppo` : 'Tocca di nuovo per togliere il segnaposto')) return;
    const { error } = await sb.from('campaigns').update({ posizione: pos }).eq('id', S.c.id);
    if (error) return errore(error);
    S.c.posizione = pos; render();
    toast(pos ? `Il gruppo ora è in ${pos}` : 'Segnaposto tolto');
  },
  'debug-dungeon': async (el) => {
    const { error } = await sb.rpc('debug_dungeon', { p_campaign: S.c.id, p_azione: el.dataset.azione });
    if (error) return errore(error);
    S.ultimaMossa = null; await caricaDatiCampagna(); render(); toast('Fatto');
  },
  dmossa: async (el) => {
    const h = mioEroe(), az = el.dataset.az, arg = el.dataset.arg ?? null;
    el.closest('.box').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const tira = az === 'agisci' || az === 'ispeziona';
    const s = S.dungeon.vista.stanze[inDungeon(h).stanza];
    const n = tira ? h[az === 'ispeziona' ? 'intuito' : arg] - inDungeon(h).malus - (s?.buio ? 1 : 0) : 0;
    const [{ data, error }, strato] = await Promise.all([sb.rpc('mossa_dungeon', { p_hero: h.id, p_azione: az, p_arg: arg }), tira ? lancio(n, 1000) : null]);
    if (error) { strato?.remove(); errore(error); await caricaDatiCampagna(); return render(); }
    S.ultimaMossa = data;
    await caricaDatiCampagna();
    if (strato) { S.atterra = 'dungeon'; render(); S.atterra = null; atterra(strato, document.querySelector('.dungeon-esito')); }
    else render();
    document.querySelector('.dungeon-esito')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (data.vittoria) toast('Boss sconfitto! Il bottino è già nella scheda');
    else if (data.svenuto) toast('Sei svenuto: domani ti risvegli all\'ingresso', true);
  },
  'genera-dungeon': () => { S.dungeonBozza = G.generaDungeon(); render(); },
  // editor dei dungeon
  'ed-nuovo': (el) => { if (S.ded?.modificato && !confermato(el, 'Hai una bozza non salvata: tocca di nuovo per ricominciare')) return; apriEditor(G.nuovoDungeon()); },
  'ed-da-bozza': () => apriEditor(S.dungeonBozza),
  'ed-modifica': (el) => { const x = S.libreriaDungeon.find((d) => d.id === el.dataset.id); if (x) apriEditor(x.def, x.id); },
  'ed-copia': async (el) => {
    const { data, error } = await sb.rpc('copia_dungeon_pronto', { p_cod: el.dataset.cod });
    if (error) throw error;
    apriEditor({ ...data, nome: `${data.nome} (copia)` });
  },
  'ed-esci': (el) => { if (S.ded?.modificato && !confermato(el, 'Modifiche non salvate: tocca di nuovo per uscire senza salvare')) return; esciEditor(); },
  'ed-salva': async () => {
    const def = G.pulisciDungeon(S.ded.def);
    const riga = { nome: def.nome || 'Senza nome', def, updated_at: new Date().toISOString() };
    const q = S.ded.id ? sb.from('dungeoni_master').update(riga).eq('id', S.ded.id) : sb.from('dungeoni_master').insert(riga);
    const { data, error } = await q.select('id, nome, def, updated_at').single();
    if (error) throw error;
    S.ded.id = data.id; S.ded.modificato = false; salvaEditorLocale();
    S.libreriaDungeon = [data, ...S.libreriaDungeon.filter((x) => x.id !== data.id)];
    render(); toast(`${data.nome}: salvato nella libreria`);
  },
  'ed-apri': async (el) => {
    const def = G.pulisciDungeon(S.ded.def), { errori } = G.controllaDungeon(def);
    if (errori.length) return toast(errori[0], true);
    if (dungeonAperto() && !confermato(el, `${S.dungeon.nome} è ancora aperto: tocca di nuovo per chiuderlo e aprire questo`)) return;
    const giorni = +document.getElementById('ed-giorni').value;
    const { error } = await sb.rpc('apri_dungeon', { p_campaign: S.c.id, p_cod: null, p_def: def, p_giorni: giorni });
    if (error) throw error;
    await caricaDatiCampagna();
    toast(`${S.dungeon.nome}: aperto fino al ${dataBreve(S.dungeon.chiude)}`);
    avvisaGruppo('dungeon');
    esciEditor('dungeon'); // la versione aperta vive nella campagna; la libreria resta com'era
  },
  'ed-elimina': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per eliminare il dungeon dalla libreria')) return;
    const { error } = await sb.from('dungeoni_master').delete().eq('id', S.ded.id);
    if (error) throw error;
    S.libreriaDungeon = S.libreriaDungeon.filter((x) => x.id !== S.ded.id);
    toast('Eliminato dalla libreria'); esciEditor();
  },
  ...Object.fromEntries(['ed-cella', 'ed-porta', 'ed-chiudi', 'ed-ingresso', 'ed-mostro-piu', 'ed-mostro-via', 'ed-porta-via', 'ed-stanza-via'].map((a) => [a, (el) => {
    if (a === 'ed-stanza-via' && !confermato(el, 'Tocca di nuovo per eliminare la stanza')) return;
    const msg = E.tocca(S.ded, a, el);
    if (msg) toast(msg, true);
    salvaEditorLocale(); render();
  }])),
  'chiudi-dungeon': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per chiudere il dungeon')) return;
    const { error } = await sb.rpc('chiudi_dungeon', { p_campaign: S.c.id });
    if (error) return errore(error);
    await caricaDatiCampagna(); render(); toast('Dungeon chiuso');
  },
  'debug-gruppo': async (el) => {
    const { data, error } = await sb.rpc('debug_gruppo', { p_campaign: S.c.id, p_azione: el.dataset.azione });
    if (error) return errore(error);
    await caricaDatiCampagna(); render();
    toast(data.scelta ? `Il gruppo va in ${data.scelta}` : 'Fatto');
  },
  'strada-bozza': () => { S.stradaBozza = []; render(); document.querySelector('.mappa')?.scrollIntoView({ behavior: 'smooth' }); },
  'strada-annulla': () => { S.stradaBozza = null; render(); },
  'vota-strada': async (el) => {
    el.closest('.box').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const { data, error } = await sb.rpc('vota_strada', { p_strada: S.strada.id, p_hero: mioEroe().id, p_casella: el.dataset.casella });
    if (error) { errore(error); return render(); }
    await caricaDatiCampagna(); render();
    toast(data.scelta ? `Hanno votato tutti: il gruppo va in ${data.scelta}!` : `Voto registrato (${data.voti}/${data.eroi})`);
  },
  'chiudi-strada': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per chiudere il voto e spostare il gruppo')) return;
    const { data, error } = await sb.rpc('chiudi_strada', { p_strada: S.strada.id });
    if (error) return errore(error);
    await caricaDatiCampagna(); render(); toast(`Il gruppo va in ${data}`);
  },
  compra: async (el) => {
    const h = mioEroe(), a = el.dataset.articolo, x = voce(a);
    if (!confermato(el, `Tocca di nuovo per comprare ${x.nome.toLowerCase()} a ${x.oggi} gemme`)) return;
    el.disabled = true;
    const { data, error } = await sb.rpc('compra', { p_hero: h.id, p_articolo: a, p_quanti: 1 });
    if (error) errore(error);
    else toast(data.dove === 'bottiglia' ? `${x.nome} nella bottiglia! −${data.speso} gemme` : data.dove === 'subito' ? `${x.nome} usata subito! −${data.speso} gemme`
      : data.dove === 'segni' ? `${x.nome}: la trovi tra i tuoi segni. −${data.speso} gemme` : `Comprato: ${x.nome}! −${data.speso} gemme`);
    await caricaDatiCampagna(); render();
  },
  saldi: async (el) => {
    if (!confermato(el, 'Tocca di nuovo: oggi tutto a metà prezzo, con notifica ai giocatori')) return;
    const { error } = await sb.rpc('saldi_bottega', { p_campaign: S.c.id });
    if (error) return errore(error);
    await caricaDatiCampagna(); render(); toast('Saldi lanciati per oggi!');
    avvisaGruppo('saldi');
  },
  'aggiungi-articolo': async (el) => {
    const A = S.articolo, effetti = oggettoEffetti(A.effetti);
    if (!A.nome.trim()) return toast('Dai un nome all\'articolo', true);
    if (!Object.keys(effetti).length) return toast('Scegli cosa riceve chi lo compra', true);
    el.disabled = true;
    const { error } = await sb.rpc('aggiungi_articolo', { p_campaign: S.c.id, p_nome: A.nome.trim(), p_prezzo: parseInt(A.prezzo, 10) || 0, p_effetti: effetti, p_pezzi: parseInt(A.pezzi, 10) || null });
    if (error) { el.disabled = false; return errore(error); }
    S.articolo = nuovoArticolo();
    await caricaDatiCampagna(); render(); toast(`${A.nome.trim()} è in vendita`);
  },
  'togli-articolo': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per togliere l\'articolo')) return;
    const { error } = await sb.rpc('togli_articolo', { p_campaign: S.c.id, p_cod: el.dataset.cod });
    if (error) return errore(error);
    await caricaDatiCampagna(); render();
  },
  // il collezionista: 5 curiosità scelte nell'album per un contenitore
  'consegna-curiosita': async (el) => {
    const h = mioEroe(), scelte = [...document.querySelectorAll('input[data-curiosita]:checked')].map((i) => i.value);
    const lista = h.curiosita.length === 5 ? h.curiosita : scelte;
    if (lista.length !== 5) return toast(`Scegli 5 curiosità (ne hai segnate ${lista.length})`, true);
    const cosa = el.dataset.premio === 'cuori' ? 'un contenitore di cuori' : 'un contenitore di energie';
    if (!confermato(el, `Tocca di nuovo: consegni ${lista.join(', ')} per ${cosa}`)) return;
    el.disabled = true;
    const { error } = await sb.rpc('consegna_curiosita', { p_hero: h.id, p_curiosita: lista, p_premio: el.dataset.premio });
    if (error) { el.disabled = false; return errore(error); }
    await caricaDatiCampagna(); render(); toast(`Il collezionista ti dà ${cosa}!`);
  },
  vendi: async (el) => {
    const h = mioEroe(), cosa = el.dataset.cosa;
    if (!confermato(el, `Tocca di nuovo per vendere ${D.LISTINO[cosa]?.nome.toLowerCase() || cosa}`)) return;
    el.disabled = true;
    const { data, error } = await sb.rpc('vendi', { p_hero: h.id, p_cosa: cosa });
    if (error) errore(error); else toast(`Venduto! +${data.guadagno} gemme`);
    await caricaDatiCampagna(); render();
  },
  // bottiglia piena nella scheda: si usa e torna vuota (la vespa e la fatina contano in sessione)
  'usa-bottiglia': (el) => {
    const h = eroeDi(el.dataset.h), i = +el.dataset.i, nome = h.oggetti[i]?.slice(11);
    const x = Object.values(D.LISTINO).find((v) => v.nome === nome);
    if (!x) return;
    const e = x.effetti || {}, oggetti = h.oggetti.map((o, j) => (j === i ? 'Bottiglia vuota' : o));
    aggiornaEroe(h.id, { oggetti, cuori: e.cuori ? h.cuori_max : h.cuori, energie: e.energie ? h.energie_max : h.energie });
    toast(e.cuori || e.energie ? `${x.nome}: ${[e.cuori && 'cuori', e.energie && 'energie'].filter(Boolean).join(' ed ')} al massimo!` : `${x.nome} liberata!`);
  },
  'chiudi-bottega': async (el) => {
    if (!confermato(el, 'Tocca di nuovo per chiudere la bottega')) return;
    const { error } = await sb.rpc('chiudi_bottega', { p_campaign: S.c.id });
    if (error) return errore(error);
    await caricaDatiCampagna(); render(); toast('Bottega chiusa');
  },
  attacca: async (el) => {
    const h = mioEroe(), attr = el.dataset.attr;
    el.closest('.box').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const [{ data, error }, strato] = await Promise.all([sb.rpc('attacca_bestia', { p_hero: h.id, p_attributo: attr }), lancio(Math.max(1, h[attr]), 1100)]);
    if (error) { strato.remove(); errore(error); await caricaDatiCampagna(); return render(); }
    await caricaDatiCampagna();
    S.atterra = 'bestia'; render(); S.atterra = null;
    atterra(strato, document.querySelector('.bestia')).then(() => document.querySelector('.ritratto-box')?.classList.add('colpita'));
    if (data.doppio) toast('Punto debole! Danno raddoppiato');
    if (data.sconfitta) {
      toast('Bestia abbattuta! +10 gemme e +1 chiave per te');
      sb.functions.invoke('notifica', { body: { action: 'bestia_abbattuta', bestia_id: S.bestia.id } }).catch((e) => console.warn('notifica non inviata', e));
    }
    else if (data.scudo) toast('+1 scudo per il gruppo');
  },
  'elimina-campagna': async (el) => {
    const nome = S.c.name;
    const scritto = prompt(`Eliminare per sempre la campagna con tutti gli eroi e le avventure?\nPer confermare scrivi il nome della campagna: ${nome}`);
    if (scritto == null) return;
    if (scritto.trim() !== nome.trim()) return toast('Il nome non corrisponde: campagna non eliminata.', true);
    el.disabled = true;
    const { data, error } = await sb.from('campaigns').delete().eq('id', S.c.id).select('id');
    if (error || !data?.length) { el.disabled = false; return error ? errore(error) : toast('Non è stato possibile eliminarla.', true); }
    toast(`Campagna "${nome}" eliminata.`);
    await caricaCampagne();
    vai('#/');
  },
  condividi: async () => {
    const testo = `Unisciti alla mia campagna su Always On Cerulea! Apri ${location.origin}, crea un account e usa il codice ${S.c.join_code}`;
    if (navigator.share) { try { await navigator.share({ text: testo }); } catch {} }
    else { await navigator.clipboard.writeText(testo); toast('Invito copiato!'); }
  },
  'attiva-notifiche': () => attivaNotifiche(),
  'prova-notifica': async () => {
    const { data, error } = await sb.functions.invoke('notifica', { body: { action: 'prova' } });
    if (error) return errore(error);
    toast(data.inviate ? 'Notifica inviata, controlla!' : 'Nessun dispositivo registrato: premi prima "Attiva".', !data.inviate);
  },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  ev.preventDefault();
  Promise.resolve(azioni[el.dataset.act]?.(el)).catch(errore);
});

// ---------- form ----------
const forms = {
  auth: async (f) => {
    // Supabase vuole un'email: l'username diventa un indirizzo finto a cui non mandiamo mai nulla
    const email = `${f.username.value.trim().toLowerCase()}@always-on-cerulea.app`, password = f.password.value;
    if (S.authMode === 'registrati') {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: f.nome.value.trim() } } });
      if (error) throw error;
      if (!data.session) toast('Account creato ma non attivo: in Supabase va disattivata la conferma email.', true);
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  },
  // controlla il codice prima di far costruire l'eroe
  unisciti: async (f) => {
    const codice = f.codice.value.trim().toUpperCase();
    const { data: nome, error } = await sb.rpc('controlla_codice', { p_code: codice });
    if (error) throw error;
    if (!nome) return toast('Nessuna campagna con questo codice: ricontrollalo col master', true);
    S.nomeCampagna = nome;
    vai('#/eroe/' + encodeURIComponent(codice));
  },
  'crea-campagna': async (f) => {
    const { data, error } = await sb.from('campaigns').insert({ name: f.nome.value.trim(), master_id: S.user.id }).select().single();
    if (error) throw error;
    vai(`#/c/${data.id}/opzioni`);
  },
  'crea-eroe': async (f) => {
    const vals = [+f.forza.value, +f.coraggio.value, +f.intuito.value];
    if (vals.slice().sort().join() !== '1,2,3') return toast('Distribuisci 3, 2 e 1 (una volta ciascuno)', true);
    const st = D.STIRPI[f.stirpe.value];
    const { error } = await sb.rpc('unisciti_campagna', {
      p_code: f.codice.value, p_nome: f.nome.value.trim(), p_stirpe: f.stirpe.value,
      p_forza: vals[0] + (st.mod.forza || 0), p_coraggio: vals[1] + (st.mod.coraggio || 0), p_intuito: vals[2],
      p_oggetti: [st.arma, f.oggetto.value], p_aspetto: aspettoDa(f),
    });
    if (error) throw error;
    await caricaCampagne();
    const c = S.campagne.find((x) => x.join_code === f.codice.value.toUpperCase());
    S.benvenuto = f.nome.value.trim();
    vai(c ? `#/c/${c.id}/avventure` : '#/');
  },
  'aggiungi-oggetto': (f) => { const h = eroeDi(f.dataset.h), o = f.o.value.trim(); if (o) aggiornaEroe(h.id, { oggetti: [...h.oggetti, o] }); },
  'aggiungi-segno': (f) => { const h = eroeDi(f.dataset.h), o = f.o.value.trim(); if (o) aggiornaEroe(h.id, { segni: [...h.segni, o] }); },
  strada: async (f) => {
    const opzioni = [...f.querySelectorAll('input[data-casella]')].map((i) => ({ casella: i.dataset.casella, indizio: i.value.trim() }));
    const { error } = await sb.rpc('proponi_strada', { p_campaign: S.c.id, p_opzioni: opzioni });
    if (error) throw error;
    S.stradaBozza = null; await caricaDatiCampagna(); render(); toast('Votazione aperta');
    avvisaGruppo('strada');
  },
  bestia: async (f) => {
    const nome = f.nome.value.trim(), pv = +f.pv.value;
    if (bestiaViva() && !confirm(`${S.bestia.nome} fuggirà e arriverà ${nome}. Continuare?`)) return;
    const { error } = await sb.rpc('evoca_bestia', { p_campaign: S.c.id, p_nome: nome, p_pv: pv });
    if (error) throw error;
    await caricaDatiCampagna(); render(); toast(`${nome} è comparsa!`);
    avvisaGruppo('bestia');
  },
  sessione: async (f) => {
    const quando = D.romaInIso(f.quando.value), nota = f.nota.value.trim();
    const spostata = !S.sessione || Date.parse(S.sessione.quando) !== Date.parse(quando);
    const { error } = await sb.rpc('fissa_sessione', { p_campaign: S.c.id, p_quando: quando, p_nota: nota });
    if (error) throw error;
    S.sessioneBozza = null; await caricaDatiCampagna(); render(); toast(`Si gioca ${dataSessione(quando)}`);
    if (spostata) avvisaGruppo('sessione');
  },
  bottega: async (f) => {
    const tipo = f.tipo.value, giorni = +f.giorni.value;
    const { data, error } = await sb.rpc('apri_bottega', { p_campaign: S.c.id, p_tipo: tipo, p_giorni: giorni });
    if (error) throw error;
    await caricaDatiCampagna(); render(); toast(`${D.BOTTEGHE[tipo].nome}: aperta fino al ${dataBreve(data)}`);
    avvisaGruppo('bottega');
  },
  dungeon: async (f) => {
    const cod = f.cod.value, giorni = +f.giorni.value;
    if (cod === 'casuale' && !S.dungeonBozza) throw new Error('Prima genera un dungeon');
    const { error } = await sb.rpc('apri_dungeon', { p_campaign: S.c.id, p_cod: cod === 'casuale' ? null : cod,
      p_def: cod === 'casuale' ? S.dungeonBozza : null, p_giorni: giorni });
    if (error) throw error;
    S.dungeonBozza = null;
    await caricaDatiCampagna(); render(); toast(`${S.dungeon.nome}: aperto fino al ${dataBreve(S.dungeon.chiude)}`);
    avvisaGruppo('dungeon');
  },
  tesoro: async (f) => {
    const riga = { campaign_id: S.c.id, casella: f.casella.value.trim().toUpperCase(), descrizione: f.descrizione.value.trim(), gemme: +f.gemme.value || 0, trovato_da: null, trovato_il: null, avvisato: false };
    const { error } = await sb.from('tesori').upsert(riga);
    if (error) throw error;
    S.tesoro = riga; toast(`Tesoro nascosto in ${riga.casella}`); render();
  },
  profilo: async (f) => {
    const { error } = await sb.from('profiles').update({ display_name: f.nome.value.trim() }).eq('id', S.user.id);
    if (error) throw error;
    S.profile.display_name = f.nome.value.trim(); toast('Salvato');
  },
};
document.addEventListener('submit', (ev) => {
  const f = ev.target.closest('[data-form]');
  if (!f) return;
  ev.preventDefault();
  const btn = f.querySelector('[type=submit]');
  if (btn) btn.disabled = true;
  Promise.resolve(forms[f.dataset.form]?.(f)).catch(errore).finally(() => { if (btn) btn.disabled = false; });
});

// ---------- avvio ----------
async function apriDaNotifica() {
  const id = new URLSearchParams(location.search).get('evento');
  if (!id || !S.user) return false;
  const { data } = await sb.from('events').select('campaign_id, campaigns(master_id)').eq('id', id).maybeSingle();
  if (!data) return false;
  history.replaceState(null, '', `${location.pathname}${location.search}#/c/${data.campaign_id}/${data.campaigns?.master_id === S.user.id ? 'eventi' : 'avventure'}`);
  return true;
}

// Nota: niente chiamate Supabase "await" direttamente nel callback (rischio di blocco), le rimandiamo.
sb.auth.onAuthStateChange((evento, session) => {
  const prima = S.user?.id;
  S.user = session?.user || null;
  setTimeout(async () => {
    if (S.user && prima !== S.user.id) {
      await caricaProfilo();
      await apriDaNotifica();
      await route();
      setTimeout(() => document.querySelector('.evidenza[id^="ev-"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
    } else if (!S.user) {
      chiudiCampagna(); S.campagne = []; render();
    }
  }, 0);
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW', e));
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && S.c) { await caricaDatiCampagna(); ridisegnaSeLibero(); }
});
