// Leitura de planilhas TACO/TBCA em CSV → linhas da tabela foods.
// Aceita os cabeçalhos da TACO 4ª edição ("Descrição dos alimentos",
// "Energia (kcal)", "Proteína (g)", "Lipídeos (g)"…) e variações comuns.

export type Fonte = 'TACO' | 'TBCA';

export type FoodRow = {
  nome: string;
  fonte: Fonte;
  fonte_id: string;
  categoria: string | null;
  kcal_100g: number;
  prot: number;
  carb: number;
  gord: number;
  fibra: number | null;
  acucar: number | null;
  sodio: number | null;
  gord_sat: number | null;
  micros: Record<string, number>;
  sinonimos: string[];
};

type Campo =
  | 'nome'
  | 'numero'
  | 'categoria'
  | 'kcal_100g'
  | 'prot'
  | 'carb'
  | 'gord'
  | 'fibra'
  | 'acucar'
  | 'sodio'
  | 'gord_sat'
  | 'sinonimos';

export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function slug(s: string): string {
  return normalizar(s).replace(/ /g, '-');
}

const MICROS: [RegExp, string][] = [
  [/^calcio/, 'calcio_mg'],
  [/^magnesio/, 'magnesio_mg'],
  [/^manganes/, 'manganes_mg'],
  [/^fosforo/, 'fosforo_mg'],
  [/^ferro/, 'ferro_mg'],
  [/^potassio/, 'potassio_mg'],
  [/^cobre/, 'cobre_mg'],
  [/^zinco/, 'zinco_mg'],
  [/^colesterol/, 'colesterol_mg'],
  [/^retinol/, 'retinol_mcg'],
  [/^rae\b/, 'rae_mcg'],
  [/^tiamina/, 'tiamina_mg'],
  [/^riboflavina/, 'riboflavina_mg'],
  [/^piridoxina/, 'piridoxina_mg'],
  [/^niacina/, 'niacina_mg'],
  [/^vitamina c\b/, 'vitamina_c_mg'],
];

/** Descobre o que cada coluna do CSV representa. */
export function mapearCabecalho(h: string): { campo: Campo } | { micro: string } | null {
  const n = normalizar(h);
  if (n === 'nome' || n.startsWith('descricao')) return { campo: 'nome' };
  if (n.startsWith('numero') || n === 'id' || n === 'codigo') return { campo: 'numero' };
  if (n.startsWith('categoria')) return { campo: 'categoria' };
  if (n.startsWith('sinonimo')) return { campo: 'sinonimos' };
  if (n.includes('kcal')) return { campo: 'kcal_100g' };
  if (n.startsWith('energia') && n.includes('kj')) return null;
  if (n.startsWith('proteina')) return { campo: 'prot' };
  if (n.startsWith('carboidrato')) return { campo: 'carb' };
  if (n.startsWith('lipide') || n.startsWith('lipidio') || n === 'gordura total g' || n.startsWith('gordura total'))
    return { campo: 'gord' };
  if (n.includes('saturad')) return { campo: 'gord_sat' };
  if (n.startsWith('fibra')) return { campo: 'fibra' };
  if (n.startsWith('acucar') || n.startsWith('acucares')) return { campo: 'acucar' };
  if (n.startsWith('sodio')) return { campo: 'sodio' };
  for (const [re, chave] of MICROS) if (re.test(n)) return { micro: chave };
  return null;
}

