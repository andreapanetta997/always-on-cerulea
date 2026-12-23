-- =====================================================================
-- Prossima sessione ed eroe in pausa (22/12/2026)
-- 1) Il master fissa data e ora della prossima sessione, i giocatori
--    dicono se ci sono; un riassunto leggibile da tutti racconta cosa è
--    successo dall'ultima sessione.
-- 2) Un eroe in pausa non conta nei voti, nell'obiettivo di gruppo e nei
--    contrattacchi della bestia.
-- Ridefinisce gioca_minigioco, vota_strada, _aggiorna_bestia e
-- attacca_bestia. Va dopo 20261226. Poi ripubblicare la funzione notifica.
-- =====================================================================

-- ============================ PROSSIMA SESSIONE ============================

-- una riga per campagna: la prossima sessione fissata
create table if not exists public.sessioni (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade,
  quando timestamptz not null,
  nota text not null default '' check (length(nota) <= 120)   -- dove ci si vede, cosa portare
);

-- la risposta vale per la data in cui è stata data: se il master sposta la sessione si richiede a tutti
create table if not exists public.presenze (
  campaign_id uuid not null references public.sessioni(campaign_id) on delete cascade,
  hero_id uuid not null references public.heroes(id) on delete cascade,
  quando timestamptz not null,
  risposta text not null check (risposta in ('si', 'forse', 'no')),
  primary key (campaign_id, hero_id)
);

-- inizio della sessione prima dell'ultima: serve al riassunto letto a inizio serata
alter table public.campaigns add column if not exists sessione_prima timestamptz;
-- il master può tenere un evento fuori dal riassunto del gruppo
alter table public.events add column if not exists fuori_riassunto boolean not null default false;

alter table public.sessioni enable row level security;
alter table public.presenze enable row level security;
drop policy if exists "membri vedono la prossima sessione" on public.sessioni;
create policy "membri vedono la prossima sessione" on public.sessioni for select to authenticated using (is_member(campaign_id));
drop policy if exists "membri vedono le presenze" on public.presenze;
create policy "membri vedono le presenze" on public.presenze for select to authenticated using (is_member(campaign_id));

