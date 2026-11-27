// Plano alimentar semanal: monta cardápios com alimentos da base (TACO) e
// ajusta as porções para a meta de calorias. Nenhum número nutricional é
// inventado: as calorias vêm dos alimentos (por 100 g) × gramas.
import { valoresPorcao } from './nutrition';
import type { Food, TipoRefeicao } from './types';

type Tag = 'carne' | 'peixe' | 'ovo' | 'lacteo' | 'gluten' | 'amendoim' | 'frutos_mar' | 'embutido' | 'refinado';

type ItemModelo = {
  slug: string; // fonte_id na TACO (slug do nome)
  g: number; // gramas de referência
  tags?: Tag[];
  fixo?: boolean; // não escala (café, salada, azeite)
  unidade?: number; // arredonda para unidades (ovo 50 g, pão 50 g)
};

type Modelo = ItemModelo[];

// ─── Modelos de refeição ────────────────────────────────────────────────────

const CAFE = 'cafe-infusao-10';
const cafe: ItemModelo = { slug: CAFE, g: 100, fixo: true };

const CAFES: Modelo[] = [
  [{ slug: 'pao-trigo-frances', g: 50, tags: ['gluten'], unidade: 50 }, { slug: 'ovo-de-galinha-inteiro-mexido', g: 100, tags: ['ovo'], unidade: 50 }, cafe, { slug: 'banana-prata-crua', g: 65 }],
  [{ slug: 'cuscuz-de-milho-cozido-com-sal', g: 135 }, { slug: 'ovo-de-galinha-inteiro-cozido-10minutos', g: 100, tags: ['ovo'], unidade: 50 }, cafe],
  [{ slug: 'iogurte-natural', g: 170, tags: ['lacteo'] }, { slug: 'aveia-flocos-crua', g: 30, tags: ['gluten'] }, { slug: 'banana-prata-crua', g: 65 }],
  [{ slug: 'tapioca-com-manteiga', g: 100, tags: ['lacteo'] }, { slug: 'queijo-minas-frescal', g: 30, tags: ['lacteo'] }, cafe, { slug: 'mamao-papaya-cru', g: 155 }],
  [{ slug: 'pao-trigo-frances', g: 50, tags: ['gluten'], unidade: 50 }, { slug: 'abacate-cru', g: 60 }, cafe, { slug: 'mamao-papaya-cru', g: 155 }],
  [{ slug: 'cuscuz-de-milho-cozido-com-sal', g: 135 }, { slug: 'banana-prata-crua', g: 65 }, cafe],
];

const LANCHES: Modelo[] = [
  [{ slug: 'banana-prata-crua', g: 65 }, { slug: 'aveia-flocos-crua', g: 20, tags: ['gluten'] }],
  [{ slug: 'iogurte-natural', g: 170, tags: ['lacteo'] }, { slug: 'maca-fuji-com-casca-crua', g: 130 }],
  [{ slug: 'maca-fuji-com-casca-crua', g: 130 }, { slug: 'queijo-minas-frescal', g: 30, tags: ['lacteo'] }],
  [{ slug: 'leite-de-vaca-integral', g: 190, tags: ['lacteo'] }, { slug: 'biscoito-salgado-cream-cracker', g: 24, tags: ['gluten'] }],
  [{ slug: 'mamao-papaya-cru', g: 155 }, { slug: 'aveia-flocos-crua', g: 20, tags: ['gluten'] }],
  [{ slug: 'melancia-crua', g: 300 }],
  [{ slug: 'laranja-pera-crua', g: 140 }, { slug: 'banana-prata-crua', g: 65 }],
];

const CARBOS: ItemModelo[] = [
  { slug: 'arroz-tipo-1-cozido', g: 150, tags: ['refinado'] },
  { slug: 'arroz-integral-cozido', g: 150 },
  { slug: 'arroz-tipo-1-cozido', g: 150, tags: ['refinado'] },
  { slug: 'batata-inglesa-cozida', g: 200 },
  { slug: 'mandioca-cozida', g: 150 },
  { slug: 'macarrao-trigo-cozido', g: 180, tags: ['gluten', 'refinado'] },
];

