-- Regras nutricionais no banco: busca, nota A–E, cálculo dos itens e cota de IA.
-- Princípio do SPEC: os números nutricionais vêm SEMPRE de foods.

-- ─────────────────────────────────────────────────────────────
-- Nota A–E (simplificação do Nutri-Score para sólidos, por 100 g)
-- Negativos: energia, açúcar, gordura saturada, sódio (+3 se ultraprocessado)
-- Positivos: fibra, proteína
-- ─────────────────────────────────────────────────────────────
create or replace function public.calc_nota(
  p_kcal numeric,
  p_prot numeric,
  p_fibra numeric,
  p_acucar numeric,
  p_sodio_mg numeric,
  p_gord_sat numeric,
  p_ultraprocessado boolean
)
returns char(1)
language plpgsql
immutable
set search_path = ''
as $$
declare
  negativos int;
  positivos int;
  pontos int;
begin
  negativos :=
      least(10, floor(coalesce(p_kcal, 0) * 4.184 / 335))::int
    + least(10, floor(coalesce(p_acucar, 0) / 4.5))::int
    + least(10, floor(coalesce(p_gord_sat, 0) / 1.0))::int
    + least(10, floor(coalesce(p_sodio_mg, 0) / 90))::int;
  positivos := least(5, floor(coalesce(p_fibra, 0) / 0.9))::int;
  -- Como no Nutri-Score: com muitos pontos negativos, a proteína não compensa
  -- (evita fritura/embutido com nota boa só por ter proteína).
  if negativos < 11 then
    positivos := positivos + least(5, floor(coalesce(p_prot, 0) / 1.6))::int;
  end if;
  pontos := negativos - positivos + case when p_ultraprocessado then 3 else 0 end;

  return case
    when pontos <= -1 then 'A'
    when pontos <= 2 then 'B'
    when pontos <= 10 then 'C'
    when pontos <= 18 then 'D'
    else 'E'
  end;
end;
$$;

-- foods: mantém o texto de busca e a nota de cada alimento.
create or replace function public.tg_foods_derivados()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.busca := public.normalizar_texto(
    concat_ws(' ', new.nome, new.marca, array_to_string(new.sinonimos, ' '))
  );
  new.nota := public.calc_nota(
    new.kcal_100g, new.prot, new.fibra, new.acucar, new.sodio, new.gord_sat, new.ultraprocessado
  );
  return new;
end;
$$;

create trigger foods_derivados
before insert or update of nome, marca, sinonimos, kcal_100g, prot, fibra, acucar, sodio, gord_sat, ultraprocessado
on public.foods
for each row execute function public.tg_foods_derivados();

create index foods_busca_trgm_idx on public.foods using gin (busca extensions.gin_trgm_ops);

-- ─────────────────────────────────────────────────────────────
-- meal_items: valores calculados a partir de foods × gramas
-- ─────────────────────────────────────────────────────────────
create or replace function public.tg_meal_items_calcular()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  f public.foods;
  fator numeric;
begin
  -- Roda com as permissões de quem insere: um alimento privado de outro
  -- usuário não é visível (RLS) e a inserção falha.
  select * into f from public.foods where id = new.food_id;
  if not found then
    raise exception 'Alimento % não encontrado', new.food_id using errcode = 'foreign_key_violation';
  end if;

  select m.user_id into new.user_id from public.meals m where m.id = new.meal_id;

  fator := new.gramas / 100.0;
  new.nome := f.nome || coalesce(' (' || f.marca || ')', '');
  new.kcal := round(f.kcal_100g * fator, 2);
  new.prot := round(f.prot * fator, 2);
  new.carb := round(f.carb * fator, 2);
  new.gord := round(f.gord * fator, 2);
  new.fibra := round(coalesce(f.fibra, 0) * fator, 2);
  new.acucar := round(coalesce(f.acucar, 0) * fator, 2);
  new.sodio := round(coalesce(f.sodio, 0) * fator, 2);
  new.gord_sat := round(coalesce(f.gord_sat, 0) * fator, 2);
  return new;
end;
$$;

create trigger meal_items_calcular
before insert or update on public.meal_items
for each row execute function public.tg_meal_items_calcular();

-- Nota de um conjunto de itens [{food_id, gramas}] — usada na prévia da IA
-- e no recálculo da refeição.
create or replace function public.nota_itens(p_itens jsonb)
returns char(1)
language sql
stable
set search_path = ''
as $$
  with itens as (
    select (i ->> 'food_id')::bigint as food_id, (i ->> 'gramas')::numeric as gramas
    from jsonb_array_elements(p_itens) i
  ),
  tot as (
    select
      sum(i.gramas) as g,
      sum(f.kcal_100g * i.gramas) as kcal,
      sum(f.prot * i.gramas) as prot,
      sum(coalesce(f.fibra, 0) * i.gramas) as fibra,
      sum(coalesce(f.acucar, 0) * i.gramas) as acucar,
      sum(coalesce(f.sodio, 0) * i.gramas) as sodio,
      sum(coalesce(f.gord_sat, 0) * i.gramas) as gord_sat,
      sum(case when f.ultraprocessado then i.gramas else 0 end) as g_ultra
    from itens i
    join public.foods f on f.id = i.food_id
    where i.gramas > 0
  )
  select case when g is null or g = 0 then null else public.calc_nota(
    kcal / g, prot / g, fibra / g, acucar / g, sodio / g, gord_sat / g, g_ultra / g > 0.3
  ) end
  from tot
