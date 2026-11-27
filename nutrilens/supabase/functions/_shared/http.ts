// CORS (o app web chama as funções de outro domínio) e respostas JSON.
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const erro = (mensagem: string, status: number, extra: Record<string, unknown> = {}) =>
  json({ erro: mensagem, ...extra }, status);
