-- =====================================================================
-- Dungeon della settimana (20/12/2026)
-- Il master apre un dungeon per la campagna (pronto o generato a caso).
-- Ogni eroe lo esplora per conto suo con 3 mosse al giorno (ora di Roma);
-- il dungeon è condiviso: porte aperte, mostri sconfitti e forzieri presi
-- valgono per tutti. Design: Claude Doc "Dungeon della settimana".
-- Regole del manuale: Creare dungeon (pag. 19-20), mostri (pag. 21-25),
-- cuori ed energie (pag. 9). Va dopo 20261222_bottega_3.
--
-- Struttura della definizione (def) di un dungeon:
--   { nome, intro, ingresso: 'A', oggetto: 'Lanterna',
--     boss: { nome, cuori, testo, debolezza, azioni: [{tipo: colpo|polvere|vola|cura, testo}] },
--     stanze: { A: { nome, x, y, punti: [..], buio, vasi,
--                    sfida: null | {tipo: 'mostri', testo, mostri: [{nome, cuori}], chiave}
--                                | {tipo: 'enigma', testo, attributi: [..], serve, pericolosa, azzera, bomba}
--                                | {tipo: 'boss'},
--                    forziere: null | {premio: {chiavi|gemme|oggetto|chiave_boss|cuori_max|energie_max}, dopo} } },
--     porte: [ {a, b, tipo: aperta|chiave|crepata|sbarrata|boss, nascosta, apre} ] }
-- Lo stato segreto (stato) tiene: scoperte, stanze {progresso, risolta, mostri[], vasi, forziere, luce},
--   porte [{aperta, scoperta}], boss {cuori, stordito, in_alto}.
-- I giocatori leggono solo dungeoni.vista, ricalcolata a ogni mossa da _vista_dungeon.
-- =====================================================================

