-- =====================================================================
-- Interruttore debug del master (21/12/2026)
-- Il master accende o spegne il debug della campagna dalle Opzioni.
-- Con il debug acceso i giocatori della campagna vedono in Avventure gli
-- strumenti di prova (tutti i minigiochi senza premi, dungeon pronti,
-- giochi di gruppo). Prima valeva solo per l'account Test: le sue
-- campagne partono con il debug acceso. Va dopo 20261224.
-- =====================================================================

alter table public.campaigns add column if not exists debug boolean not null default false;

-- com'era prima: acceso dove gioca l'account Test
update public.campaigns set debug = true
  where id in (select h.campaign_id from public.heroes h join auth.users u on u.id = h.player_id
               where u.email = 'test@always-on-cerulea.app');

-- vero se chi chiama ha un eroe in quella campagna e il master ha acceso il debug
create or replace function public._debug_ok(p_campaign uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from campaigns c join heroes h on h.campaign_id = c.id
                 where c.id = p_campaign and c.debug and h.player_id = auth.uid());
$$;
revoke all on function public._debug_ok(uuid) from public, anon;

create or replace function public.prova_minigioco(p_gioco text, p_mossa integer, p_passi integer, p_dati jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  -- non salva nulla: basta avere un eroe in una campagna col debug acceso
  if not exists (select 1 from campaigns c join heroes h on h.campaign_id = c.id
                 where c.debug and h.player_id = auth.uid()) then raise exception 'Solo per il debug'; end if;
  return esito_minigioco(p_gioco, p_mossa, p_passi, coalesce(p_dati, '{}'));
end $$;

create or replace function public.debug_gruppo(p_campaign uuid, p_azione text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not _debug_ok(p_campaign) then raise exception 'Debug spento: lo accende il master dalle Opzioni'; end if;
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

create or replace function public.debug_dungeon(p_campaign uuid, p_azione text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; v_def jsonb; v_st jsonb; v_id uuid;
begin
  if not _debug_ok(p_campaign) then raise exception 'Debug spento: lo accende il master dalle Opzioni'; end if;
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