const FEIJOES: ItemModelo[] = [
  { slug: 'feijao-carioca-cozido', g: 140 },
  { slug: 'feijao-preto-cozido', g: 140 },
];

const PROTEINAS: ItemModelo[] = [
  { slug: 'frango-peito-sem-pele-grelhado', g: 120, tags: ['carne'] },
  { slug: 'carne-bovina-patinho-sem-gordura-grelhado', g: 100, tags: ['carne'] },
  { slug: 'sardinha-assada', g: 100, tags: ['peixe'] },
  { slug: 'carne-bovina-acem-moido-cozido', g: 100, tags: ['carne'] },
  { slug: 'ovo-de-galinha-inteiro-frito', g: 100, tags: ['ovo'], unidade: 50 },
  { slug: 'porco-lombo-assado', g: 100, tags: ['carne'] },
  { slug: 'frango-coxa-com-pele-assada', g: 100, tags: ['carne'] },
  { slug: 'atum-conserva-em-oleo', g: 80, tags: ['peixe'] },
];

const SALADAS: Modelo[] = [
  [{ slug: 'alface-crespa-crua', g: 40, fixo: true }, { slug: 'tomate-com-semente-cru', g: 60, fixo: true }],
  [{ slug: 'cenoura-crua', g: 50, fixo: true }, { slug: 'tomate-com-semente-cru', g: 60, fixo: true }],
  [{ slug: 'brocolis-cozido', g: 100, fixo: true }],
];

const AZEITE: ItemModelo = { slug: 'azeite-de-oliva-extra-virgem', g: 5, fixo: true };

// ─── Restrições ─────────────────────────────────────────────────────────────

const TAGS_POR_RESTRICAO: Record<string, Tag[]> = {
  Vegetariano: ['carne', 'peixe', 'frutos_mar'],
  Vegano: ['carne', 'peixe', 'frutos_mar', 'ovo', 'lacteo'],
  'Sem glúten': ['gluten'],
  'Sem lactose': ['lacteo'],
  'Alergia a amendoim': ['amendoim'],
  'Alergia a frutos do mar': ['frutos_mar'],
  Hipertensão: ['embutido'],
  Diabetes: ['refinado'],
};

export function tagsProibidas(restricoes: string[]): Set<Tag> {
  return new Set(restricoes.flatMap((r) => TAGS_POR_RESTRICAO[r] ?? []));
}

const permitido = (i: ItemModelo, proibidas: Set<Tag>) => !(i.tags ?? []).some((t) => proibidas.has(t));

/** Slugs de todos os alimentos que os modelos usam (para buscar na base). */
export const SLUGS_DO_PLANO = [
  ...new Set(
    [...CAFES.flat(), ...LANCHES.flat(), ...CARBOS, ...FEIJOES, ...PROTEINAS, ...SALADAS.flat(), AZEITE].map((i) => i.slug),
  ),
];

// ─── Gerador ────────────────────────────────────────────────────────────────

export type ItemPlano = { food_id: number; gramas: number };
export type RefeicaoPlano = { tipo: TipoRefeicao; itens: ItemPlano[] };
export type DiaPlano = { dia: number; refeicoes: RefeicaoPlano[] }; // 0 = segunda
export type PlanoSemana = { versao: 1; meta_kcal: number; semente: number; gerado_em: string; dias: DiaPlano[] };

/** Parte das calorias do dia em cada refeição. */
export function divisaoRefeicoes(refeicoesDia: number | null | undefined): [TipoRefeicao, number][] {
  if (refeicoesDia != null && refeicoesDia <= 3) {
    return [['cafe', 0.25], ['almoco', 0.4], ['jantar', 0.35]];
  }
  return [['cafe', 0.25], ['almoco', 0.35], ['lanche', 0.15], ['jantar', 0.25]];
}

function escolher<T>(lista: T[], i: number): T {
  return lista[((i % lista.length) + lista.length) % lista.length];
}

