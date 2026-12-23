-- =====================================================================
-- La borsa si riempie solo giocando (23/12/2026)
-- Il giocatore può togliere o usare dall'app oggetti, cibo, bombe e curiosità
-- del suo eroe, ma non aggiungerne: prima poteva scriversi un oggetto e
-- venderlo in bottega. Le aggiunte le fanno il gioco (premi, bottega,
-- dungeon, doni) e il master. Va dopo 20261228_falo_gemme.sql.
-- =====================================================================

create or replace function public.blocca_aggiunte_eroe() returns trigger
language plpgsql set search_path = public as $$
declare v_piene int;
begin
  -- solo le modifiche dirette dall'app; le funzioni del server girano come owner
  if current_user <> 'authenticated' or is_master(old.campaign_id) then return new; end if;
  if new.spuntini > old.spuntini or new.pasti > old.pasti or new.bombe > old.bombe or not (new.curiosita <@ old.curiosita)
     or cardinality(new.curiosita) > cardinality(old.curiosita) then
    raise exception 'Cibo, bombe e curiosità li aggiungono solo il gioco e il master';
  end if;
  if new.oggetti is distinct from old.oggetti then
    if jsonb_typeof(new.oggetti) <> 'array' then raise exception 'Borsa non valida'; end if;
    -- bottiglie piene usate: ognuna può lasciare una bottiglia vuota
    select count(*) filter (where v) - count(*) filter (where not v) into v_piene from (
      select true v from jsonb_array_elements_text(old.oggetti) o where o like 'Bottiglia: %'
      union all select false from jsonb_array_elements_text(new.oggetti) o where o like 'Bottiglia: %') x;
    if exists (
      select 1 from (select o, count(*) n from jsonb_array_elements(new.oggetti) o group by o) dopo
      left join (select o, count(*) n from jsonb_array_elements(old.oggetti) o group by o) prima using (o)
      where dopo.n > coalesce(prima.n, 0) + case when dopo.o = '"Bottiglia vuota"'::jsonb then greatest(v_piene, 0) else 0 end) then
      raise exception 'Gli oggetti li aggiungono solo il gioco e il master';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.blocca_aggiunte_eroe() from public, anon, authenticated;
create trigger blocca_aggiunte_eroe before update on public.heroes for each row execute function public.blocca_aggiunte_eroe();
