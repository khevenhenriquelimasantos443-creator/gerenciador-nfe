// Pipeline de IA de reconhecimento (SPEC.md, passos 2–7).
//
// A IA só identifica os alimentos e estima as gramas. Calorias e macros vêm
// SEMPRE da tabela foods (o banco calcula ao salvar; aqui só devolvemos os
// alimentos encontrados para o app mostrar a prévia).
//
// Segredos: ANTHROPIC_API_KEY (obrigatório), AI_MODEL e AI_DAILY_LIMIT_FREE (opcionais).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

import Anthropic from '@anthropic-ai/sdk';
import { encodeBase64 } from '@std/encoding/base64';
import type { SupabaseClient } from '@supabase/supabase-js';

import { cors, erro, json } from '../_shared/http.ts';
import { admin, usuarioDaRequisicao } from '../_shared/supabase.ts';

const MODELO = Deno.env.get('AI_MODEL') ?? 'claude-sonnet-5-5';
const LIMITE_GRATIS = Number(Deno.env.get('AI_DAILY_LIMIT_FREE') ?? '3');
const MAX_ITENS = 12;

const anthropic = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente

const SISTEMA = `Você identifica alimentos em fotos de refeições, com foco na culinária brasileira (prato feito, marmita, feijoada, açaí, salgados de lanchonete, café da manhã etc.).

Para cada alimento visível, informe:
- nome: nome comum em português do Brasil, como uma pessoa diria ("arroz branco", "feijão carioca", "bife acebolado").
- termo_busca: o mesmo alimento no estilo de descrição da Tabela TACO, do genérico para o específico, já no preparo que aparece na foto ("Arroz, tipo 1, cozido"; "Feijão, carioca, cozido"; "Carne, bovina, patinho, sem gordura, grelhado"; "Ovo, de galinha, inteiro, frito").
- gramas_estimadas: peso estimado da porção pronta que está no prato, em gramas. Use referências do tamanho do prato, talheres e porções brasileiras típicas (1 concha de feijão ≈ 140 g, 1 escumadeira de arroz ≈ 90 g, 1 pão francês ≈ 50 g). Para bebidas, use ml como gramas.
- confianca: de 0 a 1, o quanto você tem certeza de que identificou o alimento certo.

Regras:
- Separe os componentes do prato: arroz, feijão, carne e salada são itens diferentes. Preparações únicas (feijoada, lasanha, açaí na tigela, coxinha) contam como um item.
- Molhos, óleo e temperos só entram se estiverem claramente visíveis em quantidade relevante.
- Não informe calorias nem nutrientes: isso é calculado depois a partir da tabela.
- Se a foto não mostrar comida, devolva a lista vazia.`;

// Saída estruturada: a resposta sempre segue este schema.
const SCHEMA = {
  type: 'object',
  properties: {
    itens: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string' },
          termo_busca: { type: 'string' },
          gramas_estimadas: { type: 'number' },
          confianca: { type: 'number' },
        },
        required: ['nome', 'termo_busca', 'gramas_estimadas', 'confianca'],
        additionalProperties: false,
      },
    },
  },
  required: ['itens'],
  additionalProperties: false,
} as const;

type ItemIA = { nome: string; termo_busca: string; gramas_estimadas: number; confianca: number };
type Candidato = { food: Record<string, unknown> & { id: number }; score: number };

class ErroIA extends Error {}

async function identificar(imagemBase64: string): Promise<ItemIA[]> {
  const resposta = await anthropic.beta.messages.create({
    model: MODELO,
    max_tokens: 4000,
    // Se o modelo recusar por política, o servidor tenta o modelo recomendado.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Tarefa de percepção curta: esforço baixo para responder rápido (< 5 s).
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SISTEMA,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imagemBase64 } },
          { type: 'text', text: 'Identifique os alimentos desta refeição.' },
        ],
      },
    ],
  });

  if (resposta.stop_reason === 'refusal') throw new ErroIA('A IA não conseguiu analisar esta foto.');
  if (resposta.stop_reason === 'max_tokens') throw new ErroIA('Resposta da IA incompleta.');
  const texto = resposta.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  const dados = JSON.parse(texto) as { itens: ItemIA[] };
  return dados.itens;
}

