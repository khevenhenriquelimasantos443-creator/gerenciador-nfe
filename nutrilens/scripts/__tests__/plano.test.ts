import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { parse } from 'csv-parse/sync';

import { valoresPorcao } from '../../lib/nutrition';
import { gerarPlano, SLUGS_DO_PLANO, segundaDaSemana } from '../../lib/plano-alimentar';
import type { Food } from '../../lib/types';
import { linhaParaFood } from '../lib/taco';

// Alimentos da amostra TACO, como viriam do banco
const linhas: string[][] = parse(readFileSync(path.join(__dirname, '../data/taco-amostra.csv'), 'utf8'), { delimiter: ';' });
const foods: Food[] = linhas.slice(1).flatMap((l, i) => {
  const f = linhaParaFood(linhas[0], l, 'TACO');
  return f
    ? [{ ...f, id: i + 1, marca: null, codigo_barras: null, ultraprocessado: false, nota: null } as Food]
    : [];
});
const porId = new Map(foods.map((f) => [f.id, f]));
const kcalDia = (refeicoes: { itens: { food_id: number; gramas: number }[] }[]) =>
  refeicoes.flatMap((r) => r.itens).reduce((s, i) => s + valoresPorcao(porId.get(i.food_id)!, i.gramas).kcal, 0);
const nomes = (plano: ReturnType<typeof gerarPlano>) =>
  plano.dias.flatMap((d) => d.refeicoes.flatMap((r) => r.itens.map((i) => porId.get(i.food_id)!.nome)));

test('todos os alimentos dos modelos existem na amostra TACO', () => {
  const slugs = new Set(foods.map((f) => f.fonte_id));
  assert.deepEqual(SLUGS_DO_PLANO.filter((s) => !slugs.has(s)), []);
});

test('cada dia fica perto da meta de calorias', () => {
  for (const meta of [1500, 2000, 2800]) {
    const plano = gerarPlano({ metaKcal: meta, refeicoesDia: 4, restricoes: [], foods, semente: 1 });
    assert.equal(plano.dias.length, 7);
    for (const d of plano.dias) {
      assert.equal(d.refeicoes.length, 4);
      const k = kcalDia(d.refeicoes);
      assert.ok(Math.abs(k - meta) / meta < 0.15, `meta ${meta}, dia ${d.dia}: ${Math.round(k)} kcal`);
    }
  }
});

test('3 refeições por dia não tem lanche', () => {
  const plano = gerarPlano({ metaKcal: 2000, refeicoesDia: 3, restricoes: [], foods, semente: 2 });
  assert.deepEqual(plano.dias[0].refeicoes.map((r) => r.tipo), ['cafe', 'almoco', 'jantar']);
});

test('vegano: sem carne, peixe, ovo nem laticínio', () => {
  const n = nomes(gerarPlano({ metaKcal: 2000, refeicoesDia: 4, restricoes: ['Vegano'], foods, semente: 3 }));
  assert.ok(n.length > 0);
  assert.equal(n.filter((x) => /frango|carne|porco|sardinha|atum|ovo|queijo|iogurte|leite|manteiga|requeij/i.test(x)).length, 0, n.join(', '));
});

test('sem glúten e diabetes', () => {
  const n = nomes(gerarPlano({ metaKcal: 2000, refeicoesDia: 4, restricoes: ['Sem glúten', 'Diabetes'], foods, semente: 4 }));
  assert.equal(n.filter((x) => /pão, trigo|macarr|biscoito|aveia|arroz, tipo 1/i.test(x)).length, 0, n.join(', '));
});

test('o cardápio varia ao longo da semana e entre sementes', () => {
  const a = gerarPlano({ metaKcal: 2000, refeicoesDia: 4, restricoes: [], foods, semente: 1 });
  const b = gerarPlano({ metaKcal: 2000, refeicoesDia: 4, restricoes: [], foods, semente: 2 });
  const almocos = new Set(a.dias.map((d) => JSON.stringify(d.refeicoes[1].itens.map((i) => i.food_id))));
  assert.ok(almocos.size >= 4);
  assert.notDeepEqual(a.dias[0], b.dias[0]);
});

test('segunda-feira da semana', () => {
  assert.equal(segundaDaSemana(new Date(2026, 10, 27)), '2026-11-23'); // sexta → segunda
  assert.equal(segundaDaSemana(new Date(2026, 10, 29)), '2026-11-23'); // domingo
  assert.equal(segundaDaSemana(new Date(2026, 10, 23)), '2026-11-23');
});
