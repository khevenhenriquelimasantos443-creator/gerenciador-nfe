/**
 * Importa a tabela TACO (ou TBCA) em CSV para public.foods.
 *
 * Uso:
 *   npm run import:taco -- caminho/taco.csv                    # grava no Supabase
 *   npm run import:taco -- caminho/tbca.csv --fonte TBCA
 *   npm run import:taco -- caminho/taco.csv --porcoes porcoes.csv
 *   npm run import:taco -- caminho/taco.csv --sql > saida.sql  # só gera SQL
 *   npm run import:taco -- caminho/taco.csv --dry-run          # só valida
 *
 * Para gravar, crie scripts/.env com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY
 * (a service role ignora RLS — nunca coloque essa chave no app).
 *
 * Reimportar é seguro: o upsert usa (fonte, fonte_id), com fonte_id = slug do nome.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { config as carregarEnv } from 'dotenv';

import {
  detectarDelimitador,
  type Fonte,
  type FoodRow,
  foodsParaSql,
  linhaParaFood,
  numero,
  type PortionRow,
  porcoesParaSql,
  slug,
} from './lib/taco';

function args() {
  const a = process.argv.slice(2);
  const comValor = new Set(['--fonte', '--porcoes']);
  const valor = (flag: string) => (a.includes(flag) ? a[a.indexOf(flag) + 1] : undefined);
  const arquivo = a.find((x, i) => !x.startsWith('--') && !comValor.has(a[i - 1]));
  const fonte = (valor('--fonte') ?? 'TACO').toUpperCase() as Fonte;
  if (!arquivo) {
    console.error('Informe o CSV: npm run import:taco -- caminho/taco.csv');
    process.exit(1);
  }
  if (fonte !== 'TACO' && fonte !== 'TBCA') {
    console.error('--fonte deve ser TACO ou TBCA');
    process.exit(1);
  }
  return {
    arquivo,
    fonte,
    porcoes: valor('--porcoes'),
    sql: a.includes('--sql'),
    dryRun: a.includes('--dry-run'),
  };
}

function lerCsv(arquivo: string): string[][] {
  let texto = readFileSync(arquivo, 'utf8');
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1); // BOM do Excel
  const delimiter = detectarDelimitador(texto.split(/\r?\n/)[0] ?? '');
  return parse(texto, { delimiter, relax_column_count: true, skip_empty_lines: true, trim: true });
}

function lerFoods(arquivo: string, fonte: Fonte): FoodRow[] {
  const [cabecalho, ...linhas] = lerCsv(arquivo);
  if (!cabecalho) throw new Error('CSV vazio');
  const vistos = new Set<string>();
  const foods: FoodRow[] = [];
  let ignoradas = 0;
  for (const l of linhas) {
    const f = linhaParaFood(cabecalho, l, fonte);
    if (!f || vistos.has(f.fonte_id)) {
      ignoradas++;
      continue;
    }
    vistos.add(f.fonte_id);
    foods.push(f);
  }
  console.error(`${foods.length} alimentos lidos de ${path.basename(arquivo)} (${ignoradas} linhas ignoradas)`);
  return foods;
}

/** CSV de porções: nome;descricao;gramas  (nome igual ao da planilha principal) */
function lerPorcoes(arquivo: string, fonte: Fonte): PortionRow[] {
  const [, ...linhas] = lerCsv(arquivo);
  return linhas.flatMap(([nome, descricao, gramas]) => {
    const g = numero(gramas);
    if (!nome || !descricao || !g) return [];
    return [{ fonte, fonte_id: slug(nome), descricao, gramas: g }];
  });
}

async function gravar(foods: FoodRow[], porcoes: PortionRow[]) {
  carregarEnv({ path: path.join(__dirname, '.env') });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) {
    console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em scripts/.env');
    process.exit(1);
  }
  const db = createClient(url, chave, { auth: { persistSession: false } });

  const LOTE = 500;
  for (let i = 0; i < foods.length; i += LOTE) {
    const lote = foods.slice(i, i + LOTE);
    const { error } = await db.from('foods').upsert(lote, { onConflict: 'fonte,fonte_id' });
    if (error) throw new Error(`Erro no lote ${i / LOTE + 1}: ${error.message}`);
    console.error(`  ${Math.min(i + LOTE, foods.length)}/${foods.length}`);
  }

  if (porcoes.length) {
    const ids = new Map<string, number>();
    const fonteIds = [...new Set(porcoes.map((p) => p.fonte_id))];
    for (let i = 0; i < fonteIds.length; i += LOTE) {
      const { data, error } = await db
        .from('foods')
        .select('id, fonte_id')
        .eq('fonte', porcoes[0].fonte)
        .in('fonte_id', fonteIds.slice(i, i + LOTE));
      if (error) throw error;
      for (const r of data ?? []) ids.set(r.fonte_id, r.id);
    }
    const linhas = porcoes.flatMap((p) =>
      ids.has(p.fonte_id) ? [{ food_id: ids.get(p.fonte_id)!, descricao: p.descricao, gramas: p.gramas }] : [],
    );
    const { error } = await db.from('food_portions').upsert(linhas, { onConflict: 'food_id,descricao' });
    if (error) throw error;
    console.error(`${linhas.length} porções gravadas (${porcoes.length - linhas.length} sem alimento correspondente)`);
  }
  console.error('Importação concluída.');
}

async function main() {
  const o = args();
  const foods = lerFoods(o.arquivo, o.fonte);
  const porcoes = o.porcoes ? lerPorcoes(o.porcoes, o.fonte) : [];

  if (o.sql) {
    process.stdout.write(
      `-- Gerado por scripts/import-taco.ts a partir de ${path.basename(o.arquivo)}. Não edite à mão.\n` +
        foodsParaSql(foods) +
        '\n' +
        porcoesParaSql(porcoes),
    );
    return;
  }
  if (o.dryRun) {
    console.table(foods.slice(0, 10).map(({ nome, kcal_100g, prot, carb, gord }) => ({ nome, kcal_100g, prot, carb, gord })));
    return;
  }
  await gravar(foods, porcoes);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