-- p_quando null = sessione annullata
create or replace function public.fissa_sessione(p_campaign uuid, p_quando timestamptz, p_nota text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_master(p_campaign) then raise exception 'Solo il master'; end if;
  if p_quando is null then delete from sessioni where campaign_id = p_campaign; return; end if;
  if p_quando < now() then raise exception 'Scegli una data futura'; end if;
  insert into sessioni (campaign_id, quando, nota) values (p_campaign, p_quando, trim(coalesce(p_nota, '')))
    on conflict (campaign_id) do update set quando = excluded.quando, nota = excluded.nota;
end $$;

create or replace function public.rispondi_sessione(p_hero uuid, p_risposta text) returns void
language plpgsql security definer set search_path = public as $$
declare s sessioni;
begin
  select s0.* into s from sessioni s0 join heroes h on h.campaign_id = s0.campaign_id where h.id = p_hero and h.player_id = auth.uid();
  if not found then raise exception 'Nessuna sessione fissata'; end if;
  insert into presenze (campaign_id, hero_id, quando, risposta) values (s.campaign_id, p_hero, s.quando, p_risposta)
    on conflict (campaign_id, hero_id) do update set quando = excluded.quando, risposta = excluded.risposta;
end $$;

-- "Inizia nuova sessione da adesso". Un secondo tocco entro 12 ore è la stessa serata: non perde il riassunto
create or replace function public.inizia_sessione(p_campaign uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
begin
  if not is_master(p_campaign) then raise exception 'Solo il master'; end if;
  update campaigns set
    sessione_prima = case when ultima_sessione > now() - interval '12 hours' then sessione_prima else ultima_sessione end,
    ultima_sessione = now()
  where id = p_campaign;
  -- la data fissata era questa: si toglie. Una sessione più avanti resta
  delete from sessioni where campaign_id = p_campaign and quando < now() + interval '12 hours';
  return now();
end $$;

-- Cosa è successo tra una sessione e l'altra, per tutti i membri. Nelle 12 ore dopo l'inizio di una
-- sessione racconta il periodo appena chiuso (si legge a inizio serata), poi riparte da lì.
-- Gli eventi dei compagni non sono leggibili dalle tabelle: passa solo ciò che serve al racconto.
create or replace function public.riassunto_campagna(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c campaigns; v_da timestamptz; v_a timestamptz := now(); v_serata boolean;
begin
  if not is_member(p_campaign) then raise exception 'Non fai parte di questa campagna'; end if;
  select * into c from campaigns where id = p_campaign;
  v_serata := coalesce(c.ultima_sessione > now() - interval '12 hours', false);
  if v_serata then v_a := c.ultima_sessione; end if;
  v_da := coalesce(case when v_serata then c.sessione_prima else c.ultima_sessione end, c.created_at);
  return jsonb_build_object('da', v_da, 'a', v_a, 'serata', v_serata,
    'prima', case when v_serata then c.sessione_prima is null else c.ultima_sessione is null end,
    'eventi', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'hero_id', e.hero_id, 'luogo', e.luogo, 'scenario', e.scenario,
        'scelta', coalesce(e.opzioni -> e.scelta ->> 'testo', e.testo_libero), 'esito', e.esito, 'effetti', e.effetti, 'quando', e.resolved_at) order by e.resolved_at)
      from events e where e.campaign_id = p_campaign and e.stato = 'risolto' and not e.fuori_riassunto and e.resolved_at > v_da and e.resolved_at <= v_a), '[]'),
    'strade', coalesce((select jsonb_agg(s.scelta order by s.created_at)
      from strade s where s.campaign_id = p_campaign and s.scelta is not null and s.created_at > v_da and s.created_at <= v_a), '[]'),
    'bestie', coalesce((select jsonb_agg(jsonb_build_object('nome', b.nome, 'finale', b.finale,
        -- la fuga si scrive solo al primo attacco successivo: qui vale già dal giorno dopo la fine
        'stato', case when b.stato = 'viva' and (now() at time zone 'Europe/Rome')::date > b.inizio + 6 then 'fuggita' else b.stato end) order by b.created_at)
      from bestie b where b.campaign_id = p_campaign and b.created_at > v_da and b.created_at <= v_a), '[]'),
    'dungeon', coalesce((select jsonb_agg(jsonb_build_object('nome', d.nome, 'stato', d.stato, 'finale', d.finale) order by d.created_at)
      from dungeoni d where d.campaign_id = p_campaign and d.created_at <= v_a
        and (d.created_at > v_da or exists (select 1 from mosse_dungeon m where m.dungeon_id = d.id and m.created_at > v_da and m.created_at <= v_a))), '[]'),
    'tesoro', (select jsonb_build_object('hero_id', t.trovato_da, 'cosa', t.descrizione)
      from tesori t where t.campaign_id = p_campaign and t.trovato_da is not null and t.trovato_il > v_da and t.trovato_il <= v_a),
    'eroi', coalesce((select jsonb_agg(jsonb_build_object('hero_id', h.id, 'partite', p.partite, 'gemme', p.gemme, 'curiosita', p.curiosita, 'acquisti', q.acquisti) order by h.created_at)
      from heroes h
      cross join lateral (select count(*) partite, coalesce(sum((m.premio->>'gemme')::int), 0) gemme,
          coalesce(jsonb_agg(m.premio->>'curiosita') filter (where m.premio ? 'curiosita'), '[]') curiosita
        from minigiochi m where m.hero_id = h.id and m.stato = 'fine' and m.created_at > v_da and m.created_at <= v_a) p
      cross join lateral (select count(*) acquisti from acquisti x where x.hero_id = h.id and x.tipo = 'compra' and x.created_at > v_da and x.created_at <= v_a) q
      where h.campaign_id = p_campaign and (p.partite > 0 or q.acquisti > 0)), '[]'));
end $$;

-- ============================ EROE IN PAUSA ============================

-- null = in gioco; altrimenti il giorno da cui è in pausa
alter table public.heroes add column if not exists pausa_dal date;

-- si cambia solo da metti_in_pausa, anche per il master: prima vanno chiusi i giorni passati della bestia
create or replace function public.blocca_pausa() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and new.pausa_dal is distinct from old.pausa_dal then
    raise exception 'La pausa si cambia dal suo tasto nella scheda';
  end if;
  return new;
