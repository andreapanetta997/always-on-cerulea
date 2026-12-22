// Editor dei dungeon per il master: griglia 8×8 dove si tocca una casella per aggiungere una stanza,
// lo spazio tra due stanze per cambiare la porta, una stanza per modificarla nel pannello sotto.
// Tutto lavora su ed.def, nello stesso formato che apri_dungeon riceve (vedi supabase/migrations/20261223_dungeon.sql).
import * as G from './dungeon.js';
import { ic, spriteMostro } from './sprite.js';
import { mappaIllustrata, stanzaIllustrata, vistaDaDef } from './stanze.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ATTR = { forza: 'Forza', coraggio: 'Coraggio', intuito: 'Intuito' };
const NOMI_PORTA = { aperta: 'Aperta', chiave: 'A chiave', crepata: 'Muro crepato', sbarrata: 'Sbarrata', boss: 'Porta del boss' };
const SIGLA_PORTA = { aperta: '', chiave: 'C', crepata: '≈', sbarrata: '#', boss: 'B' };

const portaTra = (def, a, b) => def.porte.findIndex((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
const stanzaIn = (def, x, y) => Object.keys(def.stanze).find((k) => def.stanze[k].x === x && def.stanze[k].y === y);
const opzioni = (lista, scelto) => lista.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(scelto) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const campo = (etichetta, html) => `<label class="ed-campo"><span class="small">${etichetta}</span>${html}</label>`;
const spunta = (path, on, testo) => `<label class="ed-spunta"><input type="checkbox" data-ed="${path}" data-tipo="bool" ${on ? 'checked' : ''}> ${testo}</label>`;

// ---------- griglia ----------
function griglia(ed) {
  const d = ed.def, L = G.LATO_EDITOR, celle = [];
  for (let gy = 0; gy < 2 * L - 1; gy++) {
    for (let gx = 0; gx < 2 * L - 1; gx++) {
      const stanza = gx % 2 === 0 && gy % 2 === 0, x = gx >> 1, y = gy >> 1;
      if (stanza) {
        const k = stanzaIn(d, x, y), s = d.stanze[k];
        if (!k) { celle.push(`<button class="ed-vuota" data-act="ed-cella" data-x="${x}" data-y="${y}" aria-label="Aggiungi una stanza in ${x + 1},${y + 1}"></button>`); continue; }
        const segni = [k === d.ingresso ? '⌂' : '', s.sfida?.tipo === 'boss' ? ic('fiamma') : s.sfida?.tipo === 'mostri' ? ic('croce') : s.sfida?.tipo === 'enigma' ? ic('scintilla') : '', s.forziere ? ic('scrigno') : ''].join('');
        celle.push(`<button class="ed-stanza ${ed.sel === k ? 'sel' : ''} ${s.buio ? 'buia' : ''}" data-act="ed-cella" data-x="${x}" data-y="${y}" aria-label="Stanza ${k}: ${esc(s.nome)}"><b>${k}</b><span>${segni}</span></button>`);
        continue;
      }
      if (gx % 2 === 1 && gy % 2 === 1) { celle.push('<i></i>'); continue; }
      // spazio tra due caselle: porta (solo se ci sono entrambe le stanze)
      const [ax, ay, bx, by] = gx % 2 ? [x, y, x + 1, y] : [x, y, x, y + 1];
      const a = stanzaIn(d, ax, ay), b = stanzaIn(d, bx, by);
      if (!a || !b) { celle.push('<i></i>'); continue; }
      const i = portaTra(d, a, b), p = d.porte[i];
      celle.push(`<button class="ed-porta ${gx % 2 ? 'o' : 'v'} ${p ? p.tipo : 'muro'} ${p?.nascosta ? 'nascosta' : ''}" data-act="ed-porta" data-a="${a}" data-b="${b}" aria-label="${p ? `Porta ${a}–${b}: ${NOMI_PORTA[p.tipo]}` : `Muro tra ${a} e ${b}: tocca per aprire una porta`}">${p ? SIGLA_PORTA[p.tipo] : ''}</button>`);
    }
  }
  return `<div class="ed-griglia" style="--lato:${L}">${celle.join('')}</div>
    <p class="small muted">Tocca una casella vuota per aggiungere una stanza, lo spazio tra due stanze per cambiare la porta (muro → aperta → a chiave → muro crepato → sbarrata → porta del boss), una stanza per modificarla. ⌂ è l'ingresso.</p>`;
}

// dopo aver cambiato un testo si rifanno solo i disegni: ridisegnare tutto farebbe perdere il tocco sul tasto premuto
export function aggiornaDisegni(ed) {
  const v = vistaDaDef(ed.def), stanza = document.getElementById('ed-disegno'), mappa = document.querySelector('#ed-anteprima > div');
  if (stanza && ed.sel) stanza.innerHTML = stanzaIllustrata(v, ed.sel);
  if (mappa) mappa.innerHTML = mappaIllustrata(v);
}

// ---------- pannello della stanza scelta ----------
function pannelloStanza(ed) {
  const d = ed.def, k = ed.sel, s = d.stanze[k];
  if (!s) return '';
  const P = `stanze.${k}`, f = s.sfida, fz = s.forziere;
  const tipoPremio = fz ? Object.keys(fz.premio)[0] : '';
  const sfidaHtml = !f ? '' : f.tipo === 'mostri' ? `
      ${campo('Cosa succede (facoltativo)', `<input data-ed="${P}.sfida.testo" maxlength="120" value="${esc(f.testo)}" placeholder="Due goblin attaccano appena entri.">`)}
      ${f.mostri.map((m, i) => `<div class="ed-mostro">${spriteMostro(m.nome, 28)}
        <input data-ed="${P}.sfida.mostri.${i}.nome" maxlength="30" value="${esc(m.nome)}" list="ed-catalogo" aria-label="Nome del mostro ${i + 1}">
        <select data-ed="${P}.sfida.mostri.${i}.cuori" data-tipo="num" aria-label="Cuori">${opzioni([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, `${n} ♥`]), m.cuori)}</select>
        <button class="mini secondario" data-act="ed-mostro-via" data-i="${i}" aria-label="Togli questo mostro">✕</button></div>`).join('')}
      ${f.mostri.length < 6 ? `<button class="mini secondario" data-act="ed-mostro-piu">+ Aggiungi un mostro</button>` : ''}
      ${spunta(`${P}.sfida.chiave`, f.chiave, "L'ultimo mostro lascia cadere una chiave")}`
    : f.tipo === 'enigma' ? `
      ${campo('Cosa bisogna fare', `<input data-ed="${P}.sfida.testo" maxlength="120" value="${esc(f.testo)}" placeholder="Accendi tutti i bracieri.">`)}
      <div class="ed-riga">${Object.entries(ATTR).map(([a, t]) => `<label class="ed-spunta"><input type="checkbox" data-act-ed="attributo" data-a="${a}" ${f.attributi.includes(a) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      ${campo('Riuscite da sommare (tutti gli eroi insieme)', `<select data-ed="${P}.sfida.serve" data-tipo="num">${opzioni([1, 2, 3, 4, 5, 6].map((n) => [n, n]), f.serve)}</select>`)}
      ${spunta(`${P}.sfida.pericolosa`, f.pericolosa, 'Pericoloso: con 1–3 si perde un cuore')}
      ${spunta(`${P}.sfida.azzera`, f.azzera, 'Un fallimento riporta il conto a zero')}
      ${spunta(`${P}.sfida.bomba`, f.bomba, 'Una bomba lo risolve subito')}`
    : '<p class="small">I dettagli del boss sono più sotto, nella sezione Boss.</p>';
  const premioHtml = !fz ? '' : `
      ${tipoPremio === 'gemme' ? campo('Quante gemme', `<input type="number" min="1" max="99" data-ed="${P}.forziere.premio.gemme" data-tipo="num" value="${fz.premio.gemme}">`) : ''}
      ${tipoPremio === 'oggetto' ? campo('Quale oggetto', `<select data-ed="${P}.forziere.premio.oggetto">${opzioni([['', '— scegli —'], ...G.OGGETTI.map((o) => [o, o])], fz.premio.oggetto)}</select>`) : ''}
      ${spunta(`${P}.forziere.dopo`, fz.dopo, 'Si apre solo dopo aver superato la sfida della stanza')}`;
  const porte = d.porte.map((p, i) => ({ ...p, i })).filter((p) => p.a === k || p.b === k);
  const conSfida = Object.entries(d.stanze).filter(([, x]) => x.sfida && x.sfida.tipo !== 'boss');
  const porteHtml = porte.map((p) => {
    const altra = p.a === k ? p.b : p.a;
    return `<div class="ed-portariga"><b>${G.direzione(s, d.stanze[altra])} → ${altra}</b>
      <select data-ed="porte.${p.i}.tipo" aria-label="Tipo di porta">${opzioni(G.TIPI_PORTA.map((t) => [t, NOMI_PORTA[t]]), p.tipo)}</select>
      ${spunta(`porte.${p.i}.nascosta`, p.nascosta, 'nascosta')}
      ${p.tipo === 'sbarrata' ? campo('Si apre superando la sfida di', `<select data-ed="porte.${p.i}.apre">${opzioni([['', '— scegli —'], ...conSfida.map(([c, x]) => [c, `${c} · ${x.nome}`])], p.apre)}</select>`) : ''}
      <button class="mini secondario" data-act="ed-porta-via" data-i="${p.i}" aria-label="Togli la porta">✕</button></div>`;
  }).join('');
  return `<div class="box pergamena ed-pannello">
    <div class="row spread"><h3 style="margin:0">Stanza ${k}</h3><button class="mini secondario" data-act="ed-chiudi" aria-label="Chiudi il pannello">Fatto</button></div>
    <div id="ed-disegno">${stanzaIllustrata(vistaDaDef(d), k)}</div>
    <p class="small muted">Il disegno nasce dalle parole della descrizione: prova con statue, bracieri, colonne, fossa, tappeto, libreria, fontana…</p>
    ${campo('Nome', `<input data-ed="${P}.nome" maxlength="40" value="${esc(s.nome)}">`)}
    ${campo('Cosa si vede (una riga per punto, massimo 6)', `<textarea data-ed="${P}.punti" data-tipo="righe" rows="3" maxlength="600">${esc((s.punti || []).join('\n'))}</textarea>`)}
    <div class="ed-riga">
      ${k === d.ingresso ? '<span class="chip">⌂ Ingresso</span>' : `<button class="mini secondario" data-act="ed-ingresso">Fanne l'ingresso</button>`}
      ${spunta(`${P}.buio`, s.buio, 'Buia (−1 dado)')}
      ${campo('Vasi', `<select data-ed="${P}.vasi" data-tipo="num">${opzioni([0, 1, 2, 3, 4, 5, 6].map((n) => [n, n]), s.vasi || 0)}</select>`)}
    </div>
    <h4>Sfida</h4>
    <select data-act-ed="sfida" aria-label="Sfida della stanza">${opzioni([['', 'Nessuna'], ['mostri', 'Mostri'], ['enigma', 'Enigma'], ['boss', 'Boss']], f?.tipo || '')}</select>
    ${sfidaHtml}
    <h4>Forziere</h4>
    <select data-act-ed="forziere" aria-label="Premio del forziere">${opzioni([['', 'Nessun forziere'], ...Object.entries(G.PREMI)], tipoPremio)}</select>
    ${premioHtml}
    <h4>Porte</h4>
    ${porteHtml || '<p class="small muted">Nessuna porta: tocca lo spazio tra questa stanza e una vicina.</p>'}
    <button class="secondario full" data-act="ed-stanza-via">Elimina la stanza ${k}</button>
  </div>`;
}

function pannelloBoss(ed) {
  const d = ed.def, b = d.boss;
  if (!b || !Object.values(d.stanze).some((s) => s.sfida?.tipo === 'boss')) return '';
  const ha = (t) => b.azioni.some((a) => a.tipo === t);
  return `<div class="box pergamena"><h3 style="margin-top:0">${ic('fiamma')} Boss</h3>
    <div class="ed-boss">${spriteMostro(b.nome, 72)}<div class="stack" style="flex:1">
      ${campo('Nome', `<input data-ed="boss.nome" maxlength="40" value="${esc(b.nome)}" list="ed-catalogo-boss">`)}
      ${campo('Cuori', `<select data-ed="boss.cuori" data-tipo="num">${opzioni(Array.from({ length: 20 }, (_, i) => [i + 1, i + 1]), b.cuori)}</select>`)}</div></div>
    ${campo('Descrizione', `<input data-ed="boss.testo" maxlength="160" value="${esc(b.testo)}" placeholder="Il signore di questo dungeon.">`)}
    ${campo('Debolezza (l\'oggetto che lo stordisce)', `<select data-ed="boss.debolezza">${opzioni([['', 'Nessuna'], ...G.OGGETTI.map((o) => [o, o])], b.debolezza)}</select>`)}
    <p class="small">Dopo ogni attacco il boss risponde con una di queste mosse, a caso:</p>
    ${Object.keys(G.AZIONI_BOSS).map((t) => `<div class="ed-azione"><label class="ed-spunta"><input type="checkbox" data-act-ed="azione" data-t="${t}" ${ha(t) ? 'checked' : ''}> <b>${{ colpo: 'Colpo', polvere: 'Stordisce', vola: 'Vola', cura: 'Si cura' }[t]}</b></label>
      ${ha(t) ? `<input data-act-ed="azione-testo" data-t="${t}" maxlength="120" value="${esc(b.azioni.find((a) => a.tipo === t).testo)}">` : ''}</div>`).join('')}
  </div>`;
}

export function vistaEditor(ed) {
  const d = ed.def, { errori, avvisi } = G.controllaDungeon(d);
  return `<div class="box pergamena">
    <div class="row spread"><h2 style="margin:0">Editor dei dungeon</h2><button class="mini secondario" data-act="ed-esci">Esci</button></div>
    ${campo('Nome del dungeon', `<input data-ed="nome" maxlength="60" value="${esc(d.nome)}">`)}
    ${campo('Introduzione (la vedono tutti)', `<textarea data-ed="intro" rows="2" maxlength="400">${esc(d.intro)}</textarea>`)}
    ${campo('Oggetto speciale del dungeon', `<select data-ed="oggetto">${opzioni(G.OGGETTI.map((o) => [o, o]), d.oggetto)}</select>`)}
    <p class="small muted">${Object.keys(d.stanze).length}/${G.MAX_STANZE} stanze${ed.id ? ' · nella tua libreria' : ' · non ancora salvato'}${ed.modificato ? ' · modifiche da salvare' : ''}</p>
  </div>
  <div class="box pergamena">${griglia(ed)}</div>
  <details class="box pergamena" id="ed-anteprima" ${document.getElementById('ed-anteprima')?.open ? 'open' : ''}><summary class="small">Anteprima della mappa illustrata</summary><div>${mappaIllustrata(vistaDaDef(d))}</div></details>
  ${pannelloStanza(ed)}
  ${pannelloBoss(ed)}
  <div class="box pergamena">
    ${errori.length ? `<h3 style="margin-top:0">Da sistemare prima di aprirlo</h3><ul class="small ed-errori">${errori.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '<p class="verdetto successo" style="margin-top:0">Pronto da aprire!</p>'}
    ${avvisi.length ? `<details ${errori.length ? '' : 'open'}><summary class="small">Consigli (${avvisi.length})</summary><ul class="small">${avvisi.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}
    <div class="stack">
      <button data-act="ed-salva">${ed.id ? 'Salva le modifiche' : 'Salva nella libreria'}</button>
      <div class="row"><label for="ed-giorni" class="small">Aperto per</label><select id="ed-giorni"><option value="7">7 giorni</option><option value="14">14 giorni</option></select>
        <button data-act="ed-apri" ${errori.length ? 'disabled' : ''}>Apri nella campagna</button></div>
      ${ed.id ? '<button class="secondario" data-act="ed-elimina">Elimina dalla libreria</button>' : ''}
    </div>
  </div>
  <datalist id="ed-catalogo">${G.MOSTRI.map(([n]) => `<option value="${n}">`).join('')}</datalist>
  <datalist id="ed-catalogo-boss">${G.CREATURE_BOSS.map((n) => `<option value="${n}">`).join('')}</datalist>`;
}

// ---------- modifiche ----------
function scrivi(def, path, valore) {
  const parti = path.split('.');
  let o = def;
  for (const p of parti.slice(0, -1)) o = o[p];
  const k = parti[parti.length - 1];
  if (valore === undefined || valore === '' && k !== 'nome') delete o[k]; else o[k] = valore;
}

// un campo con data-ed o data-act-ed è cambiato: aggiorna ed.def. Torna true se va ridisegnato.
export function cambia(ed, el) {
  const d = ed.def, k = ed.sel, s = d.stanze[k];
  ed.modificato = true;
  if (el.dataset.ed) {
    const t = el.dataset.tipo;
    const v = t === 'bool' ? el.checked || undefined : t === 'num' ? +el.value : t === 'righe' ? el.value.split('\n').slice(0, 6) : el.value;
    scrivi(d, el.dataset.ed, v);
    // il nome di un mostro del catalogo porta con sé i suoi cuori
    const m = el.dataset.ed.match(/^stanze\.(\w)\.sfida\.mostri\.(\d+)\.nome$/);
    const cat = m && G.MOSTRI.find(([n]) => n.toLowerCase() === el.value.trim().toLowerCase());
    if (cat) d.stanze[m[1]].sfida.mostri[+m[2]].cuori = cat[2];
    if (el.dataset.ed.endsWith('.tipo') && el.dataset.ed.startsWith('porte.')) {
      const p = d.porte[+el.dataset.ed.split('.')[1]];
      if (p.tipo !== 'sbarrata') delete p.apre;
    }
    return !['nome', 'intro', 'testo', 'punti'].some((x) => el.dataset.ed.endsWith(x)) || el.dataset.ed === 'boss.nome' || /mostri\.\d+\.nome$/.test(el.dataset.ed);
  }
  const a = el.dataset.actEd;
  if (a === 'sfida') {
    if (!el.value) delete s.sfida;
    else if (el.value === 'mostri') s.sfida = { tipo: 'mostri', testo: '', mostri: [{ nome: 'Goblin', cuori: 2 }] };
    else if (el.value === 'enigma') s.sfida = { tipo: 'enigma', testo: '', attributi: ['intuito'], serve: 2 };
    else {
      // una sola stanza del boss: la vecchia torna senza sfida
      for (const x of Object.values(d.stanze)) if (x.sfida?.tipo === 'boss') delete x.sfida;
      s.sfida = { tipo: 'boss' };
      d.boss ||= G.bossPredefinito(d.oggetto);
    }
    d.porte.filter((p) => p.apre === k && (!s.sfida || s.sfida.tipo === 'boss')).forEach((p) => delete p.apre);
  } else if (a === 'forziere') {
    const premi = { gemme: { gemme: 10 }, chiavi: { chiavi: 1 }, chiave_boss: { chiave_boss: true }, oggetto: { oggetto: d.oggetto }, cuori_max: { cuori_max: 1 }, energie_max: { energie_max: 1 } };
    if (!el.value) delete s.forziere; else s.forziere = { premio: premi[el.value], dopo: !!s.sfida };
  } else if (a === 'attributo') {
    const at = new Set(s.sfida.attributi);
    el.checked ? at.add(el.dataset.a) : at.delete(el.dataset.a);
    s.sfida.attributi = Object.keys(ATTR).filter((x) => at.has(x));
  } else if (a === 'azione') {
    const t = el.dataset.t;
    d.boss.azioni = el.checked ? [...d.boss.azioni, { tipo: t, testo: G.AZIONI_BOSS[t] }] : d.boss.azioni.filter((x) => x.tipo !== t);
  } else if (a === 'azione-testo') {
    d.boss.azioni.find((x) => x.tipo === el.dataset.t).testo = el.value;
    return false;
  }
  return true;
}

// tocchi sulla griglia e sui pulsanti del pannello. Torna un messaggio da mostrare, se serve.
export function tocca(ed, act, el) {
  const d = ed.def;
  if (act === 'ed-cella') {
    const x = +el.dataset.x, y = +el.dataset.y, k = stanzaIn(d, x, y);
    if (k) { ed.sel = ed.sel === k ? null : k; return; }
    const libera = [...G.LETTERE].find((l) => !d.stanze[l]);
    if (!libera) return `Al massimo ${G.MAX_STANZE} stanze.`;
    d.stanze[libera] = { nome: 'Stanza', x, y, punti: [] };
    // una porta aperta verso la stanza scelta, se è accanto
    const vicina = ed.sel && d.stanze[ed.sel] && Math.abs(d.stanze[ed.sel].x - x) + Math.abs(d.stanze[ed.sel].y - y) === 1 ? ed.sel : null;
    if (vicina) d.porte.push({ a: vicina, b: libera, tipo: 'aperta' });
    ed.sel = libera; ed.modificato = true;
    return;
  }
  if (act === 'ed-porta') {
    const { a, b } = el.dataset, i = portaTra(d, a, b);
    if (i < 0) d.porte.push({ a, b, tipo: 'aperta' });
    else {
      const prossimo = G.TIPI_PORTA[G.TIPI_PORTA.indexOf(d.porte[i].tipo) + 1];
      if (!prossimo) d.porte.splice(i, 1);
      else {
        d.porte[i].tipo = prossimo;
        delete d.porte[i].apre;
        // la sbarrata si apre di solito superando la sfida di una delle due stanze
        if (prossimo === 'sbarrata') d.porte[i].apre = [a, b].find((x) => d.stanze[x].sfida && d.stanze[x].sfida.tipo !== 'boss');
      }
    }
    ed.modificato = true;
    return;
  }
  const k = ed.sel, s = d.stanze[k];
  ed.modificato = true;
  if (act === 'ed-chiudi') ed.sel = null;
  else if (act === 'ed-ingresso') d.ingresso = k;
  else if (act === 'ed-mostro-piu') s.sfida.mostri.push({ ...s.sfida.mostri[s.sfida.mostri.length - 1] || { nome: 'Goblin', cuori: 2 } });
  else if (act === 'ed-mostro-via') s.sfida.mostri.splice(+el.dataset.i, 1);
  else if (act === 'ed-porta-via') d.porte.splice(+el.dataset.i, 1);
  else if (act === 'ed-stanza-via') {
    if (k === d.ingresso) return "Non puoi eliminare l'ingresso: prima scegli un'altra stanza come ingresso.";
    delete d.stanze[k];
    d.porte = d.porte.filter((p) => p.a !== k && p.b !== k);
    d.porte.forEach((p) => { if (p.apre === k) delete p.apre; });
    ed.sel = null;
  }
}
