import assert from 'node:assert/strict';
import { test } from 'node:test';

import { calcularMeta, idade, mifflinStJeor, valoresPorcao } from '../../lib/nutrition';

test('Mifflin-St Jeor: valores de referência', () => {
  // Homem, 80 kg, 180 cm, 30 anos: 800 + 1125 - 150 + 5 = 1780
  assert.equal(mifflinStJeor('masculino', 80, 180, 30), 1780);
  // Mulher, 60 kg, 165 cm, 25 anos: 600 + 1031,25 - 125 - 161 = 1345,25
  assert.equal(mifflinStJeor('feminino', 60, 165, 25), 1345.25);
});

test('idade considera se já fez aniversário no ano', () => {
  assert.equal(idade('1996-11-28', new Date(2026, 10, 27)), 29);
  assert.equal(idade('1996-11-27', new Date(2026, 10, 27)), 30);
});

test('meta de manutenção = TMB × fator de atividade', () => {
  const m = calcularMeta({ sexo: 'masculino', idade: 30, peso_kg: 80, altura_cm: 180, nivel_atividade: 'moderado', objetivo: 'manter' });
  assert.equal(m.tmb, 1780);
  assert.equal(m.gasto_total, 2759); // 1780 × 1,55
  assert.equal(m.kcal, 2760);
  // macros fecham as calorias (±10 kcal de arredondamento)
  assert.ok(Math.abs(m.proteina_g * 4 + m.carbo_g * 4 + m.gordura_g * 9 - m.kcal) <= 10);
  assert.equal(m.proteina_g, 128); // 1,6 g/kg
  assert.equal(m.agua_ml, 2750); // 35 ml/kg em copos de 250
});

test('emagrecer aplica déficit de 20% sem passar do piso', () => {
  const m = calcularMeta({ sexo: 'feminino', idade: 25, peso_kg: 60, altura_cm: 165, nivel_atividade: 'leve', objetivo: 'emagrecer' });
  // 1345,25 × 1,375 = 1849,7 → × 0,8 = 1479,8 → 1480
  assert.equal(m.kcal, 1480);
  const baixa = calcularMeta({ sexo: 'feminino', idade: 60, peso_kg: 45, altura_cm: 150, nivel_atividade: 'sedentario', objetivo: 'emagrecer' });
  assert.ok(baixa.kcal >= 1200 && baixa.kcal >= baixa.tmb);
});

test('ganhar massa aplica superávit de 10%', () => {
  const m = calcularMeta({ sexo: 'masculino', idade: 22, peso_kg: 70, altura_cm: 175, nivel_atividade: 'intenso', objetivo: 'ganhar_massa' });
  // (700 + 1093,75 - 110 + 5) × 1,725 = 2912,3 → × 1,1 = 3203,6 → 3200
  assert.equal(m.kcal, 3200);
  assert.equal(m.proteina_g, 126);
});

test('porção calculada a partir dos valores por 100 g', () => {
  const v = valoresPorcao({ kcal_100g: 128, prot: 2.5, carb: 28.1, gord: 0.2 }, 150);
  assert.equal(v.kcal, 192);
  assert.ok(Math.abs(v.carb - 42.15) < 1e-9);
});

test('ritmo escolhido define o déficit, com teto de segurança', () => {
  const base = { sexo: 'masculino' as const, idade: 30, peso_kg: 80, altura_cm: 180, nivel_atividade: 'moderado' as const, objetivo: 'emagrecer' as const };
  // gasto 2759; 0,5 kg/semana = 550 kcal/dia → 2209 → 2210
  assert.equal(calcularMeta({ ...base, ritmo_semanal_kg: 0.5 }).kcal, 2210);
  // 1 kg/semana pediria 1100, mas o teto é 25% do gasto (690) → 2069 → 2070
  assert.equal(calcularMeta({ ...base, ritmo_semanal_kg: 1 }).kcal, 2070);
});