/** Passo 4: casa o nome da IA com a base (pg_trgm + sinônimos). */
async function casar(db: SupabaseClient, item: ItemIA) {
  const termos = [...new Set([item.termo_busca, item.nome].map((t) => t.trim()).filter(Boolean))];
  const resultados = await Promise.all(termos.map((q) => db.rpc('match_food', { q, lim: 5 })));
  const porId = new Map<number, Candidato>();
  for (const r of resultados) {
    if (r.error) throw r.error;
    for (const c of (r.data ?? []) as Candidato[]) {
      const atual = porId.get(c.food.id);
      if (!atual || c.score > atual.score) porId.set(c.food.id, c);
    }
  }
  return [...porId.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

const arredondar5 = (g: number) => Math.max(5, Math.min(1500, Math.round(g / 5) * 5));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return erro('Método não permitido', 405);
  const inicio = Date.now();

  // Passo 2: login
  const sessao = await usuarioDaRequisicao(req);
  if (!sessao) return erro('Faça login novamente.', 401);
  const { user, db } = sessao;

  const corpo = await req.json().catch(() => ({}));
  const caminho = typeof corpo.foto_path === 'string' ? corpo.foto_path : '';
  if (!caminho.startsWith(`${user.id}/`) || caminho.includes('..')) return erro('Foto inválida.', 400);

  // Passo 2: limite do plano (atômico no banco; Premium = ilimitado)
  const { data: perfil } = await admin.from('profiles').select('plano').eq('id', user.id).single();
  const limite = perfil?.plano === 'premium' ? null : LIMITE_GRATIS;
  const { data: usadas, error: erroCota } = await admin.rpc('consumir_cota_ia', {
    p_user: user.id,
    p_tipo: 'foto',
    p_limite: limite,
  });
  if (erroCota) return erro('Erro ao verificar seu limite.', 500);
  if (usadas === -1) return erro('Limite diário de fotos atingido.', 429, { limite });

  try {
    const { data: arquivo, error: erroFoto } = await admin.storage.from('meal-photos').download(caminho);
    if (erroFoto || !arquivo) throw new ErroIA('Foto não encontrada. Tente de novo.');
    const base64 = encodeBase64(new Uint8Array(await arquivo.arrayBuffer()));

    // Passo 3: modelo multimodal → [{nome, gramas_estimadas, confianca}]
    const tIA = Date.now();
    const itensIA = (await identificar(base64)).slice(0, MAX_ITENS);
    const msIA = Date.now() - tIA;

    // Passos 4–5: alimentos da base para cada item
    const casados = await Promise.all(itensIA.map((i) => casar(db, i)));
    const itens = itensIA.map((i, idx) => {
      const candidatos = casados[idx];
      const melhor = candidatos[0];
      const confianca = Math.max(0, Math.min(1, i.confianca));
      const encontrado = melhor && melhor.score >= 0.3;
      return {
        nome_ia: i.nome,
        gramas: arredondar5(i.gramas_estimadas),
        confianca,
        status: encontrado && melhor.score >= 0.5 && confianca >= 0.5 ? 'ok' : 'revisar',
        food: encontrado ? melhor.food : null,
        candidatos: candidatos.map((c) => c.food),
      };
    });

    // Passo 6: nota A–E da refeição (mesma função usada ao salvar)
    const comAlimento = itens.filter((i) => i.food).map((i) => ({ food_id: i.food!.id, gramas: i.gramas }));
    const { data: nota } = comAlimento.length
      ? await db.rpc('nota_itens', { p_itens: comAlimento })
      : { data: null };

    console.log(JSON.stringify({ fn: 'analyze-meal', modelo: MODELO, itens: itens.length, ms_ia: msIA, ms_total: Date.now() - inicio }));

    // Passo 7: o app mostra, o usuário ajusta e confirma
    return json({ foto_path: caminho, itens, nota, uso: { usadas, limite } });
  } catch (e) {
    // Falhou depois de gastar a cota: devolve a foto ao saldo do dia.
    await admin.rpc('devolver_cota_ia', { p_user: user.id, p_tipo: 'foto' });
    if (e instanceof ErroIA) return erro(e.message, 422);
    if (e instanceof Anthropic.RateLimitError) return erro('Muitas análises agora. Tente em instantes.', 503);
    if (e instanceof Anthropic.APIError) {
      console.error('Anthropic', e.status, e.message);
      return erro('Serviço de IA indisponível. Tente de novo.', 502);
    }
    console.error(e);
    return erro('Não foi possível analisar a foto.', 500);
  }
});
