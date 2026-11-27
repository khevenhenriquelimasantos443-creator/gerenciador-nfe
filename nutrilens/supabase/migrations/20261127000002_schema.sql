-- Tabelas da seção "Modelo de dados" do SPEC.md.
-- Datas de diário (meals.data, water_logs.data...) são a data LOCAL do usuário,
-- enviada pelo app; não usamos current_date do servidor (que é UTC).

-- ─────────────────────────────────────────────────────────────
-- profiles: 1 linha por usuário, criada por trigger no cadastro
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  sexo text check (sexo in ('masculino', 'feminino')),
  nascimento date,
  altura_cm numeric(5, 1) check (altura_cm between 80 and 250),
  nivel_atividade text check (
    nivel_atividade in ('sedentario', 'leve', 'moderado', 'intenso', 'muito_intenso')
  ),
  objetivo text check (objetivo in ('emagrecer', 'manter', 'ganhar_massa')),
  restricoes text[] not null default '{}',
  -- plano só é alterado pelo servidor (webhook do RevenueCat / service role).
  plano text not null default 'free' check (plano in ('free', 'premium')),
  onboarding_completo boolean not null default false,
  -- LGPD: dado de saúde é sensível — guardamos quando o usuário consentiu.
  consentimento_saude_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- goals: histórico de metas; a vigente é a mais recente <= data
-- ─────────────────────────────────────────────────────────────
create table public.goals (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kcal integer not null check (kcal between 800 and 6000),
  proteina_g integer not null check (proteina_g >= 0),
  carbo_g integer not null check (carbo_g >= 0),
  gordura_g integer not null check (gordura_g >= 0),
  agua_ml integer not null default 2000 check (agua_ml between 500 and 8000),
  peso_meta_kg numeric(5, 1),
  vigente_desde date not null,
  created_at timestamptz not null default now()
);
create index goals_user_vigencia_idx on public.goals (user_id, vigente_desde desc, created_at desc);

-- ─────────────────────────────────────────────────────────────
-- foods: base nutricional (TACO/TBCA/Open Food Facts/usuário)
-- Valores por 100 g. É a ÚNICA fonte de números nutricionais do app.
-- ─────────────────────────────────────────────────────────────
create table public.foods (
  id bigint generated always as identity primary key,
  nome text not null,
  marca text,
  fonte text not null check (fonte in ('TACO', 'TBCA', 'OFF', 'usuario')),
  -- identificador na fonte original (slug do nome na TACO, código EAN no OFF...)
  fonte_id text,
  codigo_barras text unique,
  categoria text,
  kcal_100g numeric(7, 2) not null check (kcal_100g >= 0),
  prot numeric(7, 2) not null default 0,
  carb numeric(7, 2) not null default 0,
  gord numeric(7, 2) not null default 0,
  fibra numeric(7, 2),
  acucar numeric(7, 2),
  sodio numeric(8, 2), -- mg por 100 g
  gord_sat numeric(7, 2),
  ultraprocessado boolean not null default false,
  micros jsonb not null default '{}',
  nota char(1) check (nota in ('A', 'B', 'C', 'D', 'E')),
  sinonimos text[] not null default '{}',
  -- texto normalizado para busca (nome + marca + sinônimos), mantido por trigger
  busca text not null default '',
  criado_por uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (fonte, fonte_id),
  check (fonte <> 'usuario' or criado_por is not null)
);

create table public.food_portions (
  id bigint generated always as identity primary key,
  food_id bigint not null references public.foods (id) on delete cascade,
  descricao text not null, -- "1 concha", "1 fatia"
  gramas numeric(7, 1) not null check (gramas > 0),
  unique (food_id, descricao)
);

create table public.favorite_foods (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id bigint not null references public.foods (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, food_id)
);

-- ─────────────────────────────────────────────────────────────
-- Diário
-- ─────────────────────────────────────────────────────────────
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  tipo text not null check (tipo in ('cafe', 'almoco', 'lanche', 'jantar', 'extra')),
  foto_url text, -- caminho no bucket meal-photos ({user_id}/{arquivo}.jpg)
  origem text not null check (origem in ('foto', 'voz', 'texto', 'barcode', 'manual')),
  nota char(1) check (nota in ('A', 'B', 'C', 'D', 'E')),
  created_at timestamptz not null default now()
);
create index meals_user_data_idx on public.meals (user_id, data);

