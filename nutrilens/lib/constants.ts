import type { NivelAtividade, Objetivo, TipoRefeicao } from './types';

export const TIPOS_REFEICAO: { tipo: TipoRefeicao; rotulo: string; icone: string }[] = [
  { tipo: 'cafe', rotulo: 'Café da manhã', icone: 'cafe-outline' },
  { tipo: 'almoco', rotulo: 'Almoço', icone: 'restaurant-outline' },
  { tipo: 'lanche', rotulo: 'Lanche', icone: 'nutrition-outline' },
  { tipo: 'jantar', rotulo: 'Jantar', icone: 'moon-outline' },
  { tipo: 'extra', rotulo: 'Extras', icone: 'ice-cream-outline' },
];

export const ROTULO_REFEICAO: Record<TipoRefeicao, string> = Object.fromEntries(
  TIPOS_REFEICAO.map((t) => [t.tipo, t.rotulo]),
) as Record<TipoRefeicao, string>;

export const OBJETIVOS: { valor: Objetivo; rotulo: string; descricao: string }[] = [
  { valor: 'emagrecer', rotulo: 'Emagrecer', descricao: 'Perder gordura com um déficit calórico leve' },
  { valor: 'manter', rotulo: 'Manter o peso', descricao: 'Comer melhor sem mudar o peso' },
  { valor: 'ganhar_massa', rotulo: 'Ganhar massa', descricao: 'Superávit calórico com mais proteína' },
];

export const NIVEIS_ATIVIDADE: { valor: NivelAtividade; rotulo: string; descricao: string }[] = [
  { valor: 'sedentario', rotulo: 'Sedentário', descricao: 'Pouco ou nenhum exercício' },
  { valor: 'leve', rotulo: 'Levemente ativo', descricao: 'Exercício leve 1–3 dias por semana' },
  { valor: 'moderado', rotulo: 'Moderadamente ativo', descricao: 'Exercício moderado 3–5 dias por semana' },
  { valor: 'intenso', rotulo: 'Muito ativo', descricao: 'Exercício intenso 6–7 dias por semana' },
  { valor: 'muito_intenso', rotulo: 'Extremamente ativo', descricao: 'Treino pesado diário ou trabalho físico' },
];

export const RESTRICOES = [
  'Vegetariano',
  'Vegano',
  'Sem glúten',
  'Sem lactose',
  'Alergia a amendoim',
  'Alergia a frutos do mar',
  'Diabetes',
  'Hipertensão',
];

export const COPO_ML = 250;

export const AVISO_SAUDE =
  'O NutriLens não substitui nutricionista ou médico. As estimativas são aproximadas; procure um profissional antes de mudanças importantes na dieta.';
