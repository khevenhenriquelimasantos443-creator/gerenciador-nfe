-- Row Level Security: cada usuário só enxerga e altera o que é seu.
-- O service role (Edge Functions) ignora RLS.

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.foods enable row level security;
alter table public.food_portions enable row level security;
alter table public.favorite_foods enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
alter table public.food_corrections enable row level security;
alter table public.weight_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.activities enable row level security;
alter table public.recipes enable row level security;
alter table public.meal_plans enable row level security;
alter table public.fasting_sessions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.friendships enable row level security;
alter table public.achievements enable row level security;
alter table public.nutritionist_patients enable row level security;

-- ─────────────────────────────────────────────────────────────
-- profiles: o usuário lê e edita o próprio perfil, EXCETO a coluna plano.
-- (Privilégio por coluna: sem isso, qualquer um viraria Premium pelo app.)
-- ─────────────────────────────────────────────────────────────
create policy "profiles: ler o próprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: editar o próprio" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (
  nome, sexo, nascimento, altura_cm, nivel_atividade, objetivo, restricoes,
  onboarding_completo, consentimento_saude_em
) on public.profiles to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Tabelas "do usuário" com CRUD completo pelo dono
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'goals', 'favorite_foods', 'meals', 'weight_logs', 'water_logs',
    'activities', 'meal_plans', 'fasting_sessions'
  ] loop
    execute format(
      'create policy "%1$s: dono lê" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: dono cria" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: dono edita" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: dono apaga" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- meal_items: além de ser o dono, a refeição de destino tem que ser sua.
create policy "meal_items: dono lê" on public.meal_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "meal_items: dono cria" on public.meal_items
  for insert to authenticated with check (
    exists (select 1 from public.meals m where m.id = meal_id and m.user_id = (select auth.uid()))
  );
create policy "meal_items: dono edita" on public.meal_items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (exists (select 1 from public.meals m where m.id = meal_id and m.user_id = (select auth.uid())));
create policy "meal_items: dono apaga" on public.meal_items
  for delete to authenticated using (user_id = (select auth.uid()));

-- food_corrections: o usuário só registra e lê as próprias.
create policy "food_corrections: dono lê" on public.food_corrections
  for select to authenticated using (user_id = (select auth.uid()));
create policy "food_corrections: dono cria" on public.food_corrections
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- foods: bases oficiais e Open Food Facts são públicas para quem está
-- logado; alimentos "usuario" só aparecem para quem criou.
-- Inserções TACO/TBCA/OFF são feitas pelo servidor (service role).
-- ─────────────────────────────────────────────────────────────
create policy "foods: ler públicos e os próprios" on public.foods
  for select to authenticated
  using (fonte <> 'usuario' or criado_por = (select auth.uid()));
create policy "foods: criar alimento próprio" on public.foods
  for insert to authenticated
  with check (fonte = 'usuario' and criado_por = (select auth.uid()));
create policy "foods: editar alimento próprio" on public.foods
  for update to authenticated
  using (fonte = 'usuario' and criado_por = (select auth.uid()))
  with check (fonte = 'usuario' and criado_por = (select auth.uid()));
create policy "foods: apagar alimento próprio" on public.foods
  for delete to authenticated
  using (fonte = 'usuario' and criado_por = (select auth.uid()));

create policy "food_portions: ler" on public.food_portions
  for select to authenticated
  using (exists (select 1 from public.foods f where f.id = food_id));

-- recipes: catálogo público (escrita só pelo servidor)
create policy "recipes: ler" on public.recipes for select to authenticated using (true);

-- ai_usage / achievements: o usuário só lê; quem escreve é o servidor.
create policy "ai_usage: dono lê" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.ai_usage from anon, authenticated;

create policy "achievements: dono lê" on public.achievements
  for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.achievements from anon, authenticated;

-- friendships: as duas pontas enxergam; quem convida cria; quem é
-- convidado aceita; qualquer uma desfaz.
create policy "friendships: participantes leem" on public.friendships
  for select to authenticated
  using (user_id = (select auth.uid()) or friend_id = (select auth.uid()));
create policy "friendships: convidar" on public.friendships
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pendente');
create policy "friendships: convidado aceita" on public.friendships
  for update to authenticated
  using (friend_id = (select auth.uid()))
  with check (friend_id = (select auth.uid()));
create policy "friendships: desfazer" on public.friendships
  for delete to authenticated
  using (user_id = (select auth.uid()) or friend_id = (select auth.uid()));

-- nutritionist_patients (Fase 4): as duas pontas leem; o paciente encerra.
create policy "nutritionist_patients: participantes leem" on public.nutritionist_patients
  for select to authenticated
  using (nutri_id = (select auth.uid()) or paciente_id = (select auth.uid()));
create policy "nutritionist_patients: paciente encerra" on public.nutritionist_patients
  for delete to authenticated
  using (paciente_id = (select auth.uid()));

-- Nada é acessível sem login.
revoke all on all tables in schema public from anon;
revoke execute on function public.search_foods(text, integer) from public, anon;
revoke execute on function public.match_food(text, integer) from public, anon;
revoke execute on function public.nota_itens(jsonb) from public, anon;
grant execute on function public.search_foods(text, integer) to authenticated, service_role;
grant execute on function public.match_food(text, integer) to authenticated, service_role;
grant execute on function public.nota_itens(jsonb) to authenticated, service_role;