end $$;
drop trigger if exists blocca_pausa on public.heroes;
create trigger blocca_pausa before update on public.heroes for each row execute function public.blocca_pausa();

-- obiettivo di gruppo della settimana: tutti gli eroi in gioco con almeno 5 partite finite da lunedì
create or replace function public._controlla_obiettivo(p_campaign uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare lun date := date_trunc('week', (now() at time zone 'Europe/Rome'))::date;
begin
  if not exists (select 1 from heroes where campaign_id = p_campaign and pausa_dal is null) then return false; end if;
  if exists (select 1 from heroes x where x.campaign_id = p_campaign and x.pausa_dal is null
             and (select count(*) from minigiochi y where y.hero_id = x.id and y.stato = 'fine' and y.giorno between lun and lun + 6) < 5) then return false; end if;
  insert into obiettivi_gruppo (campaign_id, settimana) values (p_campaign, lun) on conflict do nothing;
  if not found then return false; end if;
  perform applica_effetti(x.id, '{"chiavi":1}') from heroes x where x.campaign_id = p_campaign and x.pausa_dal is null;
  return true;
end $$;

-- la mette e la toglie il giocatore per il suo eroe, o il master per tutti
create or replace function public.metti_in_pausa(p_hero uuid, p_pausa boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h heroes; v_id uuid; v_scelta text; v_gruppo boolean := false;
begin
  select * into h from heroes where id = p_hero and (player_id = auth.uid() or is_master(campaign_id)) for update;
  if not found then raise exception 'Eroe non tuo'; end if;
  if p_pausa = (h.pausa_dal is not null) then return jsonb_build_object('scelta', null, 'gruppo', false); end if;
  -- la pausa non vale all'indietro: i giorni già finiti si contano com'era prima
  select id into v_id from bestie where campaign_id = h.campaign_id and stato = 'viva';
  if v_id is not null then perform _aggiorna_bestia(v_id); end if;
  update heroes set pausa_dal = case when p_pausa then (now() at time zone 'Europe/Rome')::date end where id = p_hero;
  if p_pausa then
    -- forse mancava solo questo eroe
    select id into v_id from strade s where s.campaign_id = h.campaign_id and s.aperta;
    if v_id is not null
      and exists (select 1 from heroes x where x.campaign_id = h.campaign_id and x.pausa_dal is null)
      and not exists (select 1 from heroes x where x.campaign_id = h.campaign_id and x.pausa_dal is null
                      and not exists (select 1 from voti_strada v where v.strada_id = v_id and v.hero_id = x.id)) then
      v_scelta := _decidi_strada(v_id);
    end if;
    v_gruppo := _controlla_obiettivo(h.campaign_id);
  end if;
  return jsonb_build_object('scelta', v_scelta, 'gruppo', v_gruppo);
end $$;

-- ---------- come prima, ma contano solo gli eroi in gioco ----------
CREATE OR REPLACE FUNCTION public.gioca_minigioco(p_hero uuid, p_gioco text, p_casella integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  h heroes; m minigiochi; oggi date := (now() at time zone 'Europe/Rome')::date;
  e jsonb; v_premio jsonb; bonus boolean := false; mossa int := p_casella;
  adesso float := extract(epoch from clock_timestamp()) * 1000; attesa int;
  ieri int; altroieri int; v_riposo boolean := false; nome text; t tesori; gruppo boolean := false;
  v_esca boolean; v_pala boolean := false; v_dati jsonb;
begin
  select * into h from heroes where id = p_hero and player_id = auth.uid();
  if not found then raise exception 'Eroe non tuo'; end if;
  if h.pausa_dal is not null then raise exception 'Il tuo eroe è in pausa: rimettilo in gioco'; end if;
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
    gruppo := _controlla_obiettivo(h.campaign_id);
  else
    update minigiochi set premio = v_premio, passi = (e->>'passi')::int, dati = case when e->'dati' = '{}' then dati else e->'dati' end where id = m.id returning * into m;
  end if;
  return to_jsonb(m) || jsonb_build_object('bonus', bonus, 'perso', e->'perso', 'gruppo', gruppo, 'pala', v_pala);
end $function$;

create or replace function public.vota_strada(p_strada uuid, p_hero uuid, p_casella text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s strade; v_tot int; v_voti int; v_scelta text; v_pausa date;
begin
  select * into s from strade where id = p_strada and aperta;
  if not found then raise exception 'La votazione è chiusa'; end if;
  if not exists (select 1 from heroes where id = p_hero and player_id = auth.uid() and campaign_id = s.campaign_id) then raise exception 'Eroe non tuo'; end if;
  select pausa_dal into v_pausa from heroes where id = p_hero;
  if v_pausa is not null then raise exception 'Il tuo eroe è in pausa: rimettilo in gioco'; end if;
  if not exists (select 1 from jsonb_array_elements(s.opzioni) o where o->>'casella' = p_casella) then raise exception 'Strada non valida'; end if;
  insert into voti_strada (strada_id, hero_id, campaign_id, casella) values (p_strada, p_hero, s.campaign_id, p_casella)
    on conflict (strada_id, hero_id) do update set casella = excluded.casella;
  select count(*) into v_tot from heroes where campaign_id = s.campaign_id and pausa_dal is null;
  select count(*) into v_voti from voti_strada x join heroes y on y.id = x.hero_id where x.strada_id = p_strada and y.pausa_dal is null;
  if v_voti >= v_tot then v_scelta := _decidi_strada(p_strada); end if;
  return jsonb_build_object('voti', v_voti, 'eroi', v_tot, 'scelta', v_scelta);
end $$;

create or replace function public._aggiorna_bestia(p_bestia uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bestie; oggi date := (now() at time zone 'Europe/Rome')::date; g date;
begin
  select * into b from bestie where id = p_bestia and stato = 'viva' for update;
  if not found then return; end if;
  g := b.controllato;
  while g < oggi loop
    -- qualcuno non ha attaccato il giorno g: la bestia contrattacca tutto il gruppo (uno scudo la ferma)
    if exists (select 1 from heroes h where h.campaign_id = b.campaign_id and h.pausa_dal is null
               and not exists (select 1 from colpi_bestia c where c.bestia_id = b.id and c.hero_id = h.id and c.giorno = g)) then
      if b.scudi > 0 then b.scudi := b.scudi - 1;
      else
        -- l'Amuleto di corteccia (bottega) para il primo colpo e si consuma
        perform applica_effetti(h.id, '{"cuori":-1}') from heroes h where h.campaign_id = b.campaign_id and h.pausa_dal is null and not h.segni ? 'Amuleto di corteccia';
        perform applica_effetti(h.id, '{"segni_remove":["Amuleto di corteccia"]}') from heroes h where h.campaign_id = b.campaign_id and h.pausa_dal is null and h.segni ? 'Amuleto di corteccia';
      end if;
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
  if h.pausa_dal is not null then raise exception 'Il tuo eroe è in pausa: rimettilo in gioco'; end if;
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
      from heroes x where x.campaign_id = h.campaign_id
        -- chi è in pausa ha la sua parte solo se ha colpito questa bestia
        and (x.pausa_dal is null or exists (select 1 from colpi_bestia c where c.bestia_id = b.id and c.hero_id = x.id));
    update bestie set pv = 0, stato = 'sconfitta', finale = p_hero, scudi = b.scudi, debole = null where id = b.id;
  else
    update bestie set pv = b.pv, scudi = b.scudi, debole = b.debole where id = b.id;
  end if;
  return jsonb_build_object('dadi', v_dadi, 'danno', v_danno, 'doppio', v_doppio, 'scudo', v_scudo, 'debole', v_debole, 'pv', b.pv, 'sconfitta', b.pv = 0);
end $$;

-- ============================ PERMESSI E REALTIME ============================
revoke execute on function public.fissa_sessione(uuid, timestamptz, text), public.rispondi_sessione(uuid, text), public.inizia_sessione(uuid),
  public.riassunto_campagna(uuid), public.metti_in_pausa(uuid, boolean), public._controlla_obiettivo(uuid), public.blocca_pausa()
  from public, anon, authenticated;
grant execute on function public.fissa_sessione(uuid, timestamptz, text), public.rispondi_sessione(uuid, text), public.inizia_sessione(uuid),
  public.riassunto_campagna(uuid), public.metti_in_pausa(uuid, boolean) to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sessioni') then
    alter publication supabase_realtime add table public.sessioni, public.presenze;
  end if;
end $$;
