export type Sexo = 'masculino' | 'feminino';
export type NivelAtividade = 'sedentario' | 'leve' | 'moderado' | 'intenso' | 'muito_intenso';
export type Objetivo = 'emagrecer' | 'manter' | 'ganhar_massa';
export type TipoRefeicao = 'cafe' | 'almoco' | 'lanche' | 'jantar' | 'extra';
export type OrigemRefeicao = 'foto' | 'voz' | 'texto' | 'barcode' | 'manual';
export type Nota = 'A' | 'B' | 'C' | 'D' | 'E';

export type Profile = {
  id: string;
  nome: string | null;
  sexo: Sexo | null;
  nascimento: string | null;
  altura_cm: number | null;
  nivel_atividade: NivelAtividade | null;
  objetivo: Objetivo | null;
  restricoes: string[];
  plano: 'free' | 'premium';
  onboarding_completo: boolean;
  consentimento_saude_em: string | null;
  created_at: string;
  // questionário detalhado
  ritmo_semanal_kg: number | null;
  motivacoes: string[];
  avaliacao_alimentacao: number | null;
  refeicoes_dia: number | null;
  agua_copos_atual: number | null;
  horas_sono: number | null;
  treino_tipos: string[];
  treino_dias_semana: number | null;
  dificuldades: string[];
  cozinha: 'sempre' | 'as_vezes' | 'raramente' | null;
  // rotina e lembrete de água
  acorda: string | null; // HH:MM:SS
  dorme: string | null;
  lembrete_agua: boolean;
  fuso: string;
};

export type Goal = {
  id: number;
  kcal: number;
  proteina_g: number;
  carbo_g: number;
  gordura_g: number;
  agua_ml: number;
  peso_meta_kg: number | null;
  vigente_desde: string;
};

export type Food = {
  id: number;
  nome: string;
  marca: string | null;
  fonte: 'TACO' | 'TBCA' | 'OFF' | 'usuario';
  fonte_id?: string | null;
  codigo_barras: string | null;
  categoria: string | null;
  kcal_100g: number;
  prot: number;
  carb: number;
  gord: number;
  fibra: number | null;
  acucar: number | null;
  sodio: number | null;
  gord_sat: number | null;
  ultraprocessado: boolean;
  nota: Nota | null;
};

export type FoodPortion = { id: number; food_id: number; descricao: string; gramas: number };

export type MealItem = {
  id: number;
  meal_id: string;
  food_id: number;
  nome: string;
  gramas: number;
  kcal: number;
  prot: number;
  carb: number;
  gord: number;
  confianca_ia: number | null;
};

export type Meal = {
  id: string;
  data: string;
  tipo: TipoRefeicao;
  foto_url: string | null;
  origem: OrigemRefeicao;
  nota: Nota | null;
  created_at: string;
  meal_items: MealItem[];
};

export type WeightLog = {
  id: number;
  data: string;
  peso_kg: number;
  cintura_cm: number | null;
  gordura_pct: number | null;
};

export type Totais = { kcal: number; prot: number; carb: number; gord: number };

/** Resposta da Edge Function analyze-meal. */
export type ItemAnalisado = {
  nome_ia: string;
  gramas: number;
  confianca: number;
  status: 'ok' | 'revisar';
  food: Food | null;
  candidatos: Food[];
};

export type AnaliseRefeicao = {
  foto_path: string;
  itens: ItemAnalisado[];
  nota: Nota | null;
  uso: { usadas: number; limite: number | null };
};
