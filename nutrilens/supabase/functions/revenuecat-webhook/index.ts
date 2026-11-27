// Webhook do RevenueCat → profiles.plano.
// Configure no RevenueCat: URL desta função e o header
// Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>.
// O app chama Purchases.configure com appUserID = id do usuário no Supabase.
// Deploy com --no-verify-jwt (já configurado em supabase/config.toml).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

import { erro, json } from '../_shared/http.ts';
import { admin } from '../_shared/supabase.ts';

const SEGREDO = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';
const ENTITLEMENT = 'premium';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ATIVA = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT']);
const ENCERRA = new Set(['EXPIRATION']);

/** Comparação em tempo constante para não vazar o segredo por timing. */
function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return erro('Método não permitido', 405);
  if (!SEGREDO || !iguais(req.headers.get('Authorization') ?? '', `Bearer ${SEGREDO}`)) {
    return erro('Não autorizado', 401);
  }

  const corpo = await req.json().catch(() => null);
  const evento = corpo?.event;
  if (!evento?.type) return erro('Evento inválido', 400);

  const ids: string[] = [evento.app_user_id, evento.original_app_user_id, ...(evento.aliases ?? [])].filter(
    (x: unknown): x is string => typeof x === 'string' && UUID.test(x),
  );
  const entitlements: string[] = evento.entitlement_ids ?? (evento.entitlement_id ? [evento.entitlement_id] : []);
  if (!ids.length || (entitlements.length && !entitlements.includes(ENTITLEMENT))) {
    return json({ ignorado: true }); // usuário anônimo ou outro entitlement
  }

  let plano: 'premium' | 'free' | null = null;
  if (ATIVA.has(evento.type)) plano = 'premium';
  else if (ENCERRA.has(evento.type)) plano = 'free';
  if (!plano) return json({ ignorado: evento.type }); // CANCELLATION mantém até expirar

  const { error } = await admin.from('profiles').update({ plano }).in('id', [...new Set(ids)]);
  if (error) {
    console.error(error);
    return erro('Erro ao atualizar plano', 500); // RevenueCat reenvia
  }
  return json({ ok: true, plano });
});
