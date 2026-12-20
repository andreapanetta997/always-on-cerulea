-- =====================================================================
-- Bottega, prima parte (20/12/2026)
-- Il master apre la bottega (mercante ambulante o bottega di città) per
-- qualche giorno; i giocatori comprano la merce base del manuale (pag. 13):
-- spuntino 5, pasto 10, bomba 5 gemme. Gli acquisti restano in `acquisti`
-- per il Diario del master. Design: Claude Doc "Negozio delle gemme".
-- Si esegue una volta nell'SQL editor di Supabase (progetto vivo).
-- =====================================================================

-- ---------- bombe: contatore come spuntini e pasti ----------
-- tutte insieme occupano 1 slot della borsa quando ce n'è almeno una (deciso con Andrea)
alter table public.heroes add column if not exists bombe integer not null default 0;

-- ---------- tabelle ----------
-- una riga per campagna: c'è la riga = la bottega è (stata) aperta; chiusa quando chiude < oggi
create table if not exists public.botteghe (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade,
  tipo text not null check (tipo in ('ambulante', 'citta')),
  articoli jsonb not null default '[]',             -- codici del listino in vendita
  apre date not null default ((now() at time zone 'Europe/Rome'))::date,
  chiude date not null,                              -- ultimo giorno aperta (ora di Roma), compreso
  created_at timestamptz not null default now()
);

create table if not exists public.acquisti (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  articolo text not null,
  quanti integer not null check (quanti between 1 and 10),
  prezzo integer not null,                           -- totale pagato in gemme
  created_at timestamptz not null default now()
);
create index if not exists acquisti_campaign_id_created_at_idx on public.acquisti (campaign_id, created_at desc);

alter table public.botteghe enable row level security;
alter table public.acquisti enable row level security;
drop policy if exists "membri vedono la bottega" on public.botteghe;
create policy "membri vedono la bottega" on public.botteghe for select to authenticated using (is_member(campaign_id));
drop policy if exists "membri vedono gli acquisti" on public.acquisti;
create policy "membri vedono gli acquisti" on public.acquisti for select to authenticated using (is_member(campaign_id));

-- ---------- applica_effetti: + bombe ----------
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
    bombe     = greatest(0, bombe     + coalesce((e->>'bombe')::int, 0)),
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

-- ---------- listino (uguale a LISTINO in data.js: prezzi e nomi si cambiano in entrambi) ----------
create or replace function public._listino() returns jsonb
language sql immutable set search_path = public as $$
  select '{
    "spuntino": {"nome": "Spuntino", "prezzo": 5,  "effetti": {"spuntini": 1}},
    "pasto":    {"nome": "Pasto",    "prezzo": 10, "effetti": {"pasti": 1}},
    "bomba":    {"nome": "Bomba",    "prezzo": 5,  "effetti": {"bombe": 1}}
  }'::jsonb
$$;

-- ---------- il master apre la bottega per p_giorni (1-7), oggi compreso ----------
create or replace function public.apri_bottega(p_campaign uuid, p_tipo text, p_giorni int) returns date
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_chiude date;
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  if p_tipo not in ('ambulante', 'citta') then raise exception 'Tipo di bottega non valido'; end if;
  if p_giorni not between 1 and 7 then raise exception 'La bottega resta aperta da 1 a 7 giorni'; end if;
  v_chiude := oggi + p_giorni - 1;
  -- prima parte: in viaggio e in città la merce base; la vetrina di città arriva dopo
  insert into botteghe (campaign_id, tipo, articoli, apre, chiude, created_at)
  values (p_campaign, p_tipo, '["spuntino","pasto","bomba"]', oggi, v_chiude, now())
  on conflict (campaign_id) do update set tipo = excluded.tipo, articoli = excluded.articoli,
    apre = excluded.apre, chiude = excluded.chiude, created_at = excluded.created_at;
  return v_chiude;
end $$;

create or replace function public.chiudi_bottega(p_campaign uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from campaigns where id = p_campaign and master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  update botteghe set chiude = (now() at time zone 'Europe/Rome')::date - 1 where campaign_id = p_campaign;
end $$;

-- ---------- il giocatore compra: prezzo ed effetti li decide il server ----------
create or replace function public.compra(p_hero uuid, p_articolo text, p_quanti int default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; b botteghe; a jsonb; v_tot int; e jsonb; k text;
  oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid() for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into b from botteghe where campaign_id = h.campaign_id;
  if not found or oggi not between b.apre and b.chiude then raise exception 'La bottega è chiusa'; end if;
  if not b.articoli ? p_articolo then raise exception 'Questo articolo oggi non è in vendita'; end if;
  if p_quanti not between 1 and 10 then raise exception 'Quantità non valida'; end if;
  a := _listino() -> p_articolo;
  if a is null then raise exception 'Articolo sconosciuto'; end if;
  v_tot := (a->>'prezzo')::int * p_quanti;
  if h.gemme < v_tot then raise exception 'Non hai abbastanza gemme (servono %)', v_tot; end if;
  -- la prima bomba occupa uno slot della borsa (poi la sacca le tiene tutte)
  if p_articolo = 'bomba' and h.bombe = 0
     and jsonb_array_length(h.oggetti) >= (case when h.borsa_grande then 8 else 4 end) then
    raise exception 'La borsa è piena: serve uno slot per la sacca delle bombe';
  end if;
  -- effetti moltiplicati per la quantità, più il costo
  select jsonb_object_agg(key, (value::text)::int * p_quanti) into e from jsonb_each(a->'effetti');
  e := e || jsonb_build_object('gemme', -v_tot);
  perform applica_effetti(p_hero, e);
  insert into acquisti (campaign_id, hero_id, articolo, quanti, prezzo) values (h.campaign_id, p_hero, p_articolo, p_quanti, v_tot);
  select * into h from heroes where id = p_hero;
  return jsonb_build_object('gemme', h.gemme, 'speso', v_tot);
end $$;

-- ---------- permessi ----------
revoke execute on function public._listino(), public.apri_bottega(uuid, text, int), public.chiudi_bottega(uuid), public.compra(uuid, text, int)
  from public, anon, authenticated;
grant execute on function public.apri_bottega(uuid, text, int), public.chiudi_bottega(uuid), public.compra(uuid, text, int) to authenticated;
-- applica_effetti resta solo del server (CREATE OR REPLACE mantiene i permessi già tolti)

-- ---------- realtime ----------
alter publication supabase_realtime add table public.botteghe, public.acquisti;
