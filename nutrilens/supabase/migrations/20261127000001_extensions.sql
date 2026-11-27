-- Extensões usadas pela busca de alimentos (trigram + sem acento).
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- unaccent() não é IMMUTABLE, então não pode ir em índice. Este wrapper fixa o
-- dicionário e pode ser usado em índices e colunas calculadas.
create or replace function public.normalizar_texto(p text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, p))
$$;
