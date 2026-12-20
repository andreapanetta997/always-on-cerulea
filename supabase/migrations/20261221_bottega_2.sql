-- =====================================================================
-- Bottega, seconda parte (20/12/2026)
-- - Bottega di città: oltre alla merce base, 1D+1 articoli tirati sulla
--   tabella "Oggetti del negozio" del manuale (pag. 28); 41-44 = oggetto
--   generico casuale (pag. 29) a DD x10 gemme.
-- - Pozioni, vespe e fatine: vanno in una "Bottiglia vuota" se l'eroe ne ha
--   una, altrimenti le pozioni e la fatina si consumano subito (la vespa no).
-- - Vendita: merce del negozio a metà prezzo (per difetto), oggetti generici
--   e speciali a DD x5 (pag. 28). Solo con la bottega aperta.
-- Si esegue dopo 20261220_bottega.sql.
-- =====================================================================

alter table public.acquisti add column if not exists tipo text not null default 'compra' check (tipo in ('compra', 'vendita'));

-- ---------- listino completo (uguale a LISTINO in data.js) ----------
-- tipo: cibo | pozione | bottiglia | contenitore | oggetto | borsa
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
    "g44": {"nome": "Maschera da Mostro",    "prezzo": 440, "tipo": "oggetto"}
  }'::jsonb
$$;

-- oggetti speciali (pag. 30): non si comprano, ma si vendono a DD x5
create or replace function public._speciali() returns jsonb
language sql immutable set search_path = public as $$
  select '{"Lanterna": 11, "Arco": 12, "Boomerang": 13, "Mantello Magico": 14, "Martello Grande": 21, "Rampino": 22,
    "Stivali di Piume": 23, "Ventaglio Magico": 24, "Bastone del Controllo": 31, "Lente della Verità": 32,
    "Bastone del Fulmine": 33, "Bastone del Ghiaccio": 34, "Bastone del Fuoco": 41, "Scudo a Specchio": 42,
    "Cappello Rimpicciolente": 43, "Disco Fluttuante": 44}'::jsonb
$$;

-- quanto rende vendere una cosa della borsa (null = non si vende in bottega, ci pensa il master)
create or replace function public._valore_vendita(p_nome text) returns int
language plpgsql immutable set search_path = public as $$
declare l jsonb := _listino(); k text; v jsonb; dentro text;
begin
  if p_nome = 'Bottiglia vuota' then return 60; end if;
  if p_nome like 'Bottiglia: %' then
    dentro := substr(p_nome, 12);
    for k, v in select * from jsonb_each(l) loop
      if v->>'nome' = dentro then return 60 + (v->>'prezzo')::int / 2; end if;
    end loop;
    return 60;
  end if;
  -- oggetti generici: prezzo di listino DD x10, si vendono a DD x5
  for k, v in select * from jsonb_each(l) loop
    if v->>'tipo' = 'oggetto' and v->>'nome' = p_nome then return (v->>'prezzo')::int / 2; end if;
  end loop;
  if _speciali() ? p_nome then return (_speciali()->>p_nome)::int * 5; end if;
  return null;
end $$;

-- un tiro DD sulla tabella degli oggetti del negozio (pag. 28) -> codice del listino
create or replace function public._tira_negozio() returns text
language plpgsql volatile set search_path = public as $$
declare dd int := (1 + floor(random() * 4)::int) * 10 + 1 + floor(random() * 4)::int; g int;
begin
  if dd <= 12 then return 'spuntino'; end if;
  if dd = 13 then return 'pasto'; end if;
  if dd = 14 then return 'bomba'; end if;
  if dd = 21 then return 'pozione_energie'; end if;
  if dd = 22 then return 'pozione_cuori'; end if;
  if dd = 23 then return 'vespa'; end if;
  if dd = 24 then return 'fatina'; end if;
  if dd = 31 then return 'pozione_vitalita'; end if;
  if dd = 32 then return 'bottiglia'; end if;
  if dd = 33 then return 'contenitore_energie'; end if;
  if dd = 34 then return 'contenitore_cuori'; end if;
  -- 41-44: oggetto generico casuale (pag. 29)
  g := (1 + floor(random() * 4)::int) * 10 + 1 + floor(random() * 4)::int;
  return case g when 12 then 'bottiglia' when 23 then 'borsa_grande' else 'g' || g end;
end $$;

-- ---------- apertura: in città la merce base più 1D+1 tiri (i doppioni non contano) ----------
create or replace function public.apri_bottega(p_campaign uuid, p_tipo text, p_giorni int) returns date
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_chiude date;
  v_articoli jsonb := '["spuntino","pasto","bomba"]'; v_cod text;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  if p_tipo not in ('ambulante', 'citta') then raise exception 'Tipo di bottega non valido'; end if;
  if p_giorni not between 1 and 7 then raise exception 'La bottega resta aperta da 1 a 7 giorni'; end if;
  v_chiude := oggi + p_giorni - 1;
  if p_tipo = 'citta' then
    for i in 1 .. 1 + (1 + floor(random() * 4)::int) loop
      v_cod := _tira_negozio();
      if not v_articoli ? v_cod then v_articoli := v_articoli || to_jsonb(v_cod); end if;
    end loop;
  end if;
  insert into botteghe (campaign_id, tipo, articoli, apre, chiude, created_at)
  values (p_campaign, p_tipo, v_articoli, oggi, v_chiude, now())
  on conflict (campaign_id) do update set tipo = excluded.tipo, articoli = excluded.articoli,
    apre = excluded.apre, chiude = excluded.chiude, created_at = excluded.created_at;
  return v_chiude;
end $$;

