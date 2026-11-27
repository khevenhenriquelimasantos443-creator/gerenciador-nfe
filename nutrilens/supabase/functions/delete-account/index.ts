// LGPD: apaga a conta e todos os dados do usuário.
// As tabelas têm ON DELETE CASCADE a partir de auth.users; as fotos do
// Storage são apagadas aqui antes.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

import { cors, erro, json } from '../_shared/http.ts';
import { admin, usuarioDaRequisicao } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return erro('Método não permitido', 405);

  const sessao = await usuarioDaRequisicao(req);
  if (!sessao) return erro('Faça login novamente.', 401);
  const uid = sessao.user.id;

  // Fotos: lista e apaga em lotes
  for (;;) {
    const { data: arquivos, error } = await admin.storage.from('meal-photos').list(uid, { limit: 1000 });
    if (error) return erro('Erro ao apagar as fotos.', 500);
    if (!arquivos?.length) break;
    const { error: e2 } = await admin.storage.from('meal-photos').remove(arquivos.map((a) => `${uid}/${a.name}`));
    if (e2) return erro('Erro ao apagar as fotos.', 500);
    if (arquivos.length < 1000) break;
  }

  // Alimentos criados pelo usuário referenciados em itens de outros não existem
  // (alimentos "usuario" são privados), então o cascade resolve o resto.
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) {
    console.error(error);
    return erro('Erro ao apagar a conta.', 500);
  }
  return json({ ok: true });
});
