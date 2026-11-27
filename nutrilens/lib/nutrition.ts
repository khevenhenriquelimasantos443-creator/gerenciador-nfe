import type { Food, NivelAtividade, Objetivo, Sexo, Totais } from './types';

export const FATOR_ATIVIDADE: Record<NivelAtividade, number> = {
  sedentario: 1.2,
  leve: 1.375,
  moderado: 1.55,
  intenso: 1.725,
  muito_intenso: 1.9,
};

/** Ajuste calórico sobre o gasto total, por objetivo. */
export const AJUSTE_OBJETIVO: Record<Objetivo, number> = {
  emagrecer: -0.2,
  manter: 0,
  ganhar_massa: 0.1,
};

/** Proteína em g por kg de peso corporal, por objetivo. */
const PROTEINA_G_KG: Record<Objetivo, number> = {
  emagrecer: 2.0,
  manter: 1.6,
  ganhar_massa: 1.8,
};

export type DadosMeta = {
  sexo: Sexo;
  idade: number;
  peso_kg: number;
  altura_cm: number;
  nivel_atividade: NivelAtividade;
  objetivo: Objetivo;
  /** kg por semana desejados (emagrecer ou ganhar). Sem isso, usa o ajuste padrão. */
  ritmo_semanal_kg?: number | null;
};

/** ~7.700 kcal por kg de peso corporal. */
const KCAL_POR_KG = 7700;

export type MetaCalculada = {
  tmb: number;
  gasto_total: number;
  kcal: number;
  proteina_g: number;
  carbo_g: number;
  gordura_g: number;
  agua_ml: number;
};

export function idade(nascimentoISO: string, hoje: Date = new Date()): number {
  const [a, m, d] = nascimentoISO.split('-').map(Number);
  let anos = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) anos--;
  return anos;
}

/** Taxa metabólica basal pela equação de Mifflin-St Jeor (kcal/dia). */
export function mifflinStJeor(sexo: Sexo, peso_kg: number, altura_cm: number, idadeAnos: number): number {
  return 10 * peso_kg + 6.25 * altura_cm - 5 * idadeAnos + (sexo === 'masculino' ? 5 : -161);
}

const arred = (n: number, passo: number) => Math.round(n / passo) * passo;

export function calcularMeta(d: DadosMeta): MetaCalculada {
  const tmb = mifflinStJeor(d.sexo, d.peso_kg, d.altura_cm, d.idade);
  const gasto = tmb * FATOR_ATIVIDADE[d.nivel_atividade];
  // Nunca abaixo de um piso seguro nem abaixo da própria TMB.
  const piso = Math.max(d.sexo === 'masculino' ? 1500 : 1200, tmb);
  let alvo = gasto * (1 + AJUSTE_OBJETIVO[d.objetivo]);
  if (d.ritmo_semanal_kg && d.objetivo !== 'manter') {
    // Ritmo escolhido → kcal por dia, com teto de segurança (25% para perder, 15% para ganhar).
    const ajuste = (d.ritmo_semanal_kg * KCAL_POR_KG) / 7;
    alvo =
      d.objetivo === 'emagrecer'
        ? gasto - Math.min(ajuste, gasto * 0.25)
        : gasto + Math.min(ajuste, gasto * 0.15);
  }
  const kcal = arred(d.objetivo === 'emagrecer' ? Math.max(alvo, piso) : alvo, 10);

  // Proteína por kg, limitada a 35% das calorias.
  const proteina_g = Math.round(Math.min(d.peso_kg * PROTEINA_G_KG[d.objetivo], (kcal * 0.35) / 4));
  // Gordura: 25% das calorias, com mínimo de 0,6 g/kg.
  const gordura_g = Math.round(Math.max((kcal * 0.25) / 9, d.peso_kg * 0.6));
  // Carboidrato: o que sobra.
  const carbo_g = Math.max(0, Math.round((kcal - proteina_g * 4 - gordura_g * 9) / 4));
  // Água: 35 ml/kg, em copos de 250 ml, entre 1,5 L e 4 L.
  const agua_ml = Math.min(4000, Math.max(1500, arred(d.peso_kg * 35, 250)));

  return { tmb: Math.round(tmb), gasto_total: Math.round(gasto), kcal, proteina_g, carbo_g, gordura_g, agua_ml };
}

/** Valores de uma porção a partir do alimento (por 100 g) — mesma conta do banco. */
export function valoresPorcao(food: Pick<Food, 'kcal_100g' | 'prot' | 'carb' | 'gord'>, gramas: number): Totais {
  const f = gramas / 100;
  return {
    kcal: food.kcal_100g * f,
    prot: food.prot * f,
    carb: food.carb * f,
    gord: food.gord * f,
  };
}

export function somar(lista: Totais[]): Totais {
  return lista.reduce(
    (a, b) => ({ kcal: a.kcal + b.kcal, prot: a.prot + b.prot, carb: a.carb + b.carb, gord: a.gord + b.gord }),
    { kcal: 0, prot: 0, carb: 0, gord: 0 },
  );
}

export const fmt = (n: number, casas = 0) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
