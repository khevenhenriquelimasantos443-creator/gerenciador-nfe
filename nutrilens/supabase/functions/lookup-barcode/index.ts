// Código de barras → alimento em foods.
// 1) procura em foods.codigo_barras; 2) se não tiver, busca no Open Food Facts
// e grava em foods (fonte OFF). O app sempre lê os valores da tabela foods.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

import { cors, erro, json } from '../_shared/http.ts';
import { admin, usuarioDaRequisicao } from '../_shared/supabase.ts';

type Nutriments = Record<string, number | string | undefined>;

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
};

async function buscarOpenFoodFacts(codigo: string) {
  const campos = 'product_name,product_name_pt,brands,nutriments,nova_group,serving_quantity,serving_size,categories';
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=${campos}`, {
    // O Open Food Facts pede um User-Agent identificando o app.
    headers: { 'User-Agent': 'NutriLens/0.1 (app de nutricao)' },
    signal: AbortSignal.timeout(6000),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Open Food Facts respondeu ${r.status}`);
  const corpo = await r.json();
  if (corpo.status !== 1 || !corpo.product) return null;
  return corpo.product as {
    product_name?: string;
    product_name_pt?: string;
    brands?: string;
    nutriments?: Nutriments;
    nova_group?: number;
    serving_quantity?: number | string;
    serving_size?: string;
    categories?: string;
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return erro('Método não permitido', 405);

  const sessao = await usuarioDaRequisicao(req);
  if (!sessao) return erro('Faça login novamente.', 401);

  const corpo = await req.json().catch(() => ({}));
  const codigo = String(corpo.codigo ?? '').replace(/\D/g, '');
  if (codigo.length < 8 || codigo.length > 14) return erro('Código de barras inválido.', 400);

  const { data: existente } = await admin.from('foods').select('*').eq('codigo_barras', codigo).maybeSingle();
  if (existente) return json({ food: existente, origem: 'cache' });

  let produto;
  try {
    produto = await buscarOpenFoodFacts(codigo);
  } catch (e) {
    console.error('OFF', e);
    return erro('Não foi possível consultar o Open Food Facts agora.', 502);
  }
  if (!produto) return erro('Produto não encontrado. Tente buscar pelo nome.', 404);

  const n = produto.nutriments ?? {};
  let kcal = num(n['energy-kcal_100g']);
  if (kcal == null && num(n['energy_100g']) != null) kcal = Math.round(num(n['energy_100g'])! / 4.184); // kJ → kcal
  const nome = (produto.product_name_pt || produto.product_name || '').trim();
  if (!nome || kcal == null) {
    return erro('Este produto está sem tabela nutricional no Open Food Facts. Busque pelo nome.', 404);
  }
  const sodioG = num(n['sodium_100g']) ?? (num(n['salt_100g']) != null ? num(n['salt_100g'])! / 2.5 : null);

  const { data: food, error } = await admin
    .from('foods')
    .upsert(
      {
        nome,
        marca: produto.brands?.split(',')[0]?.trim() || null,
        fonte: 'OFF',
        fonte_id: codigo,
        codigo_barras: codigo,
        categoria: produto.categories?.split(',')[0]?.trim() || null,
        kcal_100g: kcal,
        prot: num(n['proteins_100g']) ?? 0,
        carb: num(n['carbohydrates_100g']) ?? 0,
        gord: num(n['fat_100g']) ?? 0,
        fibra: num(n['fiber_100g']),
        acucar: num(n['sugars_100g']),
        sodio: sodioG == null ? null : Math.round(sodioG * 1000 * 10) / 10, // g → mg
        gord_sat: num(n['saturated-fat_100g']),
        ultraprocessado: produto.nova_group === 4,
      },
      { onConflict: 'fonte,fonte_id' },
    )
    .select('*')
    .single();
  if (error || !food) {
    console.error(error);
    return erro('Erro ao salvar o produto.', 500);
  }

  const porcao = num(produto.serving_quantity);
  if (porcao && porcao > 0 && porcao <= 2000) {
    await admin
      .from('food_portions')
      .upsert(
        { food_id: food.id, descricao: `1 porção (${produto.serving_size ?? `${porcao} g`})`, gramas: porcao },
        { onConflict: 'food_id,descricao' },
      );
  }

  return json({ food, origem: 'openfoodfacts' });
});
