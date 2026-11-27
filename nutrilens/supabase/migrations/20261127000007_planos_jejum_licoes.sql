-- Aba Planos: plano alimentar semanal, jejum intermitente e lições diárias.

-- Jejum: só um jejum em andamento (fim nulo) por usuário, e fim depois do início.
create unique index fasting_sessions_um_ativo_idx on public.fasting_sessions (user_id) where fim is null;
alter table public.fasting_sessions add constraint fasting_sessions_fim_depois_inicio check (fim is null or fim > inicio);
create index fasting_sessions_user_inicio_idx on public.fasting_sessions (user_id, inicio desc);

-- Lições: o conteúdo fica no app; aqui só o que cada usuário já leu.
create table public.lesson_reads (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  licao_id text not null,
  lida_em timestamptz not null default now(),
  primary key (user_id, licao_id)
);
alter table public.lesson_reads enable row level security;
create policy "lesson_reads: dono lê" on public.lesson_reads
  for select to authenticated using (user_id = (select auth.uid()));
create policy "lesson_reads: dono marca" on public.lesson_reads
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lesson_reads: dono desmarca" on public.lesson_reads
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.lesson_reads from anon;
