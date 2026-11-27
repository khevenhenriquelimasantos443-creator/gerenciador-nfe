import assert from 'node:assert/strict';
import { test } from 'node:test';

import { detectarDelimitador, linhaParaFood, mapearCabecalho, numero, slug } from '../lib/taco';

// Cabeçalho real da planilha TACO 4ª edição (CSV exportado do XLS da NEPA/Unicamp)
const CABECALHO_TACO = [
  'Número do Alimento', 'Categoria do alimento', 'Descrição dos alimentos', 'Umidade (%)',
  'Energia (kcal)', 'Energia (kJ)', 'Proteína (g)', 'Lipídeos (g)', 'Colesterol (mg)',
  'Carboidrato (g)', 'Fibra Alimentar (g)', 'Cinzas (g)', 'Cálcio (mg)', 'Magnésio (mg)',
  'Manganês (mg)', 'Fósforo (mg)', 'Ferro (mg)', 'Sódio (mg)', 'Potássio (mg)', 'Cobre (mg)',
  'Zinco (mg)', 'Retinol (mcg)', 'RE (mcg)', 'RAE (mcg)', 'Tiamina (mg)', 'Riboflavina (mg)',
  'Piridoxina (mg)', 'Niacina (mg)', 'Vitamina C (mg)',
];

test('números da TACO: traço, NA e vírgula decimal', () => {
  assert.equal(numero('Tr'), 0);
  assert.equal(numero('NA'), null);
  assert.equal(numero('*'), null);
  assert.equal(numero(''), null);
  assert.equal(numero('28,1'), 28.1);
  assert.equal(numero(' 1.6 '), 1.6);
});

test('cabeçalhos mapeados (kJ e umidade ignorados)', () => {
  assert.deepEqual(mapearCabecalho('Energia (kcal)'), { campo: 'kcal_100g' });
  assert.equal(mapearCabecalho('Energia (kJ)'), null);
  assert.equal(mapearCabecalho('Umidade (%)'), null);
  assert.deepEqual(mapearCabecalho('Lipídeos (g)'), { campo: 'gord' });
  assert.deepEqual(mapearCabecalho('Ácidos graxos saturados (g)'), { campo: 'gord_sat' });
  assert.deepEqual(mapearCabecalho('Vitamina C (mg)'), { micro: 'vitamina_c_mg' });
});

test('linha completa da TACO vira um alimento', () => {
  const linha = [
    '3', 'Cereais e derivados', 'Arroz, tipo 1, cozido', '69,1', '128', '534', '2,5', '0,2', 'NA',
    '28,1', '1,6', '0,1', '4', '2', '0,30', '18', '0,1', '1', '15', '0,02', '0,5', 'NA', 'NA', 'NA',
    '0,02', 'Tr', '0,02', 'Tr', 'NA',
  ];
  const f = linhaParaFood(CABECALHO_TACO, linha, 'TACO');
  assert.ok(f);
  assert.equal(f.nome, 'Arroz, tipo 1, cozido');
  assert.equal(f.fonte_id, 'arroz-tipo-1-cozido');
  assert.equal(f.kcal_100g, 128);
  assert.equal(f.prot, 2.5);
  assert.equal(f.gord, 0.2);
  assert.equal(f.carb, 28.1);
  assert.equal(f.fibra, 1.6);
  assert.equal(f.sodio, 1);
  assert.equal(f.micros.calcio_mg, 4);
  assert.equal(f.micros.riboflavina_mg, 0);
  assert.equal(f.micros.vitamina_c_mg, undefined);
});

test('linhas de título de categoria são ignoradas', () => {
  assert.equal(linhaParaFood(CABECALHO_TACO, ['', 'Cereais e derivados'], 'TACO'), null);
});

test('slug estável e delimitador', () => {
  assert.equal(slug('Feijão, carioca, cozido'), 'feijao-carioca-cozido');
  assert.equal(detectarDelimitador('a;b;c'), ';');
  assert.equal(detectarDelimitador('a,b,c'), ',');
});
