-- =====================================================================
-- Eventi programmati e critici che contano (23/12/2026)
-- 1) Il master prepara gli eventi in anticipo: con una data partono da
--    soli (pg_cron, ogni minuto), senza data restano da parte.
--    Stanno in una tabella a parte, che i giocatori non possono leggere.
-- 2) Con due 4 (molto riuscita) vale l'esito "critico", se scritto.
-- Va dopo 20261225.
-- =====================================================================

create table public.eventi_programmati (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  eroi uuid[] not null default '{}',            -- ognuno riceve la sua copia
  luogo text,
  scenario text not null check (length(trim(scenario)) > 0),
  opzioni jsonb not null default '[]' check (jsonb_typeof(opzioni) = 'array'),  -- come events.opzioni
  esiti jsonb not null default '[]' check (jsonb_typeof(esiti) = 'array'),      -- come events_segreti.esiti
  risposta_libera boolean not null default true,
  invio timestamptz,                            -- vuoto = da parte, lo manda il master a mano
  created_at timestamptz not null default now()
);
create index eventi_programmati_campaign_idx on public.eventi_programmati (campaign_id);
create index eventi_programmati_invio_idx on public.eventi_programmati (invio) where invio is not null;

alter table public.eventi_programmati enable row level security;
create policy "solo il master" on public.eventi_programmati for all to authenticated
  using (is_master(campaign_id)) with check (is_master(campaign_id));

-- trasforma un evento preparato in eventi veri, uno per eroe, e lo toglie dai preparati
create or replace function public._manda_programmato(p eventi_programmati) returns uuid[]
language plpgsql security definer set search_path = public as $$
declare v_hero uuid; v_ev uuid; v_ids uuid[] := '{}';
begin
  for v_hero in select h.id from heroes h where h.id = any(p.eroi) and h.campaign_id = p.campaign_id loop
    insert into events (campaign_id, hero_id, luogo, scenario, opzioni, risposta_libera)
      values (p.campaign_id, v_hero, p.luogo, p.scenario, p.opzioni, p.risposta_libera) returning id into v_ev;
    insert into events_segreti (event_id, esiti) values (v_ev, p.esiti);
    v_ids := v_ids || v_ev;
  end loop;
  if v_ids <> '{}' then delete from eventi_programmati where id = p.id; end if;
  return v_ids;
end $$;

-- "Manda ora": lo chiama il master; ridà gli id degli eventi creati, l'app manda le notifiche
create or replace function public.manda_programmato(p_id uuid) returns uuid[]
language plpgsql security definer set search_path = public as $$
declare p eventi_programmati; v_ids uuid[];
begin
  select * into p from eventi_programmati where id = p_id for update;
  if p.id is null or not is_master(p.campaign_id) then raise exception 'Evento già partito o eliminato'; end if;
  v_ids := _manda_programmato(p);
  if v_ids = '{}' then raise exception 'Scegli almeno un eroe'; end if;
  return v_ids;
end $$;

-- Lo chiama pg_cron ogni minuto: manda gli eventi arrivati all'ora scelta e ridà i loro id (null se nessuno)
create or replace function public.invia_programmati() returns uuid[]
language plpgsql security definer set search_path = public as $$
declare p eventi_programmati; v_ids uuid[]; v_tutti uuid[] := '{}';
begin
  for p in select * from eventi_programmati where invio <= now() order by invio for update skip locked loop
    begin
      v_ids := _manda_programmato(p);
      -- gli eroi scelti non ci sono più: resta da parte, così il master lo ritrova
      if v_ids = '{}' then update eventi_programmati set invio = null where id = p.id; end if;
      v_tutti := v_tutti || v_ids;
    exception when others then
      raise warning 'evento programmato % non partito: %', p.id, sqlerrm; -- un evento rotto non ferma gli altri
    end;
  end loop;
  return nullif(v_tutti, '{}');
end $$;

-- come prima, più l'esito critico con due 4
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

revoke all on function public._manda_programmato(eventi_programmati), public.manda_programmato(uuid), public.invia_programmati()
  from public, anon, authenticated;
grant execute on function public.manda_programmato(uuid) to authenticated;

-- ============================ DOPO (a mano, sostituendo <PROGETTO>) ============================
-- select cron.schedule('eventi-programmati', '* * * * *', $c$
--   with x as materialized (select public.invia_programmati() ids)
--   select net.http_post(
--     url := 'https://<PROGETTO>.supabase.co/functions/v1/notifica',
--     headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select value from public.app_secrets where key = 'cron_secret')),
--     body := jsonb_build_object('action', 'programmati', 'eventi', to_jsonb(ids))) from x where ids is not null;
-- $c$);
-- il registro di pg_cron cresce di una riga al minuto: si tengono 7 giorni
-- select cron.schedule('pulizia-registro-cron', '30 3 * * *', $c$ delete from cron.job_run_details where end_time < now() - interval '7 days' $c$);
