import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aguaEsperadaAte, horariosLembrete, metaAguaMl } from '../../lib/agua';

test('meta de água pelo peso', () => {
  assert.equal(metaAguaMl(70), 2500); // 2450 → 10 copos
  assert.equal(metaAguaMl(30), 1500); // piso
  assert.equal(metaAguaMl(150), 4000); // teto
});

test('lembretes espalhados no dia acordado', () => {
  const h = horariosLembrete('07:00', '23:00', 2500);
  assert.equal(h.length, 10);
  assert.equal(h[0], '07:30');
  assert.equal(h.at(-1), '22:00');
});

test('quem dorme depois da meia-noite', () => {
  const h = horariosLembrete('09:00', '01:00', 2000);
  assert.equal(h[0], '09:30');
  assert.equal(h.at(-1), '00:00');
});

test('quanto deveria ter bebido até agora', () => {
  assert.equal(aguaEsperadaAte(new Date(2026, 0, 1, 15, 0), '07:00', '23:00', 2000), 1000);
  assert.equal(aguaEsperadaAte(new Date(2026, 0, 1, 6, 0), '07:00', '23:00', 2000), 0);
});
