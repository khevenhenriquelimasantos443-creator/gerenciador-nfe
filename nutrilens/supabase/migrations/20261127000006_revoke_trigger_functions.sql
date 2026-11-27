-- Função de trigger SECURITY DEFINER não deve ser chamável via /rest/v1/rpc
-- (apontado pelo security advisor do Supabase). O trigger continua funcionando.
revoke execute on function public.tg_handle_new_user() from public, anon, authenticated;
