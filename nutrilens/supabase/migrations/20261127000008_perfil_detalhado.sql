-- Questionário de cadastro mais completo + preferências do lembrete de água.

alter table public.profiles
  -- o que a pessoa quer
  add column ritmo_semanal_kg numeric(3, 2) check (ritmo_semanal_kg between 0 and 1),
  add column motivacoes text[] not null default '{}',
  -- como ela está hoje
  add column avaliacao_alimentacao smallint check (avaliacao_alimentacao between 1 and 5),
  add column refeicoes_dia smallint check (refeicoes_dia between 1 and 8),
  add column agua_copos_atual smallint check (agua_copos_atual between 0 and 30),
  add column horas_sono numeric(3, 1) check (horas_sono between 3 and 14),
  add column treino_tipos text[] not null default '{}',
  add column treino_dias_semana smallint check (treino_dias_semana between 0 and 7),
  add column dificuldades text[] not null default '{}',
  add column cozinha text check (cozinha in ('sempre', 'as_vezes', 'raramente')),
  -- rotina e lembrete de água
  add column acorda time,
  add column dorme time,
  add column lembrete_agua boolean not null default true,
  add column fuso text not null default 'America/Sao_Paulo';

-- O app pode editar os campos novos (plano continua bloqueado).
grant update (
  ritmo_semanal_kg, motivacoes, avaliacao_alimentacao, refeicoes_dia, agua_copos_atual,
  horas_sono, treino_tipos, treino_dias_semana, dificuldades, cozinha,
  acorda, dorme, lembrete_agua, fuso
) on public.profiles to authenticated;