$$;

create or replace function public.tg_meal_nota()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  alvo uuid := coalesce(new.meal_id, old.meal_id);
begin
  update public.meals m
  set nota = public.nota_itens(
    coalesce(
      (select jsonb_agg(jsonb_build_object('food_id', mi.food_id, 'gramas', mi.gramas))
       from public.meal_items mi where mi.meal_id = alvo),
      '[]'::jsonb
    )
  )
  where m.id = alvo;
  return null;
end;
$$;

create trigger meal_items_nota
after insert or update or delete on public.meal_items
for each row execute function public.tg_meal_nota();

-- ─────────────────────────────────────────────────────────────
-- Busca
-- ─────────────────────────────────────────────────────────────

-- Busca manual do app. SECURITY INVOKER: respeita RLS (alimentos de outros
-- usuários não aparecem).
create or replace function public.search_foods(q text, lim integer default 30)
returns setof public.foods
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select public.normalizar_texto(trim(q)) as q,
           array_remove(string_to_array(public.normalizar_texto(trim(q)), ' '), '') as palavras
  )
  select f.*
  from public.foods f, t
  where length(t.q) >= 2
    and (
      not exists (select 1 from unnest(t.palavras) w where f.busca not like '%' || w || '%')
      or t.q <% f.busca
    )
  order by
    (not exists (select 1 from unnest(t.palavras) w where f.busca not like '%' || w || '%')) desc,
    (f.busca like t.q || '%') desc,
    word_similarity(t.q, f.busca) desc,
    length(f.nome)
  limit least(greatest(lim, 1), 100)
$$;

-- Casamento nome-da-IA → alimento. Retorna os candidatos com score 0–1.
create or replace function public.match_food(q text, lim integer default 5)
returns table (food jsonb, score real)
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select public.normalizar_texto(trim(q)) as q,
           array_remove(string_to_array(public.normalizar_texto(trim(q)), ' '), '') as palavras
  ),
  c as (
    select f,
      greatest(word_similarity(t.q, f.busca), similarity(t.q, f.busca))
      + case when not exists (select 1 from unnest(t.palavras) w where f.busca not like '%' || w || '%')
             then 0.25 else 0 end
      -- prefere bases oficiais a produtos de marca quando o nome é genérico
      + case when f.fonte in ('TACO', 'TBCA') then 0.05 else 0 end as s
    from public.foods f, t
    where length(t.q) >= 2
      and (t.q <% f.busca
           or exists (select 1 from unnest(t.palavras) w where length(w) >= 4 and f.busca like '%' || w || '%'))
  )
  select to_jsonb(c.f) - 'busca' as food, least(c.s, 1)::real as score
  from c
  order by c.s desc, length((c.f).nome)
  limit least(greatest(lim, 1), 20)
$$;

-- ─────────────────────────────────────────────────────────────
-- Cota de IA (somente service role)
-- Retorna o novo total do dia, ou -1 se o limite já foi atingido.
-- p_limite NULL = ilimitado (Premium).
-- ─────────────────────────────────────────────────────────────
create or replace function public.consumir_cota_ia(p_user uuid, p_tipo text, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  novo integer;
begin
  if p_limite is not null and p_limite <= 0 then
    return -1;
  end if;

  insert into public.ai_usage as u (user_id, data, tipo, qtd)
  values (p_user, hoje, p_tipo, 1)
  on conflict (user_id, data, tipo) do update
    set qtd = u.qtd + 1
    where p_limite is null or u.qtd < p_limite
  returning u.qtd into novo;

  return coalesce(novo, -1);
end;
$$;

create or replace function public.devolver_cota_ia(p_user uuid, p_tipo text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
  set qtd = greatest(qtd - 1, 0)
  where user_id = p_user
    and tipo = p_tipo
    and data = (now() at time zone 'America/Sao_Paulo')::date
$$;

revoke execute on function public.consumir_cota_ia(uuid, text, integer) from public, anon, authenticated;
revoke execute on function public.devolver_cota_ia(uuid, text) from public, anon, authenticated;
grant execute on function public.consumir_cota_ia(uuid, text, integer) to service_role;
grant execute on function public.devolver_cota_ia(uuid, text) to service_role;