create table if not exists public.dungeoni (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  nome text not null,
  intro text not null default '',
  apre date not null,
  chiude date not null,
  stato text not null default 'aperto' check (stato in ('aperto', 'completato', 'chiuso')),
  vista jsonb not null default '{}',
  finale uuid references public.heroes(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists dungeoni_uno_aperto on public.dungeoni (campaign_id) where stato = 'aperto';
create index if not exists dungeoni_campaign_idx on public.dungeoni (campaign_id, created_at desc);

-- definizione completa e stato con i segreti (porte nascoste, forzieri): solo il master
create table if not exists public.dungeoni_segreti (
  dungeon_id uuid primary key references public.dungeoni(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  def jsonb not null,
  stato jsonb not null
);

create table if not exists public.eroi_dungeon (
  dungeon_id uuid not null references public.dungeoni(id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  stanza text not null,
  prima text,                       -- stanza da cui è arrivato: con i mostri vivi si può solo tornare lì
  giorno date not null,
  mosse integer not null default 0, -- mosse fatte nel giorno
  svenuto date,                     -- giorno in cui è svenuto: il giorno dopo si risveglia all'ingresso
  malus integer not null default 0, -- -1D alla prossima mossa (polvere del boss)
  colpi_boss integer not null default 0,
  chiave_boss boolean not null default false,
  primary key (dungeon_id, hero_id)
);

create table if not exists public.mosse_dungeon (
  id bigint generated always as identity primary key,
  dungeon_id uuid not null references public.dungeoni(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  hero_id uuid references public.heroes(id) on delete cascade,
  giorno date not null,
  stanza text,
  tipo text not null,
  testo text not null,
  dadi integer[],
  created_at timestamptz not null default now()
);
create index if not exists mosse_dungeon_idx on public.mosse_dungeon (dungeon_id, created_at desc);

alter table public.dungeoni enable row level security;
alter table public.dungeoni_segreti enable row level security;
alter table public.eroi_dungeon enable row level security;
alter table public.mosse_dungeon enable row level security;
drop policy if exists "membri vedono i dungeon" on public.dungeoni;
create policy "membri vedono i dungeon" on public.dungeoni for select to authenticated using (is_member(campaign_id));
drop policy if exists "il master vede i segreti del dungeon" on public.dungeoni_segreti;
create policy "il master vede i segreti del dungeon" on public.dungeoni_segreti for select to authenticated using (is_master(campaign_id));
drop policy if exists "membri vedono gli eroi nel dungeon" on public.eroi_dungeon;
create policy "membri vedono gli eroi nel dungeon" on public.eroi_dungeon for select to authenticated using (is_member(campaign_id));
drop policy if exists "membri vedono le mosse del dungeon" on public.mosse_dungeon;
create policy "membri vedono le mosse del dungeon" on public.mosse_dungeon for select to authenticated using (is_member(campaign_id));

-- ---------- dungeon pronti: la definizione resta sul server (i giocatori non vedono i segreti) ----------
create or replace function public._dungeon_pronto(p_cod text) returns jsonb
language sql immutable set search_path = public as $$
  select case p_cod
  when 'cripta_luna' then '{
    "nome": "Cripta della Luna", "ingresso": "A", "oggetto": "Lanterna",
    "intro": "Sotto una collina coperta di lapidi c''è una cripta che di notte brilla come la luna. Da qualche settimana chi passa di lì sente un battito d''ali enorme.",
    "boss": {"nome": "Falena Lunare", "cuori": 6, "debolezza": "Lanterna",
      "testo": "Una falena grande come un carro, con ali d''argento che spargono polvere luminosa.",
      "azioni": [
        {"tipo": "polvere", "testo": "Sbatte le ali e ti copre di polvere che addormenta: -1D alla prossima mossa."},
        {"tipo": "colpo", "testo": "Si getta in picchiata su di te."},
        {"tipo": "vola", "testo": "Vola in alto, sotto la volta: per colpirla serve Intuito."},
        {"tipo": "cura", "testo": "Si posa su una lapide e riprende fiato: +1 cuore."}]},
    "stanze": {
      "A": {"nome": "Ingresso", "x": 2, "y": 3, "vasi": 2,
            "punti": ["Due statue con una luna incisa sul petto.", "Odore di cera e di terra bagnata.", "A nord una porta di pietra chiusa a chiave."]},
      "B": {"nome": "Sala delle colonne", "x": 1, "y": 3,
            "punti": ["Quattro colonne; una è storta e lascia un segno sul pavimento.", "Dietro la colonna storta si intravede uno scrigno."],
            "sfida": {"tipo": "enigma", "testo": "Spingi la colonna storta al suo posto.", "attributi": ["forza"], "serve": 3},
            "forziere": {"premio": {"chiavi": 1}, "dopo": true}},
      "C": {"nome": "Corridoio dei teschi", "x": 3, "y": 3, "vasi": 2,
            "punti": ["Teschi rotolano sul pavimento e battono i denti.", "Il muro a nord ha una crepa lunga."],
            "sfida": {"tipo": "mostri", "testo": "Quattro teschi ti mordono i piedi.", "mostri": [{"nome": "Teschio", "cuori": 1}, {"nome": "Teschio", "cuori": 1}, {"nome": "Teschio", "cuori": 1}, {"nome": "Teschio", "cuori": 1}]}},
      "E": {"nome": "Nicchia nascosta", "x": 3, "y": 2,
            "punti": ["Una stanzetta polverosa che nessuno apre da secoli.", "Uno scrigno coperto di ragnatele."],
            "forziere": {"premio": {"gemme": 30}, "dopo": false}},
      "D": {"nome": "Sala degli specchi", "x": 2, "y": 2,
            "punti": ["Specchi ovali sulle pareti, alcuni girati verso il muro.", "Un raggio di luna entra da una fessura nel soffitto.", "A nord una sbarra di ferro chiude il passaggio."],
            "sfida": {"tipo": "enigma", "testo": "Gira gli specchi per portare il raggio di luna sulla sbarra.", "attributi": ["intuito"], "serve": 2}},
      "F": {"nome": "Galleria buia", "x": 1, "y": 2, "buio": true,
            "punti": ["Buio pesto: si sentono squittii dal soffitto.", "In fondo, al tatto, il coperchio di uno scrigno."],
            "sfida": {"tipo": "mostri", "testo": "Tre pipistrelli si lanciano in picchiata.", "mostri": [{"nome": "Pipistrello", "cuori": 1}, {"nome": "Pipistrello", "cuori": 1}, {"nome": "Pipistrello", "cuori": 1}]},
            "forziere": {"premio": {"oggetto": "Lanterna"}, "dopo": true}},
      "G": {"nome": "Stanza dei bracieri", "x": 2, "y": 1,
            "punti": ["Quattro bracieri spenti agli angoli.", "Sul pavimento una luna piena disegnata col gesso.", "A nord una grande porta con una serratura d''argento."],
            "sfida": {"tipo": "enigma", "testo": "Accendi i quattro bracieri.", "attributi": ["intuito", "coraggio"], "serve": 3},
            "forziere": {"premio": {"chiave_boss": true}, "dopo": true}},
      "H": {"nome": "Tana della Falena", "x": 2, "y": 0,
            "punti": ["Una volta altissima, piena di bozzoli d''argento.", "Al centro una lapide grande come un altare."],
            "sfida": {"tipo": "boss"}}},
    "porte": [
      {"a": "A", "b": "B", "tipo": "aperta"},
      {"a": "A", "b": "C", "tipo": "aperta"},
      {"a": "A", "b": "D", "tipo": "chiave"},
      {"a": "C", "b": "E", "tipo": "crepata", "nascosta": true},
      {"a": "D", "b": "F", "tipo": "aperta"},
      {"a": "D", "b": "G", "tipo": "sbarrata", "apre": "D"},
      {"a": "G", "b": "H", "tipo": "boss"}]}'::jsonb
  when 'tana_pantano' then '{
    "nome": "Tana del Pantano", "ingresso": "A", "oggetto": "Boomerang",
    "intro": "Nella palude le rane non cantano più. Un pescatore giura di aver visto una lingua lunga tre metri uscire da una grotta sotto le mangrovie.",
    "boss": {"nome": "Rospo Gigante", "cuori": 6, "debolezza": "Boomerang",
      "testo": "Un rospo verde e viola grosso come una casa, con una lingua appiccicosa.",
      "azioni": [
        {"tipo": "colpo", "testo": "Ti afferra con la lingua appiccicosa."},
        {"tipo": "polvere", "testo": "Gracida così forte che ti fischiano le orecchie: -1D alla prossima mossa."},
        {"tipo": "cura", "testo": "Si tuffa nel fango e si rinfresca: +1 cuore."},
        {"tipo": "colpo", "testo": "Fa un balzo e ti ricade addosso."}]},
    "stanze": {
      "A": {"nome": "Ingresso fangoso", "x": 1, "y": 3, "vasi": 3,
            "punti": ["Radici di mangrovia scendono dal soffitto.", "Il fango arriva alle caviglie.", "Tre vasi incrostati di muschio."]},
      "B": {"nome": "Pozza degli slime", "x": 1, "y": 2,
            "punti": ["Una pozza verde che ribolle.", "A nord una porta di legno marcio, chiusa a chiave."],
            "sfida": {"tipo": "mostri", "testo": "Tre slime escono dalla pozza.", "mostri": [{"nome": "Slime", "cuori": 1}, {"nome": "Slime", "cuori": 1}, {"nome": "Slime", "cuori": 1}]}},
      "C": {"nome": "Passerella marcia", "x": 2, "y": 3,
            "punti": ["Una passerella di assi sopra acqua nera.", "Metà delle assi mancano.", "Sull''altra riva uno scrigno."],
            "sfida": {"tipo": "enigma", "testo": "Attraversa la passerella saltando tra le assi buone.", "attributi": ["coraggio"], "serve": 2, "pericolosa": true},
            "forziere": {"premio": {"chiavi": 1}, "dopo": true}},
      "E": {"nome": "Covo dei goblin", "x": 2, "y": 2,
            "punti": ["Pelli stese ad asciugare e un fuoco acceso.", "Uno scrigno con il simbolo di un boomerang."],
            "sfida": {"tipo": "mostri", "testo": "Due goblin con le lance.", "mostri": [{"nome": "Goblin", "cuori": 2}, {"nome": "Goblin", "cuori": 2}]},
            "forziere": {"premio": {"oggetto": "Boomerang"}, "dopo": true}},
      "D": {"nome": "Sala delle radici", "x": 1, "y": 1,
            "punti": ["Un tronco caduto blocca il passaggio a nord.", "Il muro a est sembra fatto di fango secco."],
            "sfida": {"tipo": "enigma", "testo": "Sposta il tronco caduto.", "attributi": ["forza"], "serve": 3}},
      "H": {"nome": "Dispensa dei goblin", "x": 2, "y": 1, "vasi": 4,
            "punti": ["Sacchi di riso e barili.", "Quattro vasi e uno scrigno pieno di monete."],
            "forziere": {"premio": {"gemme": 40}, "dopo": false}},
      "F": {"nome": "Grotta delle lucciole", "x": 1, "y": 0, "buio": true,
            "punti": ["Buio, tranne qualche lucciola spenta sul soffitto.", "Su un piedistallo, uno scrigno con una rana dorata.", "A ovest una porta enorme a forma di bocca."],
            "sfida": {"tipo": "enigma", "testo": "Sveglia le lucciole una alla volta.", "attributi": ["intuito"], "serve": 2},
            "forziere": {"premio": {"chiave_boss": true}, "dopo": true}},
      "G": {"nome": "Trono del Rospo", "x": 0, "y": 0,
            "punti": ["Una palude dentro la grotta, con ninfee grandi come tavoli.", "Al centro un isolotto di fango."],
            "sfida": {"tipo": "boss"}}},
    "porte": [
      {"a": "A", "b": "B", "tipo": "aperta"},
      {"a": "A", "b": "C", "tipo": "aperta"},
      {"a": "C", "b": "E", "tipo": "sbarrata", "apre": "C"},
      {"a": "B", "b": "D", "tipo": "chiave"},
      {"a": "D", "b": "H", "tipo": "crepata", "nascosta": true},
      {"a": "D", "b": "F", "tipo": "sbarrata", "apre": "D"},
      {"a": "F", "b": "G", "tipo": "boss"}]}'::jsonb
  when 'torre_vento' then '{
    "nome": "Torre del Vento", "ingresso": "A", "oggetto": "Arco",
    "intro": "Sulla collina più alta c''è una torre dove il vento non smette mai di soffiare. Dalla cima scende un grido che spaventa le pecore.",
    "boss": {"nome": "Arpia della Tempesta", "cuori": 6, "debolezza": "Arco",
      "testo": "Metà donna e metà uccello, con piume grigie come nuvole di pioggia.",
      "azioni": [
        {"tipo": "colpo", "testo": "Ti graffia con gli artigli."},
        {"tipo": "vola", "testo": "Si alza nella tempesta: per colpirla serve Intuito."},
        {"tipo": "polvere", "testo": "Una raffica di vento ti fa perdere l''equilibrio: -1D alla prossima mossa."},
        {"tipo": "colpo", "testo": "Ti lancia contro una tegola."}]},
    "stanze": {
      "A": {"nome": "Portone", "x": 1, "y": 4, "vasi": 2,
            "punti": ["Un portone sfondato dal vento.", "Foglie secche girano in tondo sul pavimento.", "Il muro a est suona vuoto se lo bussi."]},
      "B": {"nome": "Sala dei pipistrelli", "x": 1, "y": 3,
            "punti": ["Travi di legno piene di pipistrelli.", "A nord una porta chiusa a chiave."],
            "sfida": {"tipo": "mostri", "testo": "Tre pipistrelli; uno ha una chiave legata alla zampa.", "chiave": true, "mostri": [{"nome": "Pipistrello", "cuori": 1}, {"nome": "Pipistrello", "cuori": 1}, {"nome": "Pipistrello", "cuori": 1}]}},
      "C": {"nome": "Cantina segreta", "x": 2, "y": 4, "vasi": 2,
            "punti": ["Botti di vino vuote.", "Uno scrigno sotto una coperta."],
            "forziere": {"premio": {"gemme": 30}, "dopo": false}},
      "E": {"nome": "Ripostiglio", "x": 0, "y": 3,
            "punti": ["Scope, secchi e un arco appeso a un chiodo... dietro una grata.", "Una fila di leve arrugginite."],
            "sfida": {"tipo": "enigma", "testo": "Trova la leva che apre la grata.", "attributi": ["intuito"], "serve": 2},
            "forziere": {"premio": {"oggetto": "Arco"}, "dopo": true}},
      "D": {"nome": "Scala a chiocciola", "x": 1, "y": 2,
            "punti": ["Una scala senza ringhiera che sale nel vento.", "Gli scalini più in alto sono sbarrati da un cancello che si apre solo arrivando in cima."],
            "sfida": {"tipo": "enigma", "testo": "Sali la scala controvento senza cadere: due salite buone di fila.", "attributi": ["coraggio"], "serve": 2, "pericolosa": true, "azzera": true}},
      "F": {"nome": "Sala delle girandole", "x": 1, "y": 1,
            "punti": ["Grandi pale di legno girano al contrario.", "Uno scrigno sigillato al centro.", "A nord una porta con una piuma incisa."],
            "sfida": {"tipo": "enigma", "testo": "Fai girare tutte le pale nello stesso verso.", "attributi": ["forza", "intuito"], "serve": 3},
            "forziere": {"premio": {"chiave_boss": true}, "dopo": true}},
      "G": {"nome": "Balconata", "x": 2, "y": 1, "vasi": 2,
            "punti": ["Una balconata sul vuoto.", "Due goblin di guardia a uno scrigno."],
            "sfida": {"tipo": "mostri", "testo": "Due goblin armati di fionda.", "mostri": [{"nome": "Goblin", "cuori": 2}, {"nome": "Goblin", "cuori": 2}]},
            "forziere": {"premio": {"energie_max": 1}, "dopo": true}},
      "H": {"nome": "Cima della torre", "x": 1, "y": 0,
            "punti": ["Il tetto è volato via: sopra c''è solo cielo nero.", "Un nido enorme di rami e lamiere."],
            "sfida": {"tipo": "boss"}}},
    "porte": [
      {"a": "A", "b": "B", "tipo": "aperta"},
      {"a": "A", "b": "C", "tipo": "crepata", "nascosta": true},
      {"a": "B", "b": "E", "tipo": "aperta"},
      {"a": "B", "b": "D", "tipo": "chiave"},
      {"a": "D", "b": "F", "tipo": "sbarrata", "apre": "D"},
      {"a": "F", "b": "G", "tipo": "aperta"},
      {"a": "F", "b": "H", "tipo": "boss"}]}'::jsonb
  end
$$;

-- controllo della definizione (arriva dal client del master per i dungeon generati)
create or replace function public._dungeon_valido(d jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare k text; s jsonb; p jsonb; n int := 0; bossi int := 0;
begin
  if jsonb_typeof(d) <> 'object' or jsonb_typeof(d->'stanze') <> 'object' or jsonb_typeof(d->'porte') <> 'array' then return false; end if;
  if length(coalesce(d->>'nome', '')) not between 1 and 60 or length(coalesce(d->>'intro', '')) > 400 then return false; end if;
  if not (d->'stanze') ? coalesce(d->>'ingresso', '') then return false; end if;
  for k, s in select * from jsonb_each(d->'stanze') loop
    n := n + 1;
    if k !~ '^[A-Z]$' or length(coalesce(s->>'nome', '')) not between 1 and 40 then return false; end if;
    if coalesce((s->>'x')::int, -1) not between 0 and 7 or coalesce((s->>'y')::int, -1) not between 0 and 7 then return false; end if;
    if coalesce((s->>'vasi')::int, 0) not between 0 and 6 then return false; end if;
    if jsonb_array_length(coalesce(s->'punti', '[]')) > 6 then return false; end if;
    if s->'sfida' is not null and jsonb_typeof(s->'sfida') = 'object' then
      if s#>>'{sfida,tipo}' = 'boss' then bossi := bossi + 1;
      elsif s#>>'{sfida,tipo}' = 'mostri' then
        if jsonb_array_length(coalesce(s#>'{sfida,mostri}', '[]')) not between 1 and 6 then return false; end if;
        if exists (select 1 from jsonb_array_elements(s#>'{sfida,mostri}') m where coalesce((m->>'cuori')::int, 0) not between 1 and 9) then return false; end if;
      elsif s#>>'{sfida,tipo}' = 'enigma' then
        if coalesce((s#>>'{sfida,serve}')::int, 0) not between 1 and 6 then return false; end if;
        if exists (select 1 from jsonb_array_elements_text(coalesce(s#>'{sfida,attributi}', '[]')) a where a not in ('forza', 'coraggio', 'intuito'))
           or jsonb_array_length(coalesce(s#>'{sfida,attributi}', '[]')) = 0 then return false; end if;
      else return false; end if;
    end if;
  end loop;
  if n not between 2 and 16 or bossi > 1 then return false; end if;
  if bossi = 1 and (coalesce((d#>>'{boss,cuori}')::int, 0) not between 1 and 20 or length(coalesce(d#>>'{boss,nome}', '')) not between 1 and 40
     or jsonb_array_length(coalesce(d#>'{boss,azioni}', '[]')) = 0) then return false; end if;
  for p in select * from jsonb_array_elements(d->'porte') loop
    if not (d->'stanze') ? coalesce(p->>'a', '') or not (d->'stanze') ? coalesce(p->>'b', '') then return false; end if;
    if coalesce(p->>'tipo', '') not in ('aperta', 'chiave', 'crepata', 'sbarrata', 'boss') then return false; end if;
  end loop;
  return true;
end $$;

-- stato iniziale: si vede solo l'ingresso, porte aperte solo quelle senza serratura
create or replace function public._stato_iniziale(d jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select jsonb_build_object(
    'scoperte', jsonb_build_array(d->>'ingresso'),
    'stanze', (select jsonb_object_agg(k, jsonb_build_object(
        'progresso', 0, 'risolta', false,
        'mostri', coalesce((select jsonb_agg((m->>'cuori')::int) from jsonb_array_elements(s#>'{sfida,mostri}') m), '[]'),
        'vasi', coalesce((s->>'vasi')::int, 0),
        'forziere', case when s->'forziere' is not null and jsonb_typeof(s->'forziere') = 'object' then 'chiuso' end,
        'luce', false))
      from jsonb_each(d->'stanze') x(k, s)),
    'porte', coalesce((select jsonb_agg(jsonb_build_object('aperta', p->>'tipo' = 'aperta', 'scoperta', not coalesce((p->>'nascosta')::boolean, false)) order by i)
      from jsonb_array_elements(d->'porte') with ordinality y(p, i)), '[]'),
    'boss', jsonb_build_object('cuori', coalesce((d#>>'{boss,cuori}')::int, 0), 'stordito', false, 'in_alto', false))
$$;

-- la sfida della stanza è superata? (mostri tutti a 0, enigma risolto, boss abbattuto)
create or replace function public._stanza_libera(d jsonb, st jsonb, k text) returns boolean
language sql immutable set search_path = public as $$
  select case d#>>array['stanze', k, 'sfida', 'tipo']
    when 'mostri' then not exists (select 1 from jsonb_array_elements_text(st#>array['stanze', k, 'mostri']) v where v::int > 0)
    when 'enigma' then coalesce((st#>>array['stanze', k, 'risolta'])::boolean, false)
    when 'boss' then coalesce((st#>>'{boss,cuori}')::int, 0) <= 0
    else true end
$$;

-- quello che vedono i giocatori: stanze scoperte, porte visibili, sagome delle stanze accanto
create or replace function public._vista_dungeon(d jsonb, st jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k text; s jsonb; ss jsonb; v_stanze jsonb := '{}'; v_porte jsonb := '[]'; v_ombre jsonb := '{}';
  p jsonb; ps jsonb; i int; sc jsonb := st->'scoperte'; v_sfida jsonb; v_boss jsonb := null; libera boolean;
begin
  for k in select jsonb_array_elements_text(sc) loop
    s := d->'stanze'->k; ss := st->'stanze'->k; libera := _stanza_libera(d, st, k);
    v_sfida := case s#>>'{sfida,tipo}'
      when 'mostri' then jsonb_build_object('tipo', 'mostri', 'testo', s#>>'{sfida,testo}',
        'mostri', (select jsonb_agg(jsonb_build_object('nome', m->>'nome', 'max', (m->>'cuori')::int, 'cuori', (ss->'mostri'->>(j - 1)::int)::int) order by j)
                   from jsonb_array_elements(s#>'{sfida,mostri}') with ordinality z(m, j)))
      when 'enigma' then jsonb_build_object('tipo', 'enigma', 'testo', s#>>'{sfida,testo}', 'attributi', s#>'{sfida,attributi}',
        'serve', (s#>>'{sfida,serve}')::int, 'progresso', (ss->>'progresso')::int, 'risolta', (ss->>'risolta')::boolean,
        'pericolosa', coalesce((s#>>'{sfida,pericolosa}')::boolean, false), 'azzera', coalesce((s#>>'{sfida,azzera}')::boolean, false),
        'bomba', coalesce((s#>>'{sfida,bomba}')::boolean, false))
      when 'boss' then jsonb_build_object('tipo', 'boss')
      else null end;
    if s#>>'{sfida,tipo}' = 'boss' then
      v_boss := jsonb_build_object('nome', d#>>'{boss,nome}', 'testo', d#>>'{boss,testo}', 'max', (d#>>'{boss,cuori}')::int,
        'cuori', (st#>>'{boss,cuori}')::int, 'stordito', (st#>>'{boss,stordito}')::boolean, 'in_alto', (st#>>'{boss,in_alto}')::boolean,
        'stanza', k, 'debolezza', d#>>'{boss,debolezza}');
    end if;
    v_stanze := v_stanze || jsonb_build_object(k, jsonb_build_object(
      'nome', s->>'nome', 'x', (s->>'x')::int, 'y', (s->>'y')::int, 'punti', coalesce(s->'punti', '[]'),
      'buio', coalesce((s->>'buio')::boolean, false) and not coalesce((ss->>'luce')::boolean, false),
      'vasi', (ss->>'vasi')::int, 'sfida', v_sfida, 'libera', libera,
      -- il forziere si vede quando la sfida è superata (o subito, se non dipende dalla sfida)
      'forziere', case when ss->>'forziere' is null then null
                       when coalesce((s#>>'{forziere,dopo}')::boolean, false) and not libera then null
                       else ss->>'forziere' end));
  end loop;
  i := 0;
  for p in select * from jsonb_array_elements(d->'porte') loop
    ps := st->'porte'->i;
    if (sc ? (p->>'a') or sc ? (p->>'b')) and (ps->>'scoperta')::boolean then
      v_porte := v_porte || jsonb_build_array(jsonb_build_object('i', i, 'a', p->>'a', 'b', p->>'b', 'tipo', p->>'tipo', 'aperta', (ps->>'aperta')::boolean));
      for k in select unnest(array[p->>'a', p->>'b']) loop
        if not sc ? k then
          v_ombre := v_ombre || jsonb_build_object(k, jsonb_build_object('x', (d#>>array['stanze', k, 'x'])::int, 'y', (d#>>array['stanze', k, 'y'])::int));
        end if;
      end loop;
    end if;
    i := i + 1;
  end loop;
  return jsonb_build_object('ingresso', d->>'ingresso', 'oggetto', d->>'oggetto', 'stanze', v_stanze, 'porte', v_porte,
    'ombre', v_ombre, 'boss', v_boss, 'totale', (select count(*) from jsonb_object_keys(d->'stanze')));
end $$;

-- ---------- il master apre e chiude ----------
create or replace function public.apri_dungeon(p_campaign uuid, p_cod text, p_def jsonb, p_giorni int) returns uuid
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_def jsonb; v_st jsonb; v_id uuid;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  if p_giorni not between 1 and 14 then raise exception 'Il dungeon resta aperto da 1 a 14 giorni'; end if;
  v_def := coalesce(_dungeon_pronto(p_cod), p_def);
  if v_def is null or not _dungeon_valido(v_def) then raise exception 'Dungeon non valido'; end if;
  update dungeoni set stato = 'chiuso' where campaign_id = p_campaign and stato = 'aperto';
  v_st := _stato_iniziale(v_def);
  insert into dungeoni (campaign_id, nome, intro, apre, chiude, vista)
  values (p_campaign, v_def->>'nome', coalesce(v_def->>'intro', ''), oggi, oggi + p_giorni - 1, _vista_dungeon(v_def, v_st))
  returning id into v_id;
  insert into dungeoni_segreti values (v_id, p_campaign, v_def, v_st);
  insert into mosse_dungeon (dungeon_id, campaign_id, giorno, tipo, testo)
  values (v_id, p_campaign, oggi, 'apertura', 'Il master apre ' || (v_def->>'nome') || '.');
  return v_id;
end $$;

create or replace function public.chiudi_dungeon(p_campaign uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  update dungeoni set stato = 'chiuso' where campaign_id = p_campaign and stato = 'aperto';
end $$;

-- ---------- la mossa di un eroe ----------
-- p_azione: vai (stanza), agisci (attributo), chiave (porta), bomba (porta o 'sfida'), ispeziona, vaso, forziere, mangia (spuntino|pasto), oggetto
create or replace function public.mossa_dungeon(p_hero uuid, p_azione text, p_arg text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date;
  h heroes; dg dungeoni; seg dungeoni_segreti; d jsonb; st jsonb; e eroi_dungeon;
  k text; s jsonb; ss jsonb; p jsonb; v_i int; v_n int; t jsonb; v_testo text; v_dadi int[]; v_esito text;
  v_danno int; v_m int; v_vivi boolean; v_tipo text; v_premio jsonb; v_az jsonb; v_extra text := ''; r int;
  v_mosse_max constant int := 3;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into dg from dungeoni where campaign_id = h.campaign_id and stato = 'aperto' for update;
  if not found or oggi not between dg.apre and dg.chiude then raise exception 'Nessun dungeon aperto'; end if;
  select * into seg from dungeoni_segreti where dungeon_id = dg.id for update;
  d := seg.def; st := seg.stato;

  select * into e from eroi_dungeon where dungeon_id = dg.id and hero_id = p_hero for update;
  if not found then
    insert into eroi_dungeon (dungeon_id, hero_id, campaign_id, stanza, giorno) values (dg.id, p_hero, h.campaign_id, d->>'ingresso', oggi) returning * into e;
  end if;
  if e.giorno <> oggi then e.giorno := oggi; e.mosse := 0; end if;
  -- svenuto: il giorno dopo si risveglia all'ingresso con 1 cuore
  if h.cuori <= 0 then
    if e.svenuto = oggi then raise exception 'Sei svenuto: domani ti risvegli all''ingresso'; end if;
    perform applica_effetti(p_hero, '{"cuori":1}');
    e.stanza := d->>'ingresso'; e.prima := null; e.svenuto := null; e.malus := 0;
    insert into mosse_dungeon (dungeon_id, campaign_id, hero_id, giorno, stanza, tipo, testo)
    values (dg.id, h.campaign_id, p_hero, oggi, e.stanza, 'sveglia', h.name || ' si risveglia all''ingresso con 1 cuore.');
    select * into h from heroes where id = p_hero;
  end if;
  -- aprire forzieri e rompere vasi non costa mosse
  if e.mosse >= v_mosse_max and p_azione not in ('vaso', 'forziere') then raise exception 'Hai finito le 3 mosse di oggi: torna domani!'; end if;

  k := e.stanza; s := d->'stanze'->k; ss := st->'stanze'->k;
  v_vivi := not _stanza_libera(d, st, k) and s#>>'{sfida,tipo}' in ('mostri', 'boss');

  if p_azione = 'vai' then
    select x.p, x.i - 1 into p, v_i from jsonb_array_elements(d->'porte') with ordinality x(p, i)
      where (x.p->>'a' = k and x.p->>'b' = p_arg) or (x.p->>'b' = k and x.p->>'a' = p_arg) limit 1;
    if p is null or not (st->'porte'->v_i->>'scoperta')::boolean then raise exception 'Da qui non si va lì'; end if;
    if not (st->'porte'->v_i->>'aperta')::boolean then raise exception 'La porta è chiusa'; end if;
    if v_vivi and p_arg is distinct from e.prima then raise exception 'I mostri ti sbarrano la strada: puoi solo tornare indietro'; end if;
    e.prima := k; e.stanza := p_arg;
    if not (st->'scoperte') ? p_arg then
      st := jsonb_set(st, '{scoperte}', (st->'scoperte') || to_jsonb(p_arg));
      v_extra := ' È il primo a entrarci!';
    end if;
    v_tipo := 'vai'; v_testo := h.name || ' entra in ' || (d#>>array['stanze', p_arg, 'nome']) || '.' || v_extra;

  elsif p_azione in ('agisci', 'ispeziona') then
    if p_azione = 'ispeziona' then p_arg := 'intuito'; end if;
    if p_arg not in ('forza', 'coraggio', 'intuito') then raise exception 'Attributo non valido'; end if;
    v_n := case p_arg when 'forza' then h.forza when 'coraggio' then h.coraggio else h.intuito end
           - e.malus - case when coalesce((s->>'buio')::boolean, false) and not (ss->>'luce')::boolean then 1 else 0 end;
    e.malus := 0;
    t := tiro_azione(v_n);
    select array_agg(x::int) into v_dadi from jsonb_array_elements_text(t->'dadi') x;
    v_esito := case when (t->>'molto_riuscita')::boolean then 'molto' else t->>'fascia' end;

    if p_azione = 'ispeziona' then
      v_tipo := 'ispeziona'; v_testo := h.name || ' ispeziona la stanza: ';
      if v_esito = 'fallimento' then v_testo := v_testo || 'non trova niente.';
      else
        v_m := 0;
        for p, v_i in select x.p, x.i - 1 from jsonb_array_elements(d->'porte') with ordinality x(p, i)
            where (x.p->>'a' = k or x.p->>'b' = k) loop
          if not (st->'porte'->v_i->>'scoperta')::boolean then
            st := jsonb_set(st, array['porte', v_i::text, 'scoperta'], 'true'); v_m := v_m + 1;
          end if;
        end loop;
        if coalesce((s->>'buio')::boolean, false) and not (ss->>'luce')::boolean and v_esito in ('successo', 'molto') then
          st := jsonb_set(st, array['stanze', k, 'luce'], 'true');
          v_extra := 'trova una torcia e fa luce!';
        end if;
        v_testo := v_testo || concat_ws(' ', nullif(v_extra, ''), case when v_m > 0 then 'scopre un passaggio nascosto!' when v_extra = '' then 'niente di nascosto.' end);
        v_extra := '';
      end if;

    elsif s#>>'{sfida,tipo}' = 'mostri' and v_vivi then
      v_tipo := 'combatte';
      select i - 1 into v_m from jsonb_array_elements_text(ss->'mostri') with ordinality x(v, i) where v::int > 0 order by i limit 1;
      v_danno := case v_esito when 'molto' then 2 when 'successo' then 1 when 'parziale' then 1 else 0 end;
      if v_esito in ('fallimento', 'parziale') then perform applica_effetti(p_hero, '{"cuori":-1}'); end if;
      st := jsonb_set(st, array['stanze', k, 'mostri', v_m::text], to_jsonb(greatest(0, (ss->'mostri'->>v_m)::int - v_danno)));
      v_testo := h.name || ' attacca ' || (s#>>array['sfida', 'mostri', v_m::text, 'nome']) || ' con ' || p_arg || ': '
        || case v_esito when 'molto' then 'colpo da maestro, -2 cuori al mostro!' when 'successo' then 'colpito!'
             when 'parziale' then 'colpito, ma perde 1 cuore.' else 'mancato, perde 1 cuore.' end;

    elsif s#>>'{sfida,tipo}' = 'boss' and v_vivi then
      v_tipo := 'boss';
      if (st#>>'{boss,in_alto}')::boolean and p_arg <> 'intuito' then raise exception 'Il boss è in alto: solo con Intuito lo raggiungi'; end if;
      v_danno := case v_esito when 'molto' then 2 when 'successo' then 1 when 'parziale' then 1 else 0 end;
      if v_esito in ('fallimento', 'parziale') then perform applica_effetti(p_hero, '{"cuori":-1}'); end if;
      if v_danno > 0 and (st#>>'{boss,stordito}')::boolean then v_danno := v_danno * 2; st := jsonb_set(st, '{boss,stordito}', 'false'); v_extra := ' (stordito: danni doppi)'; end if;
      if v_danno > 0 and (st#>>'{boss,in_alto}')::boolean then st := jsonb_set(st, '{boss,in_alto}', 'false'); end if;
      st := jsonb_set(st, '{boss,cuori}', to_jsonb(greatest(0, (st#>>'{boss,cuori}')::int - v_danno)));
      if v_danno > 0 then e.colpi_boss := e.colpi_boss + 1; end if;
      v_testo := h.name || ' attacca ' || (d#>>'{boss,nome}') || ' con ' || p_arg || ': '
        || case when v_danno = 1 then '-1 cuore' || v_extra || '!' when v_danno > 1 then '-' || v_danno || ' cuori' || v_extra || '!' else 'mancato.' end
        || case when v_esito in ('fallimento', 'parziale') then ' Perde 1 cuore.' else '' end;
      v_extra := '';
      if (st#>>'{boss,cuori}')::int > 0 then
        -- il boss risponde
        -- riprende fiato solo se l'eroe lo ha mancato
        select a into v_az from jsonb_array_elements(d#>'{boss,azioni}') a
          where v_danno = 0 or a->>'tipo' <> 'cura' order by random() limit 1;
        v_testo := v_testo || ' ' || (d#>>'{boss,nome}') || ': ' || (v_az->>'testo');
        if v_az->>'tipo' = 'colpo' then
          if v_esito = 'molto' or v_esito = 'successo' then v_testo := v_testo || ' Lo schiva!';
          else perform applica_effetti(p_hero, '{"cuori":-1}'); v_testo := v_testo || ' -1 cuore.'; end if;
        elsif v_az->>'tipo' = 'polvere' then e.malus := 1;
        elsif v_az->>'tipo' = 'vola' then st := jsonb_set(st, '{boss,in_alto}', 'true');
        elsif v_az->>'tipo' = 'cura' then st := jsonb_set(st, '{boss,cuori}', to_jsonb(least((d#>>'{boss,cuori}')::int, (st#>>'{boss,cuori}')::int + 1)));
        end if;
      end if;

    elsif s#>>'{sfida,tipo}' = 'enigma' and not (ss->>'risolta')::boolean then
      v_tipo := 'enigma';
      if not (s#>'{sfida,attributi}') ? p_arg then raise exception 'Qui non serve questo attributo'; end if;
      v_m := (ss->>'progresso')::int + case v_esito when 'molto' then 2 when 'successo' then 1 when 'parziale' then 1 else 0 end;
      if v_esito = 'fallimento' and coalesce((s#>>'{sfida,azzera}')::boolean, false) then v_m := 0; end if;
      if v_esito in ('fallimento', 'parziale') and coalesce((s#>>'{sfida,pericolosa}')::boolean, false) then
        perform applica_effetti(p_hero, '{"cuori":-1}'); v_extra := ' Perde 1 cuore.';
      end if;
      st := jsonb_set(st, array['stanze', k, 'progresso'], to_jsonb(least(v_m, (s#>>'{sfida,serve}')::int)));
      v_testo := h.name || ' prova con ' || p_arg || ': ' || case v_esito when 'fallimento' then 'non funziona' else 'ci siamo quasi' end
        || ' (' || least(v_m, (s#>>'{sfida,serve}')::int) || '/' || (s#>>'{sfida,serve}') || ').' || v_extra;
      if v_m >= (s#>>'{sfida,serve}')::int then
        st := jsonb_set(st, array['stanze', k, 'risolta'], 'true');
        v_testo := h.name || ' risolve: ' || (s#>>'{sfida,testo}') || v_extra;
      end if;
    else
      raise exception 'Qui non c''è niente da risolvere';
    end if;

  elsif p_azione in ('chiave', 'bomba') and p_arg ~ '^\d+$' then
    v_i := p_arg::int; p := d->'porte'->v_i;
    if p is null or not (p->>'a' = k or p->>'b' = k) or not (st->'porte'->v_i->>'scoperta')::boolean then raise exception 'Porta sconosciuta'; end if;
    if (st->'porte'->v_i->>'aperta')::boolean then raise exception 'È già aperta'; end if;
    if p_azione = 'chiave' then
      if p->>'tipo' = 'chiave' then
        if h.chiavi < 1 then raise exception 'Non hai chiavi'; end if;
        perform applica_effetti(p_hero, '{"chiavi":-1}');
        v_testo := h.name || ' apre la porta con una chiave.';
      elsif p->>'tipo' = 'boss' then
        if not e.chiave_boss then raise exception 'Serve la chiave del boss'; end if;
        e.chiave_boss := false;
        v_testo := h.name || ' apre la grande porta con la chiave del boss.';
      else raise exception 'Questa porta non ha una serratura'; end if;
    else
      if p->>'tipo' <> 'crepata' then raise exception 'Una bomba qui non serve'; end if;
      if h.bombe < 1 then raise exception 'Non hai bombe'; end if;
      perform applica_effetti(p_hero, '{"bombe":-1}');
      v_testo := h.name || ' fa saltare il muro crepato con una bomba!';
    end if;
    st := jsonb_set(st, array['porte', v_i::text, 'aperta'], 'true');
    v_tipo := 'porta';

  elsif p_azione = 'bomba' then
    if h.bombe < 1 then raise exception 'Non hai bombe'; end if;
    if s#>>'{sfida,tipo}' = 'enigma' and coalesce((s#>>'{sfida,bomba}')::boolean, false) and not (ss->>'risolta')::boolean then
      st := jsonb_set(st, array['stanze', k, 'risolta'], 'true');
      st := jsonb_set(st, array['stanze', k, 'progresso'], s#>'{sfida,serve}');
      v_testo := h.name || ' usa una bomba: ' || (s#>>'{sfida,testo}');
    elsif s#>>'{sfida,tipo}' = 'mostri' and v_vivi then
      select i - 1 into v_m from jsonb_array_elements_text(ss->'mostri') with ordinality x(v, i) where v::int > 0 order by i limit 1;
      st := jsonb_set(st, array['stanze', k, 'mostri', v_m::text], to_jsonb(greatest(0, (ss->'mostri'->>v_m)::int - 1)));
      v_testo := h.name || ' lancia una bomba contro ' || (s#>>array['sfida', 'mostri', v_m::text, 'nome']) || ': colpito!';
    elsif s#>>'{sfida,tipo}' = 'boss' and v_vivi then
      v_danno := case when (st#>>'{boss,stordito}')::boolean then 2 else 1 end;
      st := jsonb_set(st, '{boss,stordito}', 'false');
      st := jsonb_set(st, '{boss,cuori}', to_jsonb(greatest(0, (st#>>'{boss,cuori}')::int - v_danno)));
      e.colpi_boss := e.colpi_boss + 1;
      v_testo := h.name || ' lancia una bomba contro ' || (d#>>'{boss,nome}') || case when v_danno = 1 then ': -1 cuore!' else ': -2 cuori!' end;
    else raise exception 'Una bomba qui non serve'; end if;
    perform applica_effetti(p_hero, '{"bombe":-1}');
    v_tipo := 'bomba';

  elsif p_azione = 'vaso' then
    if v_vivi then raise exception 'Prima i mostri!'; end if;
    if (ss->>'vasi')::int < 1 then raise exception 'Non ci sono vasi da rompere'; end if;
    st := jsonb_set(st, array['stanze', k, 'vasi'], to_jsonb((ss->>'vasi')::int - 1));
    r := 1 + floor(random() * 4)::int;
    if r = 4 then perform applica_effetti(p_hero, '{"bombe":1}'); v_testo := h.name || ' rompe un vaso: dentro c''è una bomba!';
    else
      v_m := 1 + floor(random() * 4)::int;
      perform applica_effetti(p_hero, jsonb_build_object('gemme', v_m));
      v_testo := h.name || ' rompe un vaso: ' || v_m || case when v_m = 1 then ' gemma!' else ' gemme!' end;
    end if;
    v_tipo := 'vaso';

  elsif p_azione = 'forziere' then
    if ss->>'forziere' is distinct from 'chiuso' then raise exception 'Qui non c''è un forziere da aprire'; end if;
    if not _stanza_libera(d, st, k) and (v_vivi or coalesce((s#>>'{forziere,dopo}')::boolean, false)) then raise exception 'Prima supera la sfida della stanza'; end if;
    st := jsonb_set(st, array['stanze', k, 'forziere'], '"aperto"');
    v_premio := s#>'{forziere,premio}';
    if v_premio ? 'chiave_boss' then
      e.chiave_boss := true; v_testo := h.name || ' apre il forziere: la chiave del boss!';
    elsif v_premio ? 'oggetto' then
      perform applica_effetti(p_hero, jsonb_build_object('oggetti_add', jsonb_build_array(v_premio->>'oggetto')));
      v_testo := h.name || ' apre il forziere: ' || (v_premio->>'oggetto') || '!';
    else
      perform applica_effetti(p_hero, v_premio || case when v_premio ? 'cuori_max' then '{"cuori":99}'::jsonb
                                                        when v_premio ? 'energie_max' then '{"energie":99}'::jsonb else '{}'::jsonb end);
      v_testo := h.name || ' apre il forziere: ' || case
        when v_premio ? 'chiavi' then 'una chiave!'
        when v_premio ? 'gemme' then (v_premio->>'gemme') || ' gemme!'
        when v_premio ? 'cuori_max' then 'un contenitore di cuori!'
        when v_premio ? 'energie_max' then 'un contenitore di energie!' else 'un tesoro!' end;
    end if;
    v_tipo := 'forziere';

  elsif p_azione = 'mangia' then
    if p_arg = 'spuntino' then
      if h.spuntini < 1 then raise exception 'Non hai spuntini'; end if;
      perform applica_effetti(p_hero, '{"spuntini":-1,"cuori":1,"energie":1}');
    elsif p_arg = 'pasto' then
      if h.pasti < 1 then raise exception 'Non hai pasti'; end if;
      perform applica_effetti(p_hero, '{"pasti":-1,"cuori":3,"energie":3}');
    else raise exception 'Cosa vuoi mangiare?'; end if;
    v_tipo := 'mangia'; v_testo := h.name || ' mangia ' || case when p_arg = 'pasto' then 'un pasto.' else 'uno spuntino.' end;

  elsif p_azione = 'oggetto' then
    -- oggetto speciale (pag. 30): costa 1 energia; la Lanterna illumina, la debolezza del boss lo stordisce
    if h.energie < 1 then raise exception 'Ti serve 1 energia'; end if;
    if s#>>'{sfida,tipo}' = 'boss' and v_vivi and h.oggetti ? (d#>>'{boss,debolezza}') then
      st := jsonb_set(st, '{boss,stordito}', 'true');
      v_testo := h.name || ' usa ' || (d#>>'{boss,debolezza}') || ': ' || (d#>>'{boss,nome}') || ' è stordito! Il prossimo colpo vale doppio.';
    elsif coalesce((s->>'buio')::boolean, false) and not (ss->>'luce')::boolean and h.oggetti ? 'Lanterna' then
      st := jsonb_set(st, array['stanze', k, 'luce'], 'true');
      v_testo := h.name || ' accende la Lanterna: la stanza è illuminata.';
    else raise exception 'Qui non serve'; end if;
    perform applica_effetti(p_hero, '{"energie":-1}');
    v_tipo := 'oggetto';

  else
    raise exception 'Mossa sconosciuta';
  end if;

  -- una sfida appena superata apre le porte sbarrate che dipendono da lei
  if _stanza_libera(d, st, k) and not _stanza_libera(d, seg.stato, k) then
    for p, v_i in select x.p, x.i - 1 from jsonb_array_elements(d->'porte') with ordinality x(p, i) where x.p->>'apre' = k loop
      st := jsonb_set(st, array['porte', v_i::text, 'aperta'], 'true');
      v_testo := v_testo || ' Si apre un passaggio!';
    end loop;
    if s#>>'{sfida,tipo}' = 'mostri' then
      v_testo := v_testo || ' La stanza è libera.';
      if coalesce((s#>>'{sfida,chiave}')::boolean, false) then
        perform applica_effetti(p_hero, '{"chiavi":1}'); v_testo := v_testo || ' L''ultimo mostro lascia cadere una chiave!';
      end if;
    end if;
  end if;

  if v_tipo not in ('vaso', 'forziere') then e.mosse := e.mosse + 1; end if;
  select * into h from heroes where id = p_hero;
  if h.cuori <= 0 then e.svenuto := oggi; v_testo := v_testo || ' ' || h.name || ' sviene!'; end if;
  update eroi_dungeon set stanza = e.stanza, prima = e.prima, giorno = e.giorno, mosse = e.mosse, svenuto = e.svenuto,
    malus = e.malus, colpi_boss = e.colpi_boss, chiave_boss = e.chiave_boss where dungeon_id = dg.id and hero_id = p_hero;
  insert into mosse_dungeon (dungeon_id, campaign_id, hero_id, giorno, stanza, tipo, testo, dadi)
  values (dg.id, h.campaign_id, p_hero, oggi, k, v_tipo, v_testo, v_dadi);

  -- boss abbattuto: +10 gemme e un contenitore di cuori a chi l'ha colpito, +5 gemme al colpo finale
  if d->'boss' is not null and coalesce((seg.stato#>>'{boss,cuori}')::int, 0) > 0 and (st#>>'{boss,cuori}')::int <= 0 then
    perform applica_effetti(x.hero_id, '{"gemme":10,"cuori_max":1,"cuori":99}') from eroi_dungeon x where x.dungeon_id = dg.id and x.colpi_boss > 0;
    perform applica_effetti(p_hero, '{"gemme":5}');
    update dungeoni set stato = 'completato', finale = p_hero where id = dg.id;
    insert into mosse_dungeon (dungeon_id, campaign_id, hero_id, giorno, stanza, tipo, testo)
    values (dg.id, h.campaign_id, p_hero, oggi, k, 'vittoria', (d#>>'{boss,nome}') || ' è sconfitto! Colpo finale di ' || h.name || '.');
    v_extra := 'vittoria';
  end if;

  update dungeoni_segreti set stato = st where dungeon_id = dg.id;
  update dungeoni set vista = _vista_dungeon(d, st) where id = dg.id;
  return jsonb_build_object('testo', v_testo, 'dadi', to_jsonb(v_dadi), 'risultato', (t->>'risultato')::int, 'esito', v_esito, 'mosse', e.mosse,
    'vittoria', v_extra = 'vittoria', 'svenuto', h.cuori <= 0);
end $$;

-- ---------- debug: solo l'account Test, nelle campagne dove ha un eroe ----------
create or replace function public.debug_dungeon(p_campaign uuid, p_azione text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_def jsonb; v_st jsonb; v_id uuid;
begin
  if coalesce(auth.jwt()->>'email', '') <> 'test@always-on-cerulea.app' then raise exception 'Solo per il debug'; end if;
  if not exists (select 1 from heroes where campaign_id = p_campaign and player_id = auth.uid()) then raise exception 'Non hai un eroe in questa campagna'; end if;
  if p_azione = 'mosse' then  -- ridà le 3 mosse di oggi e risveglia
    update eroi_dungeon x set mosse = 0, svenuto = null from heroes h
      where x.hero_id = h.id and h.player_id = auth.uid() and x.campaign_id = p_campaign;
    return jsonb_build_object('ok', true);
  end if;
  v_def := _dungeon_pronto(p_azione);
  if v_def is null then raise exception 'Azione sconosciuta'; end if;
  update dungeoni set stato = 'chiuso' where campaign_id = p_campaign and stato = 'aperto';
  v_st := _stato_iniziale(v_def);
  insert into dungeoni (campaign_id, nome, intro, apre, chiude, vista)
  values (p_campaign, v_def->>'nome', v_def->>'intro', oggi, oggi + 6, _vista_dungeon(v_def, v_st)) returning id into v_id;
  insert into dungeoni_segreti values (v_id, p_campaign, v_def, v_st);
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public._dungeon_pronto(text), public._dungeon_valido(jsonb), public._stato_iniziale(jsonb),
  public._stanza_libera(jsonb, jsonb, text), public._vista_dungeon(jsonb, jsonb),
  public.apri_dungeon(uuid, text, jsonb, int), public.chiudi_dungeon(uuid), public.mossa_dungeon(uuid, text, text),
  public.debug_dungeon(uuid, text)
  from public, anon, authenticated;
grant execute on function public.apri_dungeon(uuid, text, jsonb, int), public.chiudi_dungeon(uuid),
  public.mossa_dungeon(uuid, text, text), public.debug_dungeon(uuid, text) to authenticated;

alter publication supabase_realtime add table public.dungeoni, public.eroi_dungeon, public.mosse_dungeon;