-- kcal/prot/carb/gord/... são calculados por trigger a partir de foods × gramas.
-- Qualquer valor enviado pelo cliente nessas colunas é sobrescrito.
create table public.meal_items (
  id bigint generated always as identity primary key,
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id bigint not null references public.foods (id),
  nome text not null default '',
  gramas numeric(7, 1) not null check (gramas > 0 and gramas <= 5000),
  kcal numeric(8, 2) not null default 0,
  prot numeric(7, 2) not null default 0,
  carb numeric(7, 2) not null default 0,
  gord numeric(7, 2) not null default 0,
  fibra numeric(7, 2) not null default 0,
  acucar numeric(7, 2) not null default 0,
  sodio numeric(8, 2) not null default 0,
  gord_sat numeric(7, 2) not null default 0,
  confianca_ia numeric(3, 2) check (confianca_ia between 0 and 1),
  created_at timestamptz not null default now()
);
create index meal_items_meal_idx on public.meal_items (meal_id);
create index meal_items_user_idx on public.meal_items (user_id, created_at desc);

-- Pipeline de IA, passo 8: o que o usuário corrigiu no resultado da foto.
create table public.food_corrections (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_id uuid references public.meals (id) on delete set null,
  nome_ia text not null,
  food_id_sugerido bigint references public.foods (id) on delete set null,
  food_id_escolhido bigint references public.foods (id) on delete set null,
  gramas_ia numeric(7, 1),
  gramas_final numeric(7, 1),
  removido boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.weight_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  peso_kg numeric(5, 1) not null check (peso_kg between 20 and 400),
  cintura_cm numeric(5, 1) check (cintura_cm between 30 and 250),
  gordura_pct numeric(4, 1) check (gordura_pct between 2 and 70),
  created_at timestamptz not null default now(),
  unique (user_id, data)
);

-- Cada linha é um registro (ex.: 1 copo de 250 ml). Total do dia = soma.
create table public.water_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  ml integer not null check (ml between 1 and 3000),
  created_at timestamptz not null default now()
);
create index water_logs_user_data_idx on public.water_logs (user_id, data);

create table public.activities (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  tipo text not null,
  kcal integer not null check (kcal >= 0),
  fonte text not null check (fonte in ('health', 'strava', 'manual')),
  created_at timestamptz not null default now()
);
create index activities_user_data_idx on public.activities (user_id, data);

-- ─────────────────────────────────────────────────────────────
-- Fases seguintes (tabelas já criadas para não quebrar o modelo)
-- ─────────────────────────────────────────────────────────────
create table public.recipes (
  id bigint generated always as identity primary key,
  titulo text not null,
  ingredientes jsonb not null default '[]',
  modo_preparo text,
  macros jsonb not null default '{}',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.meal_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  semana date not null,
  itens jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (user_id, semana)
);

create table public.fasting_sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  inicio timestamptz not null,
  fim timestamptz,
  protocolo text not null check (protocolo in ('12:12', '16:8', '18:6')),
  created_at timestamptz not null default now()
);

-- Controle do limite de IA do plano grátis. Escrito só pelo servidor.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  data date not null,
  tipo text not null check (tipo in ('foto', 'voz', 'texto', 'chat')),
  qtd integer not null default 0 check (qtd >= 0),
  primary key (user_id, data, tipo)
);

create table public.friendships (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente', 'aceita')),
  created_at timestamptz not null default now(),
  unique (user_id, friend_id),
  check (user_id <> friend_id)
);

create table public.achievements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null,
  conquistado_em timestamptz not null default now(),
  unique (user_id, codigo)
);

create table public.nutritionist_patients (
  id bigint generated always as identity primary key,
  nutri_id uuid not null references auth.users (id) on delete cascade,
  paciente_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente', 'ativo', 'encerrado')),
  created_at timestamptz not null default now(),
  unique (nutri_id, paciente_id)
);

-- ─────────────────────────────────────────────────────────────
-- Triggers utilitários
-- ─────────────────────────────────────────────────────────────
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.tg_set_updated_at();

-- Cria o profile no cadastro, aproveitando o nome enviado no signUp.
create or replace function public.tg_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.tg_handle_new_user();
