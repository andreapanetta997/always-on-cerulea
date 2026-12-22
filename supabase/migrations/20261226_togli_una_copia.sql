-- Always On Cerulea · "Perde oggetto" e "Perde segno" tolgono una copia sola (22/12/2026)
-- Prima applica_effetti toglieva tutte le voci con lo stesso nome: chi aveva due bottiglie vuote
-- e ne perdeva una le perdeva entrambe. Per toglierne due si mette l'effetto due volte.
-- Va dopo 20261225_debug_master. Si può rieseguire.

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
    update heroes set oggetti = coalesce(oggetti - (select (i - 1)::int from jsonb_array_elements_text(oggetti) with ordinality t(x, i) where x = o order by i limit 1), oggetti) where id = p_hero;
  end loop;
  for o in select jsonb_array_elements_text(coalesce(e->'segni_add','[]'::jsonb)) loop
    update heroes set segni = segni || to_jsonb(o) where id = p_hero;
  end loop;
  for o in select jsonb_array_elements_text(coalesce(e->'segni_remove','[]'::jsonb)) loop
    update heroes set segni = coalesce(segni - (select (i - 1)::int from jsonb_array_elements_text(segni) with ordinality t(x, i) where x = o order by i limit 1), segni) where id = p_hero;
  end loop;
end $function$;
