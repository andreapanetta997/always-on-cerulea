-- =====================================================================
-- Falò degli eroi e gemme protette (23/12/2026)
-- - Falò: gli eroi della campagna (e il master) si scrivono, e gli eroi si
--   regalano gemme, cibo, bombe e oggetti della borsa. Scrive solo il server.
-- - Gemme e chiavi: il giocatore non le cambia più dall'app; le cambiano le
--   funzioni del gioco (premi, bottega, dungeon, doni) e il master.
-- Va dopo 20261227 (non tocca applica_effetti). Poi ripubblicare la funzione `notifica` (azione `falo`).
-- =====================================================================

-- ---------- gemme e chiavi protette ----------
-- trigger a parte da blocca_campi_eroe, così le due protezioni si cambiano senza toccarsi
create or replace function public.blocca_gemme_chiavi() returns trigger
language plpgsql set search_path = public as $$
begin
  -- solo le modifiche dirette dall'app; le funzioni del server girano come owner
  if current_user = 'authenticated' and (new.gemme, new.chiavi) is distinct from (old.gemme, old.chiavi)
     and not is_master(old.campaign_id) then
    raise exception 'Gemme e chiavi le cambiano solo il gioco e il master';
  end if;
  return new;
end $$;
drop trigger if exists blocca_gemme_chiavi on public.heroes;
create trigger blocca_gemme_chiavi before update on public.heroes for each row execute function public.blocca_gemme_chiavi();

-- ---------- falò ----------
create table if not exists public.falo (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  hero_id uuid references public.heroes(id) on delete cascade,     -- chi scrive o dona; vuoto = il master
  a_hero_id uuid references public.heroes(id) on delete set null,  -- chi riceve il dono
  testo text not null default '' check (length(testo) <= 300),
  dono jsonb,                                                      -- {gemme:5} | {spuntini:1} | {oggetti_add:["Arco"]}; vuoto = messaggio
  avvisato boolean not null default false,                         -- notifica già partita
  created_at timestamptz not null default now(),
  constraint falo_non_vuoto check (dono is not null or testo <> '')
);
create index if not exists falo_campaign_id_created_at_idx on public.falo (campaign_id, created_at desc);
create index if not exists falo_hero_id_idx on public.falo (hero_id);
create index if not exists falo_a_hero_id_idx on public.falo (a_hero_id);
alter table public.falo enable row level security;
drop policy if exists "membri leggono il falo" on public.falo;
create policy "membri leggono il falo" on public.falo for select to authenticated using (is_member(campaign_id));

create or replace function public.falo_scrivi(p_campaign uuid, p_testo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_hero uuid; v_id uuid; v_testo text := trim(coalesce(p_testo, ''));
begin
  if not is_master(p_campaign) then
    select id into v_hero from heroes where campaign_id = p_campaign and player_id = auth.uid();
    if v_hero is null then raise exception 'Non hai un eroe in questa campagna'; end if;
  end if;
  if length(v_testo) not between 1 and 300 then raise exception 'Scrivi da 1 a 300 caratteri'; end if;
  insert into falo (campaign_id, hero_id, testo) values (p_campaign, v_hero, v_testo) returning id into v_id;
  return v_id;
end $$;

-- p_cosa = 'gemme' | 'spuntino' | 'pasto' | 'bomba' oppure il nome di un oggetto della borsa
create or replace function public.falo_dona(p_hero uuid, p_a uuid, p_cosa text, p_quanti int default 1, p_testo text default '') returns uuid
language plpgsql security definer set search_path = public as $$
declare da heroes; a heroes; v_id uuid; v_i int; v_campo text; v_dono jsonb; v_piena boolean; v_testo text := trim(coalesce(p_testo, ''));
begin
  if p_hero = p_a then raise exception 'Scegli un compagno'; end if;
  -- sempre nello stesso ordine: due doni incrociati nello stesso istante non si bloccano a vicenda
  perform 1 from heroes where id in (p_hero, p_a) order by id for update;
  select * into da from heroes where id = p_hero and player_id = auth.uid();
  if not found then raise exception 'Eroe non tuo'; end if;
  select * into a from heroes where id = p_a and campaign_id = da.campaign_id;
  if not found then raise exception 'Questo compagno non è nella tua campagna'; end if;
  if length(v_testo) > 300 then raise exception 'Messaggio troppo lungo'; end if;
  v_piena := jsonb_array_length(a.oggetti) + (case when a.bombe > 0 then 1 else 0 end) >= (case when a.borsa_grande then 8 else 4 end);

  v_campo := case p_cosa when 'gemme' then 'gemme' when 'spuntino' then 'spuntini' when 'pasto' then 'pasti' when 'bomba' then 'bombe' end;
  if v_campo is not null then
    if coalesce(p_quanti, 0) < 1 then raise exception 'Quantità non valida'; end if;
    if (to_jsonb(da)->>v_campo)::int < p_quanti then raise exception 'Non ne hai abbastanza'; end if;
    -- la prima bomba occupa uno slot della borsa (la sacca)
    if v_campo = 'bombe' and a.bombe = 0 and v_piena then raise exception 'La borsa di % è piena', a.name; end if;
    v_dono := jsonb_build_object(v_campo, p_quanti);
    perform applica_effetti(p_hero, jsonb_build_object(v_campo, -p_quanti));
    perform applica_effetti(p_a, v_dono);
  else
    select i - 1 into v_i from jsonb_array_elements_text(da.oggetti) with ordinality x(o, i) where o = p_cosa order by i limit 1;
    if v_i is null then raise exception 'Non hai questo oggetto'; end if;
    if v_piena then raise exception 'La borsa di % è piena', a.name; end if;
    v_dono := jsonb_build_object('oggetti_add', jsonb_build_array(p_cosa));
    update heroes set oggetti = oggetti - v_i where id = p_hero;  -- una copia sola
    update heroes set oggetti = oggetti || jsonb_build_array(p_cosa) where id = p_a;
  end if;
  insert into falo (campaign_id, hero_id, a_hero_id, testo, dono) values (da.campaign_id, p_hero, p_a, v_testo, v_dono) returning id into v_id;
  return v_id;
end $$;

-- toglie un messaggio: chi l'ha scritto o il master. I doni restano, sono il registro degli scambi.
create or replace function public.falo_togli(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from falo f where f.id = p_id and f.dono is null
    and (is_master(f.campaign_id) or exists (select 1 from heroes h where h.id = f.hero_id and h.player_id = auth.uid()));
  if not found then raise exception 'Non puoi togliere questo messaggio'; end if;
end $$;

-- ---------- permessi ----------
revoke execute on function public.blocca_gemme_chiavi(), public.falo_scrivi(uuid, text), public.falo_dona(uuid, uuid, text, int, text),
  public.falo_togli(uuid) from public, anon, authenticated;
grant execute on function public.falo_scrivi(uuid, text), public.falo_dona(uuid, uuid, text, int, text), public.falo_togli(uuid) to authenticated;
revoke insert, update, delete, truncate on public.falo from anon, authenticated;

-- ---------- realtime ----------
alter publication supabase_realtime add table public.falo;
