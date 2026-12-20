-- =====================================================================
-- Bottega, terza parte (21/12/2026)
-- Extra dell'app (esca, pala, dado, amuleto, mappa: solo dal mercante
-- ambulante, diventano segni che minigiochi e bestia consumano), il
-- collezionista di curiosità, i saldi di un giorno (-50%) e gli articoli
-- del master. Design: Claude Doc "Negozio delle gemme". Va dopo 20261221.
-- =====================================================================

alter table public.botteghe add column if not exists saldi date;                       -- giorno dei saldi (ora di Roma)
alter table public.botteghe add column if not exists personali jsonb not null default '[]'; -- [{cod, nome, prezzo, effetti, pezzi}]
alter table public.campaigns add column if not exists collezionista boolean not null default true;
alter table public.acquisti drop constraint if exists acquisti_tipo_check;
alter table public.acquisti add constraint acquisti_tipo_check check (tipo in ('compra', 'vendita', 'scambio'));

create or replace function public._listino() returns jsonb
language sql immutable set search_path = public as $$
  select '{
    "spuntino":          {"nome": "Spuntino",               "prezzo": 5,   "tipo": "cibo",        "effetti": {"spuntini": 1}},
    "pasto":             {"nome": "Pasto",                  "prezzo": 10,  "tipo": "cibo",        "effetti": {"pasti": 1}},
    "bomba":             {"nome": "Bomba",                  "prezzo": 5,   "tipo": "cibo",        "effetti": {"bombe": 1}},
    "pozione_energie":   {"nome": "Pozione di energie",     "prezzo": 20,  "tipo": "pozione",     "effetti": {"energie": 99}},
    "pozione_cuori":     {"nome": "Pozione di cuori",       "prezzo": 30,  "tipo": "pozione",     "effetti": {"cuori": 99}},
    "vespa":             {"nome": "Vespa",                  "prezzo": 40,  "tipo": "pozione",     "effetti": {}},
    "fatina":            {"nome": "Fatina",                 "prezzo": 40,  "tipo": "pozione",     "effetti": {"cuori": 99}},
    "pozione_vitalita":  {"nome": "Pozione di vitalità",    "prezzo": 50,  "tipo": "pozione",     "effetti": {"cuori": 99, "energie": 99}},
    "bottiglia":         {"nome": "Bottiglia",              "prezzo": 120, "tipo": "bottiglia"},
    "contenitore_energie": {"nome": "Contenitore di energie", "prezzo": 100, "tipo": "contenitore", "effetti": {"energie_max": 1, "energie": 99}},
    "contenitore_cuori": {"nome": "Contenitore di cuori",   "prezzo": 150, "tipo": "contenitore", "effetti": {"cuori_max": 1, "cuori": 99}},
    "g11": {"nome": "Chiave Particolare",    "prezzo": 110, "tipo": "oggetto"},
    "g13": {"nome": "Bracciale del Potere",  "prezzo": 130, "tipo": "oggetto"},
    "g14": {"nome": "Scudo dell''Eroe",      "prezzo": 140, "tipo": "oggetto"},
    "g21": {"nome": "Verga da Rabdomante",   "prezzo": 210, "tipo": "oggetto"},
    "g22": {"nome": "Flauto Magico",         "prezzo": 220, "tipo": "oggetto"},
    "borsa_grande": {"nome": "Borsa Grande", "prezzo": 230, "tipo": "borsa"},
    "g24": {"nome": "Tunica dell''Eroe",     "prezzo": 240, "tipo": "oggetto"},
    "g31": {"nome": "Anello Elettrico",      "prezzo": 310, "tipo": "oggetto"},
    "g32": {"nome": "Anello del Gelo",       "prezzo": 320, "tipo": "oggetto"},
    "g33": {"nome": "Anello delle Fiamme",   "prezzo": 330, "tipo": "oggetto"},
    "g34": {"nome": "Arco dell''Eroe",       "prezzo": 340, "tipo": "oggetto"},
    "g41": {"nome": "Spada dell''Eroe",      "prezzo": 410, "tipo": "oggetto"},
    "g42": {"nome": "Armatura dell''Eroe",   "prezzo": 420, "tipo": "oggetto"},
    "g43": {"nome": "Spada Grande",          "prezzo": 430, "tipo": "oggetto"},
    "g44": {"nome": "Maschera da Mostro",    "prezzo": 440, "tipo": "oggetto"},
    "esca":     {"nome": "Esca luccicante",      "prezzo": 5,  "tipo": "aiuto"},
    "pala":     {"nome": "Pala robusta",         "prezzo": 5,  "tipo": "aiuto"},
    "dado":     {"nome": "Dado dell''oste",       "prezzo": 5,  "tipo": "aiuto"},
    "amuleto":  {"nome": "Amuleto di corteccia", "prezzo": 10, "tipo": "aiuto"},
    "mappa":    {"nome": "Mappa sgualcita",      "prezzo": 10, "tipo": "aiuto"}
  }'::jsonb