-- ---------- compra ----------
create or replace function public.compra(p_hero uuid, p_articolo text, p_quanti int default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; b botteghe; a jsonb; v_tot int; e jsonb; v_tipo text; v_slot int; v_dove text := 'scheda'; v_i int;
  oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into b from botteghe where campaign_id = h.campaign_id;
  if not found or oggi not between b.apre and b.chiude then raise exception 'La bottega è chiusa'; end if;
  if not b.articoli ? p_articolo then raise exception 'Questo articolo oggi non è in vendita'; end if;
  a := _listino() -> p_articolo;
  if a is null then raise exception 'Articolo sconosciuto'; end if;
  v_tipo := a->>'tipo';
  if v_tipo <> 'cibo' then p_quanti := 1; end if;
  if p_quanti not between 1 and 10 then raise exception 'Quantità non valida'; end if;
  v_tot := (a->>'prezzo')::int * p_quanti;
  if h.gemme < v_tot then raise exception 'Non hai abbastanza gemme (servono %)', v_tot; end if;
  -- slot occupati: oggetti più la sacca delle bombe
  v_slot := jsonb_array_length(h.oggetti) + (case when h.bombe > 0 then 1 else 0 end);

  if v_tipo = 'cibo' then
    if p_articolo = 'bomba' and h.bombe = 0 and v_slot >= (case when h.borsa_grande then 8 else 4 end) then
      raise exception 'La borsa è piena: serve uno slot per la sacca delle bombe';
    end if;
    select jsonb_object_agg(key, (value::text)::int * p_quanti) into e from jsonb_each(a->'effetti');
  elsif v_tipo = 'pozione' then
    -- la prima bottiglia vuota la riempie, altrimenti si consuma subito (la vespa scapperebbe)
    select i - 1 into v_i from jsonb_array_elements_text(h.oggetti) with ordinality x(o, i) where o = 'Bottiglia vuota' order by i limit 1;
    if v_i is not null then
      update heroes set oggetti = jsonb_set(oggetti, array[v_i::text], to_jsonb('Bottiglia: ' || (a->>'nome'))) where id = p_hero;
      e := '{}'; v_dove := 'bottiglia';
    elsif p_articolo = 'vespa' then
      raise exception 'Serve una bottiglia vuota per portare via la vespa';
    else
      e := a->'effetti'; v_dove := 'subito';
    end if;
  elsif v_tipo in ('bottiglia', 'oggetto') then
    if v_slot >= (case when h.borsa_grande then 8 else 4 end) then raise exception 'La borsa è piena'; end if;
    e := jsonb_build_object('oggetti_add', jsonb_build_array(case when v_tipo = 'bottiglia' then 'Bottiglia vuota' else a->>'nome' end));
  elsif v_tipo = 'borsa' then
    if h.borsa_grande then raise exception 'Hai già la borsa grande'; end if;
    update heroes set borsa_grande = true where id = p_hero;
    e := '{}';
  else -- contenitore
    e := a->'effetti';
  end if;

  e := coalesce(e, '{}') || jsonb_build_object('gemme', -v_tot);
  perform applica_effetti(p_hero, e);
  insert into acquisti (campaign_id, hero_id, articolo, quanti, prezzo) values (h.campaign_id, p_hero, p_articolo, p_quanti, v_tot);
  select * into h from heroes where id = p_hero;
  return jsonb_build_object('gemme', h.gemme, 'speso', v_tot, 'dove', v_dove);
end $$;

-- ---------- vendi: p_cosa = 'spuntino' | 'pasto' | 'bomba' oppure il nome di un oggetto della borsa ----------
create or replace function public.vendi(p_hero uuid, p_cosa text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; b botteghe; v_val int; v_i int; v_campo text;
  oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into b from botteghe where campaign_id = h.campaign_id;
  if not found or oggi not between b.apre and b.chiude then raise exception 'La bottega è chiusa'; end if;
  if p_cosa in ('spuntino', 'pasto', 'bomba') then
    v_campo := case p_cosa when 'spuntino' then 'spuntini' when 'pasto' then 'pasti' else 'bombe' end;
    if (to_jsonb(h)->>v_campo)::int < 1 then raise exception 'Non ne hai'; end if;
    v_val := (_listino()->p_cosa->>'prezzo')::int / 2;
    perform applica_effetti(p_hero, jsonb_build_object(v_campo, -1, 'gemme', v_val));
  else
    v_val := _valore_vendita(p_cosa);
    if v_val is null then raise exception 'Il mercante non compra questo oggetto: chiedi al master'; end if;
    select i - 1 into v_i from jsonb_array_elements_text(h.oggetti) with ordinality x(o, i) where o = p_cosa order by i limit 1;
    if v_i is null then raise exception 'Non hai questo oggetto'; end if;
    update heroes set oggetti = oggetti - v_i, gemme = gemme + v_val where id = p_hero;
  end if;
  insert into acquisti (campaign_id, hero_id, articolo, quanti, prezzo, tipo) values (h.campaign_id, p_hero, p_cosa, 1, v_val, 'vendita');
  select * into h from heroes where id = p_hero;
  return jsonb_build_object('gemme', h.gemme, 'guadagno', v_val);
end $$;

-- ---------- permessi ----------
revoke execute on function public._listino(), public._speciali(), public._valore_vendita(text), public._tira_negozio(),
  public.apri_bottega(uuid, text, int), public.compra(uuid, text, int), public.vendi(uuid, text) from public, anon, authenticated;
grant execute on function public.apri_bottega(uuid, text, int), public.compra(uuid, text, int), public.vendi(uuid, text) to authenticated;
