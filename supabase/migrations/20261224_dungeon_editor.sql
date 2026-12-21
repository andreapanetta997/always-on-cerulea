-- =====================================================================
-- Editor dei dungeon (21/12/2026)
-- Il master scrive i suoi dungeon e li tiene in una libreria personale
-- (valgono per tutte le sue campagne). Aprirli usa apri_dungeon con p_def,
-- che li controlla con _dungeon_valido come quelli generati a caso.
-- Va dopo 20261223_dungeon.
-- =====================================================================

create table if not exists public.dungeoni_master (
  id uuid primary key default gen_random_uuid(),
  master_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (length(nome) between 1 and 60),
  def jsonb not null check (pg_column_size(def) < 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dungeoni_master_idx on public.dungeoni_master (master_id, updated_at desc);

alter table public.dungeoni_master enable row level security;
drop policy if exists dungeoni_master_tutto on public.dungeoni_master;
create policy dungeoni_master_tutto on public.dungeoni_master for all to authenticated
  using (master_id = auth.uid()) with check (master_id = auth.uid());

-- una copia di un dungeon pronto da cui partire nell'editor: solo per chi fa il master in almeno una campagna
create or replace function public.copia_dungeon_pronto(p_cod text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from campaigns where master_id = auth.uid()) then raise exception 'Solo il master'; end if;
  return _dungeon_pronto(p_cod);
end $$;
revoke execute on function public.copia_dungeon_pronto(text) from public, anon;
grant execute on function public.copia_dungeon_pronto(text) to authenticated;