$$;

-- prezzo di oggi: metà (per difetto) nel giorno dei saldi
create or replace function public._prezzo(b botteghe, p int) returns int
language sql stable set search_path = public as $$
  select case when b.saldi = (now() at time zone 'Europe/Rome')::date then p / 2 else p end
$$;

-- effetti ammessi negli articoli del master: gli stessi degli scenari (EFFETTI in data.js)
create or replace function public._effetti_validi(e jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(e) = 'object' and not exists (
    select 1 from jsonb_each(e) x where not (
      (x.key in ('cuori', 'energie', 'gemme', 'chiavi', 'spuntini', 'pasti', 'bombe', 'cuori_max', 'energie_max', 'frammenti')
        and jsonb_typeof(x.value) = 'number' and (x.value::text)::numeric between -99 and 99)
      or (x.key in ('oggetti_add', 'oggetti_remove', 'segni_add', 'segni_remove') and jsonb_typeof(x.value) = 'array'
        and jsonb_array_length(x.value) <= 4
        and not exists (select 1 from jsonb_array_elements(x.value) y where jsonb_typeof(y) <> 'string' or length(y #>> '{}') not between 1 and 80))))
$$;

create or replace function public.apri_bottega(p_campaign uuid, p_tipo text, p_giorni int) returns date
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_chiude date;
  v_articoli jsonb := '["spuntino","pasto","bomba"]'; v_cod text;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  if p_tipo not in ('ambulante', 'citta') then raise exception 'Tipo di bottega non valido'; end if;
  if p_giorni not between 1 and 7 then raise exception 'La bottega resta aperta da 1 a 7 giorni'; end if;
  v_chiude := oggi + p_giorni - 1;
  if p_tipo = 'ambulante' then  -- gli extra dell'app li porta solo il mercante ambulante
    v_articoli := v_articoli || '["esca","pala","dado","amuleto","mappa"]';
  else
    for i in 1 .. 1 + (1 + floor(random() * 4)::int) loop
      v_cod := _tira_negozio();
      if not v_articoli ? v_cod then v_articoli := v_articoli || to_jsonb(v_cod); end if;
    end loop;
  end if;
  -- una bottega nuova riparte senza saldi e senza gli articoli del master
  insert into botteghe (campaign_id, tipo, articoli, apre, chiude, created_at, saldi, personali)
  values (p_campaign, p_tipo, v_articoli, oggi, v_chiude, now(), null, '[]')
  on conflict (campaign_id) do update set tipo = excluded.tipo, articoli = excluded.articoli,
    apre = excluded.apre, chiude = excluded.chiude, created_at = excluded.created_at, saldi = null, personali = '[]';
  return v_chiude;
end $$;

-- il master lancia i saldi: oggi tutto a metà prezzo
create or replace function public.saldi_bottega(p_campaign uuid) returns void
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  update botteghe set saldi = oggi where campaign_id = p_campaign and oggi between apre and chiude;
  if not found then raise exception 'La bottega è chiusa'; end if;
end $$;

-- il master mette in vendita un articolo suo (per esempio un oggetto trovato in sessione)
create or replace function public.aggiungi_articolo(p_campaign uuid, p_nome text, p_prezzo int, p_effetti jsonb, p_pezzi int default null) returns text
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; b botteghe; v_cod text := 'm_' || substr(md5(random()::text), 1, 8);
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  select * into b from botteghe where campaign_id = p_campaign for update;
  if not found or oggi not between b.apre and b.chiude then raise exception 'Apri prima la bottega'; end if;
  p_nome := trim(coalesce(p_nome, ''));
  if length(p_nome) not between 1 and 40 then raise exception 'Il nome va da 1 a 40 caratteri'; end if;
  if coalesce(p_prezzo, -1) not between 0 and 999 then raise exception 'Il prezzo va da 0 a 999 gemme'; end if;
  if p_pezzi is not null and p_pezzi not between 1 and 20 then raise exception 'I pezzi vanno da 1 a 20'; end if;
  if p_effetti is null or p_effetti = '{}' or not _effetti_validi(p_effetti) then raise exception 'Effetti non validi'; end if;
  if jsonb_array_length(b.personali) >= 6 then raise exception 'Al massimo 6 articoli tuoi'; end if;
  update botteghe set personali = personali || jsonb_build_array(jsonb_build_object(
    'cod', v_cod, 'nome', p_nome, 'prezzo', p_prezzo, 'effetti', p_effetti, 'pezzi', p_pezzi)) where campaign_id = p_campaign;
  return v_cod;
end $$;

create or replace function public.togli_articolo(p_campaign uuid, p_cod text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  update botteghe set personali = coalesce((select jsonb_agg(x) from jsonb_array_elements(personali) x where x->>'cod' <> p_cod), '[]')
    where campaign_id = p_campaign;
end $$;

create or replace function public.compra(p_hero uuid, p_articolo text, p_quanti int default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; b botteghe; a jsonb; v_tot int; e jsonb; v_tipo text; v_slot int; v_cap int; v_dove text := 'scheda'; v_i int; v_nome text;
  t tesori; oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into b from botteghe where campaign_id = h.campaign_id for update;
  if not found or oggi not between b.apre and b.chiude then raise exception 'La bottega è chiusa'; end if;
  if p_articolo like 'm\_%' then  -- articolo del master
    select x, i - 1 into a, v_i from jsonb_array_elements(b.personali) with ordinality y(x, i) where x->>'cod' = p_articolo;
    if a is null then raise exception 'Questo articolo oggi non è in vendita'; end if;
    if a->>'pezzi' is not null and (a->>'pezzi')::int < 1 then raise exception 'Esaurito'; end if;
    v_tipo := 'master';
  else
    if not b.articoli ? p_articolo then raise exception 'Questo articolo oggi non è in vendita'; end if;
    a := _listino() -> p_articolo;
    if a is null then raise exception 'Articolo sconosciuto'; end if;
    v_tipo := a->>'tipo';
  end if;
  v_nome := a->>'nome';
  if v_tipo <> 'cibo' then p_quanti := 1; end if;
  if p_quanti not between 1 and 10 then raise exception 'Quantità non valida'; end if;
  v_tot := _prezzo(b, (a->>'prezzo')::int) * p_quanti;
  if h.gemme < v_tot then raise exception 'Non hai abbastanza gemme (servono %)', v_tot; end if;
  -- slot occupati: oggetti più la sacca delle bombe
  v_slot := jsonb_array_length(h.oggetti) + (case when h.bombe > 0 then 1 else 0 end);
  v_cap := case when h.borsa_grande then 8 else 4 end;

  if v_tipo = 'cibo' then
    if p_articolo = 'bomba' and h.bombe = 0 and v_slot >= v_cap then
      raise exception 'La borsa è piena: serve uno slot per la sacca delle bombe';
    end if;
    select jsonb_object_agg(key, (value::text)::int * p_quanti) into e from jsonb_each(a->'effetti');
  elsif v_tipo = 'pozione' then
    -- la prima bottiglia vuota la riempie, altrimenti si consuma subito (la vespa scapperebbe)
    select i - 1 into v_i from jsonb_array_elements_text(h.oggetti) with ordinality x(o, i) where o = 'Bottiglia vuota' order by i limit 1;
    if v_i is not null then
      update heroes set oggetti = jsonb_set(oggetti, array[v_i::text], to_jsonb('Bottiglia: ' || v_nome)) where id = p_hero;
      e := '{}'; v_dove := 'bottiglia';
    elsif p_articolo = 'vespa' then
      raise exception 'Serve una bottiglia vuota per portare via la vespa';
    else
      e := a->'effetti'; v_dove := 'subito';
    end if;
  elsif v_tipo in ('bottiglia', 'oggetto') then
    if v_slot >= v_cap then raise exception 'La borsa è piena'; end if;
    e := jsonb_build_object('oggetti_add', jsonb_build_array(case when v_tipo = 'bottiglia' then 'Bottiglia vuota' else v_nome end));
  elsif v_tipo = 'borsa' then
    if h.borsa_grande then raise exception 'Hai già la borsa grande'; end if;
    update heroes set borsa_grande = true where id = p_hero;
    e := '{}';
  elsif v_tipo = 'aiuto' then  -- extra dell'app: un segno che minigiochi e bestia consumano
    v_dove := 'segni';
    if p_articolo = 'mappa' then
      select * into t from tesori where campaign_id = h.campaign_id and trovato_da is null;
      if not found then raise exception 'Questa settimana non c''è un tesoro da cercare'; end if;
      if exists (select 1 from jsonb_array_elements_text(h.segni) s where s like 'Mappa sgualcita%') then raise exception 'Hai già la mappa del tesoro'; end if;
      e := jsonb_build_object('segni_add', jsonb_build_array('Mappa sgualcita: il tesoro è nella riga ' || left(t.casella, 1)));
    else
      if h.segni ? v_nome then raise exception 'Ce l''hai già: usala prima di comprarne un''altra'; end if;
      e := jsonb_build_object('segni_add', jsonb_build_array(v_nome));
    end if;
  elsif v_tipo = 'master' then
    e := a->'effetti';
    if v_slot + jsonb_array_length(coalesce(e->'oggetti_add', '[]')) > v_cap and e ? 'oggetti_add' then raise exception 'La borsa è piena'; end if;
    if a->>'pezzi' is not null then
      update botteghe set personali = jsonb_set(personali, array[v_i::text, 'pezzi'], to_jsonb((a->>'pezzi')::int - 1)) where campaign_id = b.campaign_id;
    end if;
  else -- contenitore
    e := a->'effetti';
  end if;

  -- prima le gemme, poi gli effetti (un articolo del master potrebbe anche dare gemme)
  update heroes set gemme = gemme - v_tot where id = p_hero;
  perform applica_effetti(p_hero, coalesce(e, '{}'));
  insert into acquisti (campaign_id, hero_id, articolo, quanti, prezzo)
    values (h.campaign_id, p_hero, case when v_tipo = 'master' then v_nome else p_articolo end, p_quanti, v_tot);
  select * into h from heroes where id = p_hero;
  return jsonb_build_object('gemme', h.gemme, 'speso', v_tot, 'dove', v_dove);
end $$;

-- il collezionista: 5 curiosità diverse dell'album per un contenitore di cuori o di energie
create or replace function public.consegna_curiosita(p_hero uuid, p_curiosita text[], p_premio text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  if not (select collezionista from campaigns where id = h.campaign_id) then raise exception 'Il collezionista non c''è: parlane con il master'; end if;
  if p_premio not in ('cuori', 'energie') then raise exception 'Premio non valido'; end if;
  if (select count(distinct x) from unnest(p_curiosita) x) <> 5 or cardinality(p_curiosita) <> 5 then raise exception 'Servono 5 curiosità diverse'; end if;
  if not p_curiosita <@ h.curiosita then raise exception 'Non hai queste curiosità'; end if;
  update heroes set curiosita = array(select x from unnest(curiosita) x where not x = any(p_curiosita)) where id = p_hero;
  perform applica_effetti(p_hero, case p_premio when 'cuori' then '{"cuori_max":1,"cuori":99}'::jsonb else '{"energie_max":1,"energie":99}' end);
  insert into acquisti (campaign_id, hero_id, articolo, quanti, prezzo, tipo)
    values (h.campaign_id, p_hero, 'Collezionista: contenitore di ' || p_premio, 1, 0, 'scambio');
  select * into h from heroes where id = p_hero;
  return jsonb_build_object('cuori_max', h.cuori_max, 'energie_max', h.energie_max);
end $$;

-- ---------- minigiochi: esca (pesca), pala (sabbie e ghiaccio), dado dell'oste ----------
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
    elsif p_mossa = 2 then  -- Dado dell'oste (bottega): ritiri il tuo primo dado, una volta
      tu := array[1 + floor(random() * 4)::int]; oste := array[(p_dati->'oste'->>0)::int];
      fine := false; passi := 1;
      dati := jsonb_build_object('tu', tu, 'oste', oste, 'ritirato', true);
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
      -- Pala robusta (bottega): il primo colpo è senza rischio
      if r < (array[.20, .35, .45, .55, .65])[passi] and not (passi = 1 and coalesce(p_dati->>'pala', '') = 'true') then perso := true;
      else fine := passi >= 5; end if;
    end if;
    if not perso and passi > 0 then premio := jsonb_build_object('gemme', passi); end if;
  else raise exception 'Gioco sconosciuto';
  end case;
  return jsonb_build_object('premio', premio, 'fine', fine, 'perso', perso, 'passi', passi, 'dati', dati);
end $function$;


CREATE OR REPLACE FUNCTION public.gioca_minigioco(p_hero uuid, p_gioco text, p_casella integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  h heroes; m minigiochi; oggi date := (now() at time zone 'Europe/Rome')::date;
  e jsonb; v_premio jsonb; bonus boolean := false; mossa int := p_casella;
  adesso float := extract(epoch from clock_timestamp()) * 1000; attesa int;
  ieri int; altroieri int; v_riposo boolean := false; nome text; t tesori; gruppo boolean := false; lun date := date_trunc('week', oggi)::date;
  v_esca boolean; v_pala boolean := false; v_dati jsonb;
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
    if p_casella = 2 then  -- lancio: abbocca tra 1,5 e 4,5 s e resta giù 0,7 s (1,4 s con l'Esca luccicante della bottega)
      v_esca := coalesce(m.dati->>'esca', '') = 'true' or h.segni ? 'Esca luccicante';
      if v_esca and h.segni ? 'Esca luccicante' then perform applica_effetti(p_hero, '{"segni_remove":["Esca luccicante"]}'); end if;
      attesa := 1500 + floor(random() * 3000)::int;
      update minigiochi set dati = jsonb_build_object('da', adesso + attesa, 'a', adesso + attesa + case when v_esca then 1400 else 700 end, 'esca', v_esca) where id = m.id;
      return jsonb_build_object('attesa', attesa, 'durata', case when v_esca then 1400 else 700 end, 'esca', v_esca);
    end if;
    if m.dati->>'da' is null then raise exception 'Prima lancia la lenza'; end if;
    mossa := case when adesso between (m.dati->>'da')::float - 150 and (m.dati->>'a')::float + 500 then 1 else 0 end;
  end if;
  v_dati := coalesce(m.dati, '{}');
  -- aiuti della bottega: Pala robusta sul primo colpo, Dado dell'oste per ritirare il primo dado
  if p_gioco in ('scava', 'ghiaccio') and mossa = 1 and m.passi = 0 and h.segni ? 'Pala robusta' then
    perform applica_effetti(p_hero, '{"segni_remove":["Pala robusta"]}');
    v_pala := true; v_dati := v_dati || '{"pala":true}';
  end if;
  if p_gioco = 'oste' and mossa = 2 then
    if m.passi <> 1 or coalesce(m.dati->>'ritirato', '') = 'true' or not h.segni ? 'Dado dell''oste' then raise exception 'Non puoi ritirare il dado'; end if;
    perform applica_effetti(p_hero, '{"segni_remove":["Dado dell''oste"]}');
  elsif p_gioco = 'oste' and mossa not in (0, 1) then raise exception 'Giocata non valida';
  end if;
  e := esito_minigioco(p_gioco, mossa, m.passi, v_dati);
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
      -- le mappe sgualcite di questo tesoro non servono più
      update heroes set segni = coalesce((select jsonb_agg(x) from jsonb_array_elements(segni) x where x #>> '{}' not like 'Mappa sgualcita%'), '[]'::jsonb)
        where campaign_id = h.campaign_id and exists (select 1 from jsonb_array_elements_text(segni) x where x like 'Mappa sgualcita%');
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
  return to_jsonb(m) || jsonb_build_object('bonus', bonus, 'perso', e->'perso', 'gruppo', gruppo, 'pala', v_pala);
end $function$;


-- ---------- bestia: l'amuleto para il primo contrattacco ----------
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
      else
        -- l'Amuleto di corteccia (bottega) para il primo colpo e si consuma
        perform applica_effetti(h.id, '{"cuori":-1}') from heroes h where h.campaign_id = b.campaign_id and not h.segni ? 'Amuleto di corteccia';
        perform applica_effetti(h.id, '{"segni_remove":["Amuleto di corteccia"]}') from heroes h where h.campaign_id = b.campaign_id and h.segni ? 'Amuleto di corteccia';
      end if;
    end if;
    g := g + 1;
  end loop;
  update bestie set scudi = b.scudi, controllato = oggi,
    stato = case when oggi > b.inizio + 6 then 'fuggita' else stato end where id = b.id;
end $$;


revoke execute on function public._listino(), public._prezzo(botteghe, int), public._effetti_validi(jsonb),
  public.apri_bottega(uuid, text, int), public.saldi_bottega(uuid), public.aggiungi_articolo(uuid, text, int, jsonb, int),
  public.togli_articolo(uuid, text), public.compra(uuid, text, int), public.consegna_curiosita(uuid, text[], text),
  public.esito_minigioco(text, integer, integer, jsonb), public.gioca_minigioco(uuid, text, integer), public._aggiorna_bestia(uuid)
  from public, anon, authenticated;
grant execute on function public.apri_bottega(uuid, text, int), public.saldi_bottega(uuid), public.aggiungi_articolo(uuid, text, int, jsonb, int),
  public.togli_articolo(uuid, text), public.compra(uuid, text, int), public.consegna_curiosita(uuid, text[], text),
  public.gioca_minigioco(uuid, text, integer) to authenticated;
