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

// ─── Questionário detalhado ─────────────────────────────────────────────────

export const RITMOS: { valor: number; rotulo: string; descricao: string; objetivos: Objetivo[] }[] = [
  { valor: 0.25, rotulo: 'Leve', descricao: '≈ 0,25 kg por semana. Mais fácil de manter.', objetivos: ['emagrecer', 'ganhar_massa'] },
  { valor: 0.5, rotulo: 'Moderado', descricao: '≈ 0,5 kg por semana. O mais recomendado.', objetivos: ['emagrecer', 'ganhar_massa'] },
  { valor: 0.75, rotulo: 'Acelerado', descricao: '≈ 0,75 kg por semana. Exige mais disciplina.', objetivos: ['emagrecer'] },
];

export const MOTIVACOES = [
  'Saúde',
  'Mais energia no dia a dia',
  'Autoestima',
  'Estética',
  'Desempenho no esporte',
  'Recomendação médica',
  'Um evento específico',
  'Aprender a comer melhor',
];

export const TREINOS = [
  'Musculação',
  'Caminhada ou corrida',
  'Bicicleta',
  'Futebol ou esporte coletivo',
  'Luta',
  'Dança',
  'Yoga ou pilates',
  'Natação',
];

export const AVALIACOES_ALIMENTACAO: { valor: number; rotulo: string; descricao: string }[] = [
  { valor: 1, rotulo: 'Muito ruim', descricao: 'Como mal quase todos os dias' },
  { valor: 2, rotulo: 'Ruim', descricao: 'Mais erros que acertos' },
  { valor: 3, rotulo: 'Razoável', descricao: 'Às vezes bem, às vezes não' },
  { valor: 4, rotulo: 'Boa', descricao: 'Como bem na maior parte do tempo' },
  { valor: 5, rotulo: 'Muito boa', descricao: 'Só quero ajustar detalhes' },
];

export const OPCOES_COZINHA: { valor: 'sempre' | 'as_vezes' | 'raramente'; rotulo: string }[] = [
  { valor: 'sempre', rotulo: 'Cozinho quase sempre' },
  { valor: 'as_vezes', rotulo: 'Cozinho às vezes' },
  { valor: 'raramente', rotulo: 'Quase não cozinho' },
];

export const OPCOES_AGUA: { valor: number; rotulo: string }[] = [
  { valor: 1, rotulo: 'Até 2 copos' },
  { valor: 4, rotulo: '3 a 5 copos' },
  { valor: 7, rotulo: '6 a 8 copos' },
  { valor: 10, rotulo: 'Mais de 8 copos' },
];

export const OPCOES_SONO: { valor: number; rotulo: string }[] = [
  { valor: 4.5, rotulo: 'Menos de 5 h' },
  { valor: 5.5, rotulo: '5 a 6 h' },
  { valor: 7.5, rotulo: '7 a 8 h' },
  { valor: 9, rotulo: 'Mais de 8 h' },
];

export const DIFICULDADES = [
  'Belisco entre as refeições',
  'Vontade de doce',
  'Falta de tempo para cozinhar',
  'Como fora com frequência',
  'Fome à noite',
  'Ansiedade ou comer emocional',
  'Refrigerante e bebidas doces',
  'Bebida alcoólica',
  'Bebo pouca água',
  'Durmo mal',
  'Falta de constância',
];
