-- =====================================================================
-- Always On Cerulea · schema completo del database Supabase
-- Esportato dal progetto vivo il 20/12/2026. Si esegue tutto in un colpo
-- nell'SQL editor di un progetto Supabase NUOVO (vuoto).
-- Dopo: vedi CLONARE.md (chiavi VAPID, cron_secret, Edge Function, cron).
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------- funzione usata da un vincolo di heroes: va creata prima ----------
CREATE OR REPLACE FUNCTION public.aspetto_valido(a jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select jsonb_typeof(a) = 'object'
    and (a->>'tipo') ~ '^[12]$'
    and (a->>'acconciatura') ~ '^[1-3]$'
    and (a->>'corporatura') ~ '^[1-3]$'
    and (a->>'colore') ~ '^[1-8]$'
    and (select count(*) from jsonb_object_keys(a)) = 4
$function$;

-- ============================ TABELLE ============================

-- segreti del server (chiavi VAPID per le push, segreto del cron). RLS attiva e nessuna policy: li legge solo il service role.
create table public.app_secrets (
  key text primary key,
  value text not null
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Avventuriero',
  created_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  master_id uuid not null references auth.users(id) on delete cascade,
  join_code text not null unique default upper(substr(md5((random())::text), 1, 6)),
  created_at timestamptz not null default now(),
  ultima_sessione timestamptz,
  posizione text check (posizione ~ '^[A-H]([1-9]|1[0-6])$')   -- casella del gruppo sulla mappa 8x16
);

create table public.heroes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  stirpe text not null default 'Elfo',
  forza integer not null default 1,
  coraggio integer not null default 1,
  intuito integer not null default 1,
  cuori_max integer not null default 3,
  cuori integer not null default 3,
  energie_max integer not null default 3,
  energie integer not null default 3,
  gemme integer not null default 15,
  chiavi integer not null default 0,
  spuntini integer not null default 0,
  pasti integer not null default 0,
  frammenti integer not null default 0,
  borsa_grande boolean not null default false,
  oggetti jsonb not null default '[]',
  segni jsonb not null default '[]',
  capelli text,
  abiti text,
  note text,
  created_at timestamptz not null default now(),
  aspetto jsonb not null default '{"tipo": 1, "colore": 1, "corporatura": 1, "acconciatura": 1}',
  curiosita text[] not null default '{}',
  constraint heroes_campaign_id_player_id_key unique (campaign_id, player_id),
  constraint aspetto_valido check (public.aspetto_valido(aspetto))
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  luogo text,
  scenario text not null,
  opzioni jsonb not null default '[]',          -- [{testo, attributo?}]
  risposta_libera boolean not null default true,
  stato text not null default 'in_attesa' check (stato in ('in_attesa', 'risposto', 'risolto')),
  scelta integer,
  testo_libero text,
  tiro jsonb,
  esito text,
  effetti jsonb,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  resolved_at timestamptz
);

-- esiti preparati dal master, nascosti al giocatore, uno per opzione:
-- {esito:{testo,effetti}} oppure {esiti:{fallimento:{...},parziale:{...},successo:{...},critico:{...}}} se l'opzione ha un tiro
create table public.events_segreti (
  event_id uuid primary key references public.events(id) on delete cascade,
  esiti jsonb not null default '[]'
);

