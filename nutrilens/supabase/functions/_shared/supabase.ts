import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

/** Cliente com permissões de admin (ignora RLS). Só no servidor. */
export const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });

/**
 * Valida o JWT do usuário e devolve um cliente que age COMO ele (respeita RLS).
 * Retorna null se o token for inválido.
 */
export async function usuarioDaRequisicao(req: Request): Promise<{ user: User; db: SupabaseClient } | null> {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const db = createClient(URL, ANON, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await db.auth.getUser(auth.slice(7));
  if (error || !data.user) return null;
  return { user: data.user, db };
}
