-- Funil mínimo de uso: sem isso, quando um cadastro novo some sem fazer
-- nada (como aconteceu em dez/2026 com 2 contas sem nenhuma linha em
-- nenhuma tabela), não tem como saber se a pessoa nem chegou a ver o
-- dashboard, se viu e desistiu, ou se bateu em algum erro no caminho.
-- Grava só o nome do evento e um JSON opcional pequeno — nunca o conteúdo
-- de lançamentos, mensagens ou qualquer dado sensível.
create table if not exists event_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists event_log_user_id_idx on event_log(user_id, created_at desc);

alter table event_log enable row level security;

create policy "event_log: insere o próprio evento"
  on event_log for insert
  with check (user_id = auth.uid());

create policy "event_log: vê os próprios eventos"
  on event_log for select
  using (user_id = auth.uid());