create table public.minigiochi (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.heroes(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  giorno date not null,
  gioco text not null check (gioco in ('cespugli', 'rocce', 'luci', 'pesca', 'scava', 'ghiaccio', 'oste', 'bivacco')),
  casella integer not null check (casella between 0 and 5),
  premio jsonb not null default '{}',
  serie integer not null default 1,
  created_at timestamptz not null default now(),
  stato text not null default 'fine' check (stato in ('in_corso', 'fine')),
  passi integer not null default 0,
  dati jsonb not null default '{}',
  riposo boolean not null default false,
  constraint minigiochi_hero_id_giorno_key unique (hero_id, giorno)
);

create table public.obiettivi_gruppo (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  settimana date not null,
  created_at timestamptz not null default now(),
  primary key (campaign_id, settimana)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.tesori (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade,
  casella text not null check (casella ~ '^[A-H]([1-9]|1[0-6])$'),
  descrizione text not null check (length(descrizione) between 1 and 80),
  gemme integer not null default 0 check (gemme between 0 and 50),
  trovato_da uuid references public.heroes(id) on delete set null,
  trovato_il timestamptz,
  avvisato boolean not null default false
);

create table public.strade (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  opzioni jsonb not null,               -- [{casella, indizio}]
  aperta boolean not null default true,
  scelta text,
  created_at timestamptz not null default now()
);

create table public.voti_strada (
  strada_id uuid not null references public.strade(id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  casella text not null,
  primary key (strada_id, hero_id)
);

create table public.bestie (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  nome text not null check (length(nome) between 1 and 40),
  pv_max integer not null check (pv_max between 5 and 500),
  pv integer not null,
  stato text not null default 'viva' check (stato in ('viva', 'sconfitta', 'fuggita')),
  scudi integer not null default 0,
  debole uuid references public.heroes(id) on delete set null,
  inizio date not null default ((now() at time zone 'Europe/Rome'))::date,
  controllato date not null default ((now() at time zone 'Europe/Rome'))::date,
  finale uuid references public.heroes(id) on delete set null,
  created_at timestamptz not null default now(),
  avvisata boolean not null default false
);

create table public.colpi_bestia (
  bestia_id uuid not null references public.bestie(id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  giorno date not null,
  attributo text not null,
  dadi integer[] not null,
  danno integer not null,
  primary key (bestia_id, hero_id, giorno)
);

-- ============================ INDICI ============================
create index events_hero_id_stato_idx on public.events (hero_id, stato);
create index events_campaign_id_created_at_idx on public.events (campaign_id, created_at desc);
create index minigiochi_campaign_id_created_at_idx on public.minigiochi (campaign_id, created_at desc);
create unique index strade_una_aperta on public.strade (campaign_id) where aperta;
create unique index bestie_una_viva on public.bestie (campaign_id) where stato = 'viva';

-- ============================ FUNZIONI ============================

CREATE OR REPLACE FUNCTION public.is_master(c uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select exists(select 1 from campaigns where id = c and master_id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.is_member(c uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select exists(select 1 from campaigns where id = c and master_id = auth.uid())
      or exists(select 1 from heroes where campaign_id = c and player_id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.controlla_codice(p_code text)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select name from campaigns where join_code = upper(trim(p_code)) limit 1;
$function$;

-- il giocatore può aggiornare il suo eroe dall'app (cuori, gemme, oggetti…) ma non questi campi
CREATE OR REPLACE FUNCTION public.blocca_campi_eroe()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
begin
  -- solo le modifiche dirette dall'app (ruolo authenticated); le funzioni del server girano come owner
  if current_user = 'authenticated' and not is_master(old.campaign_id) and (
     (new.name, new.stirpe, new.forza, new.coraggio, new.intuito, new.cuori_max, new.energie_max,
      new.frammenti, new.segni, new.borsa_grande, new.campaign_id, new.player_id)
     is distinct from
     (old.name, old.stirpe, old.forza, old.coraggio, old.intuito, old.cuori_max, old.energie_max,
      old.frammenti, old.segni, old.borsa_grande, old.campaign_id, old.player_id)) then
    raise exception 'Solo il master può modificare questi valori';
  end if;
  return new;
end $function$;

-- applica un oggetto effetti {gemme:+1, cuori:-1, oggetti_add:[...], ...} a un eroe, senza scendere sotto 0
CREATE OR REPLACE FUNCTION public.applica_effetti(p_hero uuid, e jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare k text; o text;
begin
  if e is null then return; end if;
  update heroes set
    cuori_max   = greatest(1, cuori_max   + coalesce((e->>'cuori_max')::int, 0)),
    energie_max = greatest(0, energie_max + coalesce((e->>'energie_max')::int, 0)),
    gemme     = greatest(0, gemme     + coalesce((e->>'gemme')::int, 0)),
    chiavi    = greatest(0, chiavi    + coalesce((e->>'chiavi')::int, 0)),
    spuntini  = greatest(0, spuntini  + coalesce((e->>'spuntini')::int, 0)),
    pasti     = greatest(0, pasti     + coalesce((e->>'pasti')::int, 0)),
    frammenti = greatest(0, frammenti + coalesce((e->>'frammenti')::int, 0))
  where id = p_hero;
  update heroes set
    cuori   = least(cuori_max,   greatest(0, cuori   + coalesce((e->>'cuori')::int, 0) + coalesce((e->>'cuori_max')::int, 0))),
    energie = least(energie_max, greatest(0, energie + coalesce((e->>'energie')::int, 0) + coalesce((e->>'energie_max')::int, 0)))
  where id = p_hero;
  for o in select jsonb_array_elements_text(coalesce(e->'oggetti_add','[]'::jsonb)) loop
    update heroes set oggetti = oggetti || to_jsonb(o) where id = p_hero;
  end loop;
  for o in select jsonb_array_elements_text(coalesce(e->'oggetti_remove','[]'::jsonb)) loop
    update heroes set oggetti = coalesce((select jsonb_agg(x) from jsonb_array_elements(oggetti) x where x #>> '{}' <> o), '[]'::jsonb) where id = p_hero;
  end loop;
  for o in select jsonb_array_elements_text(coalesce(e->'segni_add','[]'::jsonb)) loop
    update heroes set segni = segni || to_jsonb(o) where id = p_hero;
  end loop;
  for o in select jsonb_array_elements_text(coalesce(e->'segni_remove','[]'::jsonb)) loop
    update heroes set segni = coalesce((select jsonb_agg(x) from jsonb_array_elements(segni) x where x #>> '{}' <> o), '[]'::jsonb) where id = p_hero;
  end loop;
end $function$;

-- tiro di N d4: si tiene il più alto (con 0 dadi: 2 dadi e si tiene il più basso).
-- 1-2 fallimento, 3 parziale, 4 successo; due 4 = molto riuscita
CREATE OR REPLACE FUNCTION public.tiro_azione(n integer)
 RETURNS jsonb LANGUAGE sql SET search_path TO 'public'
AS $function$
  with d as (select array_agg((1 + floor(random()*4))::int) dadi from generate_series(1, case when n < 1 then 2 else n end)),
  r as (select dadi, case when n < 1 then (select min(x) from unnest(dadi) x) else (select max(x) from unnest(dadi) x) end ris,
              (select count(*) from unnest(dadi) x where x = 4) quattro from d)
  select jsonb_build_object('dadi', to_jsonb(dadi), 'risultato', ris,
    'fascia', case when ris <= 2 then 'fallimento' when ris = 3 then 'parziale' else 'successo' end,
    'molto_riuscita', n > 0 and quattro >= 2) from r;
$function$;

CREATE OR REPLACE FUNCTION public.unisciti_campagna(p_code text, p_nome text, p_stirpe text, p_forza integer, p_coraggio integer, p_intuito integer, p_oggetti jsonb, p_capelli text DEFAULT NULL::text, p_abiti text DEFAULT NULL::text, p_aspetto jsonb DEFAULT NULL::jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare c uuid; h uuid; f int; co int;
begin
  if auth.uid() is null then raise exception 'Non autenticato'; end if;
  if p_stirpe not in ('Elfo','Aviano','Geone','Acquariano','Piantide') then raise exception 'Stirpe non valida'; end if;
  if coalesce(length(trim(p_nome)),0) not between 1 and 30 then raise exception 'Nome non valido'; end if;
  if p_aspetto is not null and not aspetto_valido(p_aspetto) then raise exception 'Aspetto non valido'; end if;
  -- togli i modificatori di stirpe e verifica che i valori di base siano 3, 2, 1
  f := p_forza - case p_stirpe when 'Geone' then 1 when 'Piantide' then -1 else 0 end;
  co := p_coraggio - case p_stirpe when 'Geone' then -1 when 'Piantide' then 1 else 0 end;
  if (select array_agg(x order by x) from unnest(array[f, co, p_intuito]) x) <> array[1,2,3] then
    raise exception 'Distribuisci 3, 2 e 1 tra gli attributi';
  end if;
  if jsonb_array_length(coalesce(p_oggetti,'[]'::jsonb)) > 4 then raise exception 'Troppi oggetti'; end if;
  select id into c from campaigns where join_code = upper(trim(p_code));
  if c is null then raise exception 'Codice campagna non valido'; end if;
  insert into heroes (campaign_id, player_id, name, stirpe, forza, coraggio, intuito, oggetti, capelli, abiti, aspetto)
  values (c, auth.uid(), trim(p_nome), p_stirpe, p_forza, p_coraggio, p_intuito, coalesce(p_oggetti,'[]'::jsonb), p_capelli, p_abiti,
    coalesce(p_aspetto, '{"tipo":1,"acconciatura":1,"corporatura":1,"colore":1}'))
  on conflict (campaign_id, player_id) do nothing
  returning id into h;
  if h is null then raise exception 'Hai già un eroe in questa campagna'; end if;
  return h;
end $function$;

-- il giocatore risponde: se il master ha preparato l'esito per quella scelta (e fascia del tiro) si risolve da solo
CREATE OR REPLACE FUNCTION public.rispondi_evento(p_event uuid, p_scelta integer, p_testo text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare ev events; h heroes; opt jsonb; seg jsonb; attr text; n int; t jsonb; es jsonb;
begin
  select * into ev from events where id = p_event for update;
  if ev.id is null then raise exception 'Evento inesistente'; end if;
  select * into h from heroes where id = ev.hero_id;
  if h.player_id <> auth.uid() then raise exception 'Non è il tuo evento'; end if;
  if ev.stato <> 'in_attesa' then raise exception 'Hai già risposto'; end if;

  if p_scelta is not null then
    opt := ev.opzioni -> p_scelta;
    if opt is null then raise exception 'Scelta non valida'; end if;
    select esiti -> p_scelta into seg from events_segreti where event_id = p_event;
    attr := opt->>'attributo';
    if attr in ('forza','coraggio','intuito') then
      n := case attr when 'forza' then h.forza when 'coraggio' then h.coraggio else h.intuito end;
      t := tiro_azione(n) || jsonb_build_object('attributo', attr, 'n', n);
      es := seg->'esiti'->(t->>'fascia');
      -- due 4: vale l'esito speciale, se il master l'ha scritto
      if (t->>'molto_riuscita')::boolean and coalesce(seg->'esiti'->'critico'->>'testo','') <> '' then
        es := seg->'esiti'->'critico';
      end if;
    else
      es := seg->'esito';
    end if;
  elsif not ev.risposta_libera then
    raise exception 'Devi scegliere un''opzione';
  elsif coalesce(trim(p_testo),'') = '' then
    raise exception 'Scrivi cosa fai';
  end if;

  if es is not null and coalesce(es->>'testo','') <> '' then
    perform applica_effetti(h.id, es->'effetti');
    update events set stato='risolto', scelta=p_scelta, testo_libero=p_testo, tiro=t,
      esito=es->>'testo', effetti=es->'effetti', responded_at=now(), resolved_at=now()
    where id = p_event;
  else
    update events set stato='risposto', scelta=p_scelta, testo_libero=p_testo, tiro=t, responded_at=now()
    where id = p_event;
  end if;
  return (select to_jsonb(e) from events e where id = p_event);
end $function$;

CREATE OR REPLACE FUNCTION public.risolvi_evento(p_event uuid, p_esito text, p_effetti jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare ev events;
begin
  select * into ev from events where id = p_event for update;
  if ev.id is null or not is_master(ev.campaign_id) then raise exception 'Solo il master può risolvere'; end if;
  if ev.stato = 'risolto' then raise exception 'Evento già risolto'; end if;
  perform applica_effetti(ev.hero_id, p_effetti);
  update events set stato='risolto', esito=p_esito, effetti=p_effetti, resolved_at=now(),
    responded_at = coalesce(responded_at, now())
  where id = p_event;
  return (select to_jsonb(e) from events e where id = p_event);
end $function$;

-- tabella dei premi dei minigiochi: solo il server la usa (niente execute per i client)
CREATE OR REPLACE FUNCTION public.esito_minigioco(p_gioco text, p_mossa integer, p_passi integer DEFAULT 0, p_dati jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
declare
  r float := random(); premio jsonb := '{}'; dati jsonb := '{}'; passi int := p_passi;
  fine boolean := true; perso boolean := false; tu int[]; oste int[];
begin
  if p_passi not between 0 and 4 then raise exception 'Giocata non valida'; end if;
  case p_gioco
  when 'cespugli', 'rocce', 'luci' then  -- media 0,95
    premio := case when r < .28 then '{}'::jsonb when r < .73 then '{"gemme":1}' when r < .94 then '{"gemme":2}'
                   when r < .99 then '{"spuntini":1}' else '{"chiavi":1}' end;
  when 'pesca' then  -- mossa 1 = il pesce è stato preso in tempo; media 1,1 (premia la mano)
    if p_mossa = 1 then
      premio := case when r < .18 then '{}'::jsonb when r < .65 then '{"gemme":1}' when r < .90 then '{"gemme":2}'
                     when r < .98 then '{"spuntini":1}' else '{"chiavi":1}' end;
    end if;
  when 'oste' then  -- media 1,0
    -- passo 0: un dado a testa; passo 1: mossa 0 prudente (1/1/0), mossa 1 raddoppia (3/0/-2); media 1,0 giocando bene
    if p_passi = 0 then
      tu := array[1 + floor(random() * 4)::int]; oste := array[1 + floor(random() * 4)::int];
      fine := false; passi := 1;
      dati := jsonb_build_object('tu', tu, 'oste', oste);
    else
      tu := array[(p_dati->'tu'->>0)::int, 1 + floor(random() * 4)::int];
      oste := array[(p_dati->'oste'->>0)::int, 1 + floor(random() * 4)::int];
      premio := case when p_mossa = 1 then
          case sign((tu[1] + tu[2]) - (oste[1] + oste[2])) when 1 then '{"gemme":3}'::jsonb when 0 then '{}' else '{"gemme":-2}' end
        else case sign((tu[1] + tu[2]) - (oste[1] + oste[2])) when -1 then '{}'::jsonb else '{"gemme":1}' end end;
      dati := jsonb_build_object('tu', tu, 'oste', oste, 'raddoppio', p_mossa = 1);
    end if;
  when 'bivacco' then  -- 0 legna (0,9), 1 caccia (0,85), 2 riposo (0,55 ma sicuro)
    premio := case p_mossa
      when 0 then case when r < .5 then '{"gemme":1}'::jsonb when r < .7 then '{"gemme":2}' else '{}' end
      when 1 then case when r < .40 then '{"spuntini":1}'::jsonb when r < .55 then '{"pasti":1}' else '{}' end
      else case when r < .7 then '{"energie":1}'::jsonb when r < .9 then '{"energie":2}' else '{}' end end;
  when 'scava', 'ghiaccio' then
    if p_mossa = 1 then
      passi := passi + 1;
      -- rischio crescente a ogni colpo: 20, 35, 45, 55, 65% (stessi valori di RISCHIO in app.js); il meglio è fermarsi a 2 (media 1,04)
      if r < (array[.20, .35, .45, .55, .65])[passi] then perso := true;
      else fine := passi >= 5; end if;
    end if;
    if not perso and passi > 0 then premio := jsonb_build_object('gemme', passi); end if;
  else raise exception 'Gioco sconosciuto';
  end case;
  return jsonb_build_object('premio', premio, 'fine', fine, 'perso', perso, 'passi', passi, 'dati', dati);
end $function$;

-- minigioco del giorno: una partita al giorno (ora di Roma), serie con un giorno di riposo a settimana,
-- pesca giudicata sull'orologio del server, curiosità rare, tesoro della settimana, obiettivo di gruppo
CREATE OR REPLACE FUNCTION public.gioca_minigioco(p_hero uuid, p_gioco text, p_casella integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  h heroes; m minigiochi; oggi date := (now() at time zone 'Europe/Rome')::date;
  e jsonb; v_premio jsonb; bonus boolean := false; mossa int := p_casella;
  adesso float := extract(epoch from clock_timestamp()) * 1000; attesa int;
  ieri int; altroieri int; v_riposo boolean := false; nome text; t tesori; gruppo boolean := false; lun date := date_trunc('week', oggi)::date;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid();
  if not found then raise exception 'Eroe non tuo'; end if;
  if p_casella not between 0 and 5 then raise exception 'Giocata non valida'; end if;
  select * into m from minigiochi where hero_id = p_hero and giorno = oggi for update;
  if found then
    if m.stato = 'fine' or m.gioco <> p_gioco then raise exception 'Hai già giocato oggi: torna domani!'; end if;
  else
    select serie into ieri from minigiochi where hero_id = p_hero and giorno = oggi - 1;
    if ieri is null then
      select serie into altroieri from minigiochi where hero_id = p_hero and giorno = oggi - 2;
      v_riposo := altroieri is not null and not exists (select 1 from minigiochi where minigiochi.hero_id = p_hero and minigiochi.riposo and minigiochi.giorno > oggi - 7);
    end if;
    insert into minigiochi (hero_id, campaign_id, giorno, gioco, casella, stato, serie, riposo)
      values (p_hero, h.campaign_id, oggi, p_gioco, p_casella, 'in_corso',
              coalesce(ieri, case when v_riposo then altroieri end, 0) + 1, v_riposo)
      returning * into m;
  end if;
  if p_gioco = 'pesca' then
    if p_casella = 2 then  -- lancio: abbocca tra 1,5 e 4,5 s e resta giù 0,7 s
      attesa := 1500 + floor(random() * 3000)::int;
      update minigiochi set dati = jsonb_build_object('da', adesso + attesa, 'a', adesso + attesa + 700) where id = m.id;
      return jsonb_build_object('attesa', attesa);
    end if;
    if m.dati->>'da' is null then raise exception 'Prima lancia la lenza'; end if;
    mossa := case when adesso between (m.dati->>'da')::float - 150 and (m.dati->>'a')::float + 500 then 1 else 0 end;
  end if;
  e := esito_minigioco(p_gioco, mossa, m.passi, coalesce(m.dati, '{}'));
  v_premio := e->'premio';
  if (e->>'fine')::boolean then
    bonus := m.serie % 7 = 0;
    if bonus then v_premio := v_premio || jsonb_build_object('gemme', coalesce((v_premio->>'gemme')::int, 0) + 3); end if;
    perform applica_effetti(p_hero, v_premio);
    update minigiochi set stato = 'fine', premio = v_premio, passi = (e->>'passi')::int, casella = mossa,
      dati = case when p_gioco = 'pesca' then jsonb_build_object('preso', mossa = 1) else e->'dati' end
      where id = m.id returning * into m;
    if random() < .03 then
      nome := (case p_gioco
        when 'cespugli' then array['Piuma di fagiano dorato', 'Ghianda d''argento']
        when 'rocce' then array['Fossile a spirale', 'Geode viola']
        when 'luci' then array['Lanterna spenta', 'Ampolla di nebbia']
        when 'pesca' then array['Conchiglia che canta', 'Squama iridata']
        when 'scava' then array['Scarabeo di giada', 'Moneta antica']
        when 'ghiaccio' then array['Fiocco eterno', 'Zanna di lupo bianco']
        when 'oste' then array['Dado truccato', 'Boccale inciso']
        else array['Mappa strappata', 'Frammento di stella'] end)[1 + floor(random() * 2)::int];
      if not (nome = any(h.curiosita)) then
        update heroes set curiosita = array_append(curiosita, nome) where id = p_hero;
        update minigiochi set premio = premio || jsonb_build_object('curiosita', nome) where id = m.id returning * into m;
      end if;
    end if;
    -- tesoro della settimana: il gruppo è sulla casella giusta e nessuno l'ha ancora preso
    select t0.* into t from tesori t0 join campaigns c on c.id = t0.campaign_id
      where t0.campaign_id = h.campaign_id and t0.trovato_da is null and t0.casella = c.posizione for update of t0;
    if found then
      update tesori set trovato_da = p_hero, trovato_il = now() where campaign_id = t.campaign_id;
      update heroes set oggetti = coalesce(oggetti, '[]'::jsonb) || to_jsonb(t.descrizione) where id = p_hero;
      if t.gemme > 0 then perform applica_effetti(p_hero, jsonb_build_object('gemme', t.gemme)); end if;
      update minigiochi set premio = premio || jsonb_build_object('tesoro', t.descrizione, 'tesoro_gemme', t.gemme) where id = m.id returning * into m;
    end if;
    -- obiettivo di gruppo della settimana: tutti gli eroi della campagna con almeno 5 partite finite
    if not exists (select 1 from heroes x where x.campaign_id = h.campaign_id
                   and (select count(*) from minigiochi y where y.hero_id = x.id and y.stato = 'fine' and y.giorno between lun and lun + 6) < 5) then
      insert into obiettivi_gruppo (campaign_id, settimana) values (h.campaign_id, lun) on conflict do nothing;
      if found then
        gruppo := true;
        perform applica_effetti(x.id, '{"chiavi":1}') from heroes x where x.campaign_id = h.campaign_id;
      end if;
    end if;
  else
    update minigiochi set premio = v_premio, passi = (e->>'passi')::int, dati = case when e->'dati' = '{}' then dati else e->'dati' end where id = m.id returning * into m;
  end if;
  return to_jsonb(m) || jsonb_build_object('bonus', bonus, 'perso', e->'perso', 'gruppo', gruppo);
end $function$;

-- prova dei minigiochi senza premi veri: solo per l'account di test
CREATE OR REPLACE FUNCTION public.prova_minigioco(p_gioco text, p_mossa integer, p_passi integer, p_dati jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if coalesce(auth.jwt()->>'email', '') <> 'test@always-on-cerulea.app' then raise exception 'Solo per il debug'; end if;
  return esito_minigioco(p_gioco, p_mossa, p_passi, coalesce(p_dati, '{}'));
end $function$;

-- ===== Scelta della strada =====
create or replace function public._decidi_strada(p_strada uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_scelta text; v_camp uuid;
begin
  select campaign_id into v_camp from strade where id = p_strada and aperta for update;
  if not found then return null; end if;
  select v.casella into v_scelta from voti_strada v where v.strada_id = p_strada
    group by v.casella order by count(*) desc, random() limit 1;
  if v_scelta is null then  -- nessun voto: a sorte tra le opzioni
    select o->>'casella' into v_scelta from strade s, jsonb_array_elements(s.opzioni) o where s.id = p_strada order by random() limit 1;
  end if;
  update strade set aperta = false, scelta = v_scelta where id = p_strada;
  update campaigns set posizione = v_scelta where id = v_camp;
  return v_scelta;
end $$;

create or replace function public.proponi_strada(p_campaign uuid, p_opzioni jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; o jsonb;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  if jsonb_typeof(p_opzioni) <> 'array' or jsonb_array_length(p_opzioni) not between 2 and 3 then raise exception 'Servono 2 o 3 strade'; end if;
  for o in select * from jsonb_array_elements(p_opzioni) loop
    if coalesce(o->>'casella', '') !~ '^[A-H]([1-9]|1[0-6])$' then raise exception 'Casella non valida: %', o->>'casella'; end if;
    if length(coalesce(o->>'indizio', '')) > 80 then raise exception 'Indizio troppo lungo'; end if;
  end loop;
  update strade set aperta = false where campaign_id = p_campaign and aperta;  -- sostituisce quella vecchia
  insert into strade (campaign_id, opzioni) values (p_campaign, p_opzioni) returning id into v_id;
  return v_id;
end $$;

create or replace function public.vota_strada(p_strada uuid, p_hero uuid, p_casella text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s strade; v_tot int; v_voti int; v_scelta text;
begin
  select * into s from strade where id = p_strada and aperta;
  if not found then raise exception 'La votazione è chiusa'; end if;
  if not exists (select 1 from heroes where id = p_hero and player_id = auth.uid() and campaign_id = s.campaign_id) then raise exception 'Eroe non tuo'; end if;
  if not exists (select 1 from jsonb_array_elements(s.opzioni) o where o->>'casella' = p_casella) then raise exception 'Strada non valida'; end if;
  insert into voti_strada (strada_id, hero_id, campaign_id, casella) values (p_strada, p_hero, s.campaign_id, p_casella)
    on conflict (strada_id, hero_id) do update set casella = excluded.casella;
  select count(*) into v_tot from heroes where campaign_id = s.campaign_id;
  select count(*) into v_voti from voti_strada where strada_id = p_strada;
  if v_voti >= v_tot then v_scelta := _decidi_strada(p_strada); end if;
  return jsonb_build_object('voti', v_voti, 'eroi', v_tot, 'scelta', v_scelta);
end $$;

create or replace function public.chiudi_strada(p_strada uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from strade s join campaigns c on c.id = s.campaign_id where s.id = p_strada and c.master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  return _decidi_strada(p_strada);
end $$;

-- ===== Bestia della settimana =====
create or replace function public.evoca_bestia(p_campaign uuid, p_nome text, p_pv int) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  update bestie set stato = 'fuggita' where campaign_id = p_campaign and stato = 'viva';
  insert into bestie (campaign_id, nome, pv_max, pv) values (p_campaign, trim(p_nome), p_pv, p_pv) returning id into v_id;
  return v_id;
end $$;

-- contrattacchi dei giorni passati e fuga dopo 7 giorni; chiamata a ogni attacco
create or replace function public._aggiorna_bestia(p_bestia uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bestie; oggi date := (now() at time zone 'Europe/Rome')::date; g date;
begin
  select * into b from bestie where id = p_bestia and stato = 'viva' for update;
  if not found then return; end if;
  g := b.controllato;
  while g < oggi loop
    -- qualcuno non ha attaccato il giorno g: la bestia contrattacca tutto il gruppo (uno scudo la ferma)
    if exists (select 1 from heroes h where h.campaign_id = b.campaign_id
               and not exists (select 1 from colpi_bestia c where c.bestia_id = b.id and c.hero_id = h.id and c.giorno = g)) then
      if b.scudi > 0 then b.scudi := b.scudi - 1;
      else perform applica_effetti(h.id, '{"cuori":-1}') from heroes h where h.campaign_id = b.campaign_id; end if;
    end if;
    g := g + 1;
  end loop;
  update bestie set scudi = b.scudi, controllato = oggi,
    stato = case when oggi > b.inizio + 6 then 'fuggita' else stato end where id = b.id;
end $$;

create or replace function public.attacca_bestia(p_hero uuid, p_attributo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; b bestie; oggi date := (now() at time zone 'Europe/Rome')::date;
  v_n int; v_dadi int[]; v_danno int; v_doppio boolean := false; v_scudo boolean := false; v_debole boolean := false;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid();
  if not found then raise exception 'Eroe non tuo'; end if;
  if p_attributo not in ('forza', 'coraggio', 'intuito') then raise exception 'Attributo non valido'; end if;
  select * into b from bestie where campaign_id = h.campaign_id and stato = 'viva';
  if not found then raise exception 'Nessuna bestia da combattere'; end if;
  perform _aggiorna_bestia(b.id);
  select * into b from bestie where id = b.id for update;
  if b.stato <> 'viva' then raise exception 'La bestia è fuggita'; end if;
  if exists (select 1 from colpi_bestia where bestia_id = b.id and hero_id = p_hero and giorno = oggi) then raise exception 'Hai già attaccato oggi: torna domani!'; end if;
  v_n := greatest(1, case p_attributo when 'forza' then h.forza when 'coraggio' then h.coraggio else h.intuito end);
  select array_agg(1 + floor(random() * 4)::int) into v_dadi from generate_series(1, v_n);
  -- Forza: somma dei dadi. Coraggio: metà (per eccesso) e uno scudo al gruppo. Intuito: il dado più alto e punto debole per il prossimo compagno.
  v_danno := case p_attributo
    when 'forza' then (select sum(x) from unnest(v_dadi) x)
    when 'coraggio' then ceil((select sum(x) from unnest(v_dadi) x) / 2.0)
    else (select max(x) from unnest(v_dadi) x) end;
  if b.debole is not null and b.debole <> p_hero then v_danno := v_danno * 2; v_doppio := true; b.debole := null; end if;
  if p_attributo = 'coraggio' then b.scudi := b.scudi + 1; v_scudo := true; end if;
  if p_attributo = 'intuito' then b.debole := p_hero; v_debole := true; end if;
  insert into colpi_bestia values (b.id, p_hero, h.campaign_id, oggi, p_attributo, v_dadi, v_danno);
  b.pv := greatest(0, b.pv - v_danno);
  if b.pv = 0 then
    -- bottino: 5 gemme e 1 chiave a tutti, 5 gemme in più a chi dà il colpo finale
    perform applica_effetti(x.id, case when x.id = p_hero then '{"gemme":10,"chiavi":1}'::jsonb else '{"gemme":5,"chiavi":1}' end)
      from heroes x where x.campaign_id = h.campaign_id;
    update bestie set pv = 0, stato = 'sconfitta', finale = p_hero, scudi = b.scudi, debole = null where id = b.id;
  else
    update bestie set pv = b.pv, scudi = b.scudi, debole = b.debole where id = b.id;
  end if;
  return jsonb_build_object('dadi', v_dadi, 'danno', v_danno, 'doppio', v_doppio, 'scudo', v_scudo, 'debole', v_debole, 'pv', b.pv, 'sconfitta', b.pv = 0);
end $$;

-- Solo per l'account Test, nelle campagne dove ha un eroe: fa le mosse del master e fa passare un giorno
create or replace function public.debug_gruppo(p_campaign uuid, p_azione text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(auth.jwt()->>'email', '') <> 'test@always-on-cerulea.app' then raise exception 'Solo per il debug'; end if;
  if not exists (select 1 from heroes where campaign_id = p_campaign and player_id = auth.uid()) then raise exception 'Non hai un eroe in questa campagna'; end if;
  if p_azione = 'strada' then  -- tre caselle a caso
    update strade set aperta = false where campaign_id = p_campaign and aperta;
    insert into strade (campaign_id, opzioni)
      select p_campaign, jsonb_agg(jsonb_build_object('casella', c, 'indizio', 'Indizio di prova'))
      from (select chr(65 + floor(random() * 8)::int) || (1 + floor(random() * 16)::int) c from generate_series(1, 20) group by 1 limit 3) x
      returning id into v_id;
    return jsonb_build_object('ok', true);
  elsif p_azione = 'chiudi' then
    select id into v_id from strade where campaign_id = p_campaign and aperta;
    if v_id is null then raise exception 'Nessuna votazione aperta'; end if;
    return jsonb_build_object('scelta', _decidi_strada(v_id));
  elsif p_azione = 'bestia' then
    update bestie set stato = 'fuggita' where campaign_id = p_campaign and stato = 'viva';
    insert into bestie (campaign_id, nome, pv_max, pv) values (p_campaign, 'Bestia di prova', 12, 12);
    return jsonb_build_object('ok', true);
  elsif p_azione = 'giorno' then  -- sposta tutto indietro di un giorno: domani si può riattaccare e scatta il contrattacco
    select id into v_id from bestie where campaign_id = p_campaign and stato = 'viva';
    if v_id is null then raise exception 'Nessuna bestia viva'; end if;
    update colpi_bestia set giorno = giorno - 1 where bestia_id = v_id;
    update bestie set inizio = inizio - 1, controllato = controllato - 1 where id = v_id;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'Azione sconosciuta';
end $$;

-- ============================ PERMESSI SULLE FUNZIONI ============================
-- Postgres dà execute a tutti per default: si toglie a tutte e si ridà solo dove serve
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.aspetto_valido(jsonb) to anon, authenticated;
grant execute on function public.is_master(uuid), public.is_member(uuid), public.controlla_codice(text), public.tiro_azione(integer),
  public.unisciti_campagna(text, text, text, integer, integer, integer, jsonb, text, text, jsonb),
  public.rispondi_evento(uuid, integer, text), public.risolvi_evento(uuid, text, jsonb),
  public.gioca_minigioco(uuid, text, integer), public.prova_minigioco(text, integer, integer, jsonb),
  public.proponi_strada(uuid, jsonb), public.vota_strada(uuid, uuid, text), public.chiudi_strada(uuid),
  public.evoca_bestia(uuid, text, integer), public.attacca_bestia(uuid, text), public.debug_gruppo(uuid, text)
  to authenticated;
-- solo server (nessun execute per i client): applica_effetti, esito_minigioco, _decidi_strada, _aggiorna_bestia, handle_new_user, blocca_campi_eroe

-- ============================ TRIGGER ============================
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create trigger blocca_campi_eroe before update on public.heroes for each row execute function public.blocca_campi_eroe();

-- ============================ SICUREZZA PER RIGA ============================
alter table public.app_secrets enable row level security;
alter table public.bestie enable row level security;
alter table public.campaigns enable row level security;
alter table public.colpi_bestia enable row level security;
alter table public.events enable row level security;
alter table public.events_segreti enable row level security;
alter table public.heroes enable row level security;
alter table public.minigiochi enable row level security;
alter table public.obiettivi_gruppo enable row level security;
alter table public.profiles enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.strade enable row level security;
alter table public.tesori enable row level security;
alter table public.voti_strada enable row level security;

create policy "membri leggono le bestie" on public.bestie for select using (is_member(campaign_id));
create policy "creo campagne come master" on public.campaigns for insert to authenticated with check (master_id = auth.uid());
create policy "il master elimina" on public.campaigns for delete to authenticated using (master_id = auth.uid());
create policy "il master modifica" on public.campaigns for update to authenticated using (master_id = auth.uid());
create policy "vedo le mie campagne" on public.campaigns for select to authenticated using (master_id = auth.uid() or is_member(id));
create policy "membri leggono i colpi" on public.colpi_bestia for select using (is_member(campaign_id));
create policy "solo il master" on public.events_segreti for all to authenticated
  using (exists (select 1 from events e where e.id = events_segreti.event_id and is_master(e.campaign_id)))
  with check (exists (select 1 from events e where e.id = events_segreti.event_id and is_master(e.campaign_id)));
create policy "master crea eventi" on public.events for insert to authenticated with check (is_master(campaign_id));
create policy "master elimina eventi" on public.events for delete to authenticated using (is_master(campaign_id));
create policy "master modifica eventi" on public.events for update to authenticated using (is_master(campaign_id));
create policy "master vede tutti, giocatore i suoi" on public.events for select to authenticated
  using (is_master(campaign_id) or exists (select 1 from heroes h where h.id = events.hero_id and h.player_id = auth.uid()));
create policy "giocatore o master modificano eroe" on public.heroes for update to authenticated using (player_id = auth.uid() or is_master(campaign_id));
create policy "master elimina eroe" on public.heroes for delete to authenticated using (is_master(campaign_id) or player_id = auth.uid());
create policy "membri vedono eroi" on public.heroes for select to authenticated using (is_member(campaign_id));
create policy "membri vedono minigiochi" on public.minigiochi for select using (is_member(campaign_id));
create policy "membri leggono gli obiettivi" on public.obiettivi_gruppo for select using (is_member(campaign_id));
create policy "modifico il mio profilo" on public.profiles for update to authenticated using (id = auth.uid());
create policy "profili visibili agli autenticati" on public.profiles for select to authenticated using (true);
create policy "le mie iscrizioni push" on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "membri leggono le strade" on public.strade for select using (is_member(campaign_id));
create policy "i membri vedono il tesoro trovato" on public.tesori for select using (trovato_da is not null and is_member(campaign_id));
create policy "il master gestisce il tesoro" on public.tesori for all
  using (exists (select 1 from campaigns c where c.id = tesori.campaign_id and c.master_id = auth.uid()))
  with check (exists (select 1 from campaigns c where c.id = tesori.campaign_id and c.master_id = auth.uid()));
create policy "membri leggono i voti" on public.voti_strada for select using (is_member(campaign_id));

-- ============================ REALTIME ============================
alter publication supabase_realtime add table public.campaigns, public.heroes, public.events, public.minigiochi,
  public.strade, public.voti_strada, public.bestie, public.colpi_bestia;

-- ============================ DOPO (a mano, con i TUOI valori) ============================
-- 1) chiavi push (generate con: npx web-push generate-vapid-keys):
--    insert into app_secrets values ('vapid_public', '<...>'), ('vapid_private', '<...>');
-- 2) segreto del cron:
--    insert into app_secrets values ('cron_secret', encode(gen_random_bytes(24), 'hex'));
-- 3) promemoria serale (sostituisci <PROGETTO> con l'id del nuovo progetto Supabase):
-- select cron.schedule('promemoria-minigioco', '0 18 * * *', $c$
--   select net.http_post(
--     url := 'https://<PROGETTO>.supabase.co/functions/v1/notifica',
--     headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select value from public.app_secrets where key = 'cron_secret')),
--     body := '{"action":"promemoria"}'::jsonb);
-- $c$);

-- ============================ BOTTEGA (20/12/2026) ============================
-- In un progetto nuovo: esegui anche le migrazioni in supabase/migrations/ (20261220, 20261221, 20261222, 20261223, 20261224, 20261225, 20261226, 20261227, 20261228, 20261229, 20261230) dopo questo file, in ordine.