/** "Tr" (traço) vira 0; "NA", "*", "-" e vazio viram null; aceita vírgula decimal. */
export function numero(v: string | undefined): number | null {
  if (v == null) return null;
  const t = v.trim();
  if (t === '' || /^(na|n\/a|\*|-|—)$/i.test(t)) return null;
  if (/^tr$/i.test(t)) return 0;
  const n = Number(t.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function linhaParaFood(
  cabecalho: string[],
  valores: string[],
  fonte: Fonte,
): FoodRow | null {
  const r: Partial<Record<Campo, string>> = {};
  const micros: Record<string, number> = {};
  cabecalho.forEach((h, i) => {
    const m = mapearCabecalho(h);
    if (!m) return;
    const v = valores[i] ?? '';
    if ('campo' in m) {
      if (r[m.campo] === undefined) r[m.campo] = v;
    } else {
      const n = numero(v);
      if (n != null) micros[m.micro] = n;
    }
  });

  const nome = r.nome?.trim();
  const kcal = numero(r.kcal_100g);
  if (!nome || kcal == null) return null; // linha de título/categoria ou sem energia

  return {
    nome,
    fonte,
    // O slug do nome é estável entre edições/planilhas (o número muda de uma
    // fonte para outra), então reimportar atualiza em vez de duplicar.
    fonte_id: slug(nome),
    categoria: r.categoria?.trim() || null,
    kcal_100g: kcal,
    prot: numero(r.prot) ?? 0,
    carb: numero(r.carb) ?? 0,
    gord: numero(r.gord) ?? 0,
    fibra: numero(r.fibra),
    acucar: numero(r.acucar),
    sodio: numero(r.sodio),
    gord_sat: numero(r.gord_sat),
    micros,
    sinonimos: (r.sinonimos ?? '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

export function detectarDelimitador(primeiraLinha: string): ',' | ';' | '\t' {
  const conta = (c: string) => primeiraLinha.split(c).length - 1;
  const opcoes: (',' | ';' | '\t')[] = [';', ',', '\t'];
  return opcoes.reduce((a, b) => (conta(b) > conta(a) ? b : a));
}

// ─── Saída em SQL (para gerar supabase/seed.sql) ────────────────────────────

function lit(v: string | number | null): string {
  if (v == null) return 'null';
  if (typeof v === 'number') return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}

function arr(a: string[]): string {
  return `array[${a.map(lit).join(', ')}]::text[]`;
}

export function foodsParaSql(rows: FoodRow[]): string {
  if (rows.length === 0) return '';
  const valores = rows
    .map(
      (f) =>
        `  (${[
          lit(f.nome),
          lit(f.fonte),
          lit(f.fonte_id),
          lit(f.categoria),
          lit(f.kcal_100g),
          lit(f.prot),
          lit(f.carb),
          lit(f.gord),
          lit(f.fibra),
          lit(f.acucar),
          lit(f.sodio),
          lit(f.gord_sat),
          `${lit(JSON.stringify(f.micros))}::jsonb`,
          arr(f.sinonimos),
        ].join(', ')})`,
    )
    .join(',\n');
  return `insert into public.foods (nome, fonte, fonte_id, categoria, kcal_100g, prot, carb, gord, fibra, acucar, sodio, gord_sat, micros, sinonimos) values
${valores}
on conflict (fonte, fonte_id) do update set
  nome = excluded.nome, categoria = excluded.categoria, kcal_100g = excluded.kcal_100g,
  prot = excluded.prot, carb = excluded.carb, gord = excluded.gord, fibra = excluded.fibra,
  acucar = excluded.acucar, sodio = excluded.sodio, gord_sat = excluded.gord_sat,
  micros = excluded.micros, sinonimos = excluded.sinonimos;
`;
}

export type PortionRow = { fonte: Fonte; fonte_id: string; descricao: string; gramas: number };

export function porcoesParaSql(rows: PortionRow[]): string {
  if (rows.length === 0) return '';
  const valores = rows
    .map((p) => `  (${lit(p.fonte)}, ${lit(p.fonte_id)}, ${lit(p.descricao)}, ${p.gramas})`)
    .join(',\n');
  return `insert into public.food_portions (food_id, descricao, gramas)
select f.id, v.descricao, v.gramas
from (values
${valores}
) as v (fonte, fonte_id, descricao, gramas)
join public.foods f on f.fonte = v.fonte and f.fonte_id = v.fonte_id
on conflict (food_id, descricao) do update set gramas = excluded.gramas;
`;
}