/** Ajusta as gramas para a refeição bater a meta de kcal (itens fixos não mudam). */
function escalar(itens: { modelo: ItemModelo; food: Food }[], alvoKcal: number): ItemPlano[] {
  const kcal = (m: ItemModelo, f: Food, g = m.g) => valoresPorcao(f, g).kcal;
  const fixas = itens.filter((i) => i.modelo.fixo).reduce((s, i) => s + kcal(i.modelo, i.food), 0);
  const variaveis = itens.filter((i) => !i.modelo.fixo).reduce((s, i) => s + kcal(i.modelo, i.food), 0);
  const fator = variaveis > 0 ? Math.min(2.2, Math.max(0.5, (alvoKcal - fixas) / variaveis)) : 1;
  return itens.map(({ modelo, food }) => {
    if (modelo.fixo) return { food_id: food.id, gramas: modelo.g };
    const g = modelo.g * fator;
    const passo = modelo.unidade ?? 5;
    return { food_id: food.id, gramas: Math.max(passo, Math.round(g / passo) * passo) };
  });
}

function montar(modelo: ItemModelo[], porSlug: Map<string, Food>, proibidas: Set<Tag>) {
  const itens = modelo.filter((m) => permitido(m, proibidas)).flatMap((m) => {
    const food = porSlug.get(m.slug);
    return food ? [{ modelo: m, food }] : [];
  });
  return itens;
}

function pratoPrincipal(
  porSlug: Map<string, Food>,
  proibidas: Set<Tag>,
  i: number,
): { modelo: ItemModelo; food: Food }[] {
  const carbos = CARBOS.filter((c) => permitido(c, proibidas) && porSlug.has(c.slug));
  const proteinas = PROTEINAS.filter((p) => permitido(p, proibidas) && porSlug.has(p.slug));
  const carbo = carbos.length ? escolher(carbos, i) : null;
  const comFeijao = carbo?.slug !== 'macarrao-trigo-cozido';
  const feijao = escolher(FEIJOES, i);
  const modelo: ItemModelo[] = [];
  if (carbo) modelo.push(carbo);
  if (comFeijao || !proteinas.length) {
    // sem proteína animal permitida, o feijão vira a proteína (porção maior)
    modelo.push(proteinas.length ? feijao : { ...feijao, g: 240 });
  }
  if (proteinas.length) modelo.push(escolher(proteinas, i * 3 + 1));
  modelo.push(...escolher(SALADAS, i), AZEITE);
  return montar(modelo, porSlug, proibidas);
}

export function gerarPlano(p: {
  metaKcal: number;
  refeicoesDia?: number | null;
  restricoes: string[];
  foods: Food[];
  semente: number;
}): PlanoSemana {
  const porSlug = new Map<string, Food>();
  for (const f of p.foods) {
    if (f.fonte_id && (f.fonte === 'TACO' || f.fonte === 'TBCA')) porSlug.set(f.fonte_id, f);
  }
  const proibidas = tagsProibidas(p.restricoes);
  const divisao = divisaoRefeicoes(p.refeicoesDia);
  const cafes = CAFES.filter((m) => montar(m, porSlug, proibidas).length >= 2);
  const lanches = LANCHES.filter((m) => montar(m, porSlug, proibidas).length >= 1);

  const dias: DiaPlano[] = Array.from({ length: 7 }, (_, dia) => {
    const s = p.semente + dia;
    const refeicoes: RefeicaoPlano[] = divisao.flatMap(([tipo, parte]) => {
      const alvo = p.metaKcal * parte;
      let itens: { modelo: ItemModelo; food: Food }[] = [];
      if (tipo === 'cafe' && cafes.length) itens = montar(escolher(cafes, s), porSlug, proibidas);
      else if (tipo === 'lanche' && lanches.length) itens = montar(escolher(lanches, s * 2), porSlug, proibidas);
      else if (tipo === 'almoco') itens = pratoPrincipal(porSlug, proibidas, s);
      else if (tipo === 'jantar') itens = pratoPrincipal(porSlug, proibidas, s + 3);
      return itens.length ? [{ tipo, itens: escalar(itens, alvo) }] : [];
    });
    return { dia, refeicoes };
  });

  return { versao: 1, meta_kcal: p.metaKcal, semente: p.semente, gerado_em: new Date().toISOString(), dias };
}

/** Segunda-feira da semana de uma data (YYYY-MM-DD, horário local). */
export function segundaDaSemana(d: Date = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diaSemana = (x.getDay() + 6) % 7; // 0 = segunda
  x.setDate(x.getDate() - diaSemana);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

export const NOMES_DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
