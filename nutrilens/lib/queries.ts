// Acesso a dados via React Query. RLS no banco garante que cada usuário só
// vê o que é seu; aqui só organizamos cache e invalidação.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from './auth';
import { COPO_ML } from './constants';
import { dataISO } from './dates';
import { supabase } from './supabase';
import type {
  Food,
  FoodPortion,
  Goal,
  Meal,
  OrigemRefeicao,
  Profile,
  TipoRefeicao,
  WeightLog,
} from './types';

const n = (v: unknown) => (v == null ? 0 : Number(v));

// O Postgres devolve numeric como string; normalizamos para number.
function food(r: Record<string, unknown>): Food {
  return {
    ...(r as unknown as Food),
    kcal_100g: n(r.kcal_100g),
    prot: n(r.prot),
    carb: n(r.carb),
    gord: n(r.gord),
    fibra: r.fibra == null ? null : n(r.fibra),
    acucar: r.acucar == null ? null : n(r.acucar),
    sodio: r.sodio == null ? null : n(r.sodio),
    gord_sat: r.gord_sat == null ? null : n(r.gord_sat),
  };
}
export const normalizarFood = food;

function meal(r: Record<string, unknown>): Meal {
  const itens = (r.meal_items as Record<string, unknown>[] | undefined) ?? [];
  return {
    ...(r as unknown as Meal),
    meal_items: itens
      .map((i) => ({
        ...(i as unknown as Meal['meal_items'][number]),
        gramas: n(i.gramas),
        kcal: n(i.kcal),
        prot: n(i.prot),
        carb: n(i.carb),
        gord: n(i.gord),
        confianca_ia: i.confianca_ia == null ? null : n(i.confianca_ia),
      }))
      .sort((a, b) => a.id - b.id),
  };
}

function useUid() {
  return useAuth().session?.user.id;
}

// ─── Perfil e metas ─────────────────────────────────────────────────────────

export function useProfile() {
  const uid = useUid();
  return useQuery({
    queryKey: ['profile', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', uid!).single();
      if (error) throw error;
      return {
        ...data,
        altura_cm: data.altura_cm == null ? null : n(data.altura_cm),
        ritmo_semanal_kg: data.ritmo_semanal_kg == null ? null : n(data.ritmo_semanal_kg),
        horas_sono: data.horas_sono == null ? null : n(data.horas_sono),
        motivacoes: data.motivacoes ?? [],
        treino_tipos: data.treino_tipos ?? [],
        dificuldades: data.dificuldades ?? [],
        lembrete_agua: data.lembrete_agua ?? true,
        fuso: data.fuso ?? 'America/Sao_Paulo',
      } as Profile;
    },
  });
}

type CamposPerfil = Partial<Omit<Profile, 'id' | 'plano' | 'created_at'>>;

export function useAtualizarPerfil() {
  const qc = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: async (campos: CamposPerfil) => {
      const { error } = await supabase.from('profiles').update(campos).eq('id', uid!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export function useMetaVigente(data: string = dataISO()) {
  const uid = useUid();
  return useQuery({
    queryKey: ['meta', uid, data],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Goal | null> => {
      const { data: g, error } = await supabase
        .from('goals')
        .select('*')
        .lte('vigente_desde', data)
        .order('vigente_desde', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return g ? ({ ...g, peso_meta_kg: g.peso_meta_kg == null ? null : n(g.peso_meta_kg) } as Goal) : null;
    },
  });
}

export type NovaMeta = Omit<Goal, 'id' | 'vigente_desde'> & { vigente_desde?: string };

export async function inserirMeta(m: NovaMeta) {
  const { error } = await supabase.from('goals').insert({ ...m, vigente_desde: m.vigente_desde ?? dataISO() });
  if (error) throw error;
}

export function useSalvarMeta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inserirMeta,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meta'] }),
  });
}

// ─── Refeições ──────────────────────────────────────────────────────────────

export function useRefeicoesDia(data: string) {
  const uid = useUid();
  return useQuery({
    queryKey: ['refeicoes', uid, data],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Meal[]> => {
      const { data: rows, error } = await supabase
        .from('meals')
        .select('*, meal_items(*)')
        .eq('data', data)
        .order('created_at');
      if (error) throw error;
      return (rows ?? []).map(meal);
    },
  });
}

/** kcal por dia num intervalo (para o calendário do Diário). */
export function useKcalPorDia(inicio: string, fim: string) {
  const uid = useUid();
  return useQuery({
    queryKey: ['refeicoes', uid, 'periodo', inicio, fim],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase
        .from('meals')
        .select('data, meal_items(kcal)')
        .gte('data', inicio)
        .lte('data', fim);
      if (error) throw error;
      const porDia: Record<string, number> = {};
      for (const m of data ?? []) {
        const itens = (m.meal_items as { kcal: unknown }[]) ?? [];
        porDia[m.data] = (porDia[m.data] ?? 0) + itens.reduce((s, i) => s + n(i.kcal), 0);
      }
      return porDia;
    },
  });
}

export function useRefeicao(id: string | undefined) {
  return useQuery({
    queryKey: ['refeicao', id],
    enabled: Boolean(id),
    queryFn: async (): Promise<Meal> => {
      const { data, error } = await supabase.from('meals').select('*, meal_items(*)').eq('id', id!).single();
      if (error) throw error;
      return meal(data);
    },
  });
}

function useInvalidarDiario() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['refeicoes'] }),
      qc.invalidateQueries({ queryKey: ['refeicao'] }),
      qc.invalidateQueries({ queryKey: ['recentes'] }),
    ]);
}

async function criarRefeicao(data: string, tipo: TipoRefeicao, origem: OrigemRefeicao, foto_url?: string | null) {
  const { data: m, error } = await supabase
    .from('meals')
    .insert({ data, tipo, origem, foto_url: foto_url ?? null })
    .select('id')
    .single();
  if (error) throw error;
  return m.id as string;
}

/** Adiciona um alimento à refeição do dia/tipo (cria a refeição se não existir). */
export function useAdicionarAlimento() {
  const invalidar = useInvalidarDiario();
  return useMutation({
    mutationFn: async (p: {
      data: string;
      tipo: TipoRefeicao;
      origem: OrigemRefeicao;
      food_id: number;
      gramas: number;
    }) => {
      const { data: existente, error: e1 } = await supabase
        .from('meals')
        .select('id')
        .eq('data', p.data)
        .eq('tipo', p.tipo)
        .eq('origem', p.origem)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (e1) throw e1;
      const mealId = existente?.id ?? (await criarRefeicao(p.data, p.tipo, p.origem));
      // kcal e macros são preenchidos pelo banco a partir de foods.
      const { error } = await supabase.from('meal_items').insert({ meal_id: mealId, food_id: p.food_id, gramas: p.gramas });
      if (error) throw error;
      return mealId;
    },
    onSuccess: invalidar,
  });
}

export type ItemParaSalvar = {
  food_id: number;
  gramas: number;
  confianca_ia: number | null;
  // para o registro de correções (pipeline, passo 8)
  nome_ia?: string;
  food_id_sugerido?: number | null;
  gramas_ia?: number;
};

/** Salva a refeição vinda da foto, com os ajustes do usuário. */
export function useSalvarRefeicaoAnalisada() {
  const invalidar = useInvalidarDiario();
  const uid = useUid();
  return useMutation({
    mutationFn: async (p: {
      data: string;
      tipo: TipoRefeicao;
      foto_path: string;
      itens: ItemParaSalvar[];
      removidos: { nome_ia: string; food_id_sugerido: number | null; gramas_ia: number }[];
    }) => {
      const mealId = await criarRefeicao(p.data, p.tipo, 'foto', p.foto_path);
      const { error } = await supabase.from('meal_items').insert(
        p.itens.map((i) => ({ meal_id: mealId, food_id: i.food_id, gramas: i.gramas, confianca_ia: i.confianca_ia })),
      );
      if (error) {
        await supabase.from('meals').delete().eq('id', mealId);
        throw error;
      }
      const correcoes = [
        ...p.itens
          .filter((i) => i.nome_ia && (i.food_id !== i.food_id_sugerido || Math.abs(i.gramas - (i.gramas_ia ?? i.gramas)) >= 1))
          .map((i) => ({
            user_id: uid,
            meal_id: mealId,
            nome_ia: i.nome_ia!,
            food_id_sugerido: i.food_id_sugerido ?? null,
            food_id_escolhido: i.food_id,
            gramas_ia: i.gramas_ia ?? null,
            gramas_final: i.gramas,
          })),
        ...p.removidos.map((r) => ({
          user_id: uid,
          meal_id: mealId,
          nome_ia: r.nome_ia,
          food_id_sugerido: r.food_id_sugerido,
          gramas_ia: r.gramas_ia,
          removido: true,
        })),
      ];
      // Correções são só para melhorar a IA; falhar aqui não impede o registro.
      if (correcoes.length) await supabase.from('food_corrections').insert(correcoes);
      return mealId;
    },
    onSuccess: invalidar,
  });
}

export function useAtualizarItem() {
  const invalidar = useInvalidarDiario();
  return useMutation({
    mutationFn: async ({ id, gramas }: { id: number; gramas: number }) => {
      const { error } = await supabase.from('meal_items').update({ gramas }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useRemoverItem() {
  const invalidar = useInvalidarDiario();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('meal_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useApagarRefeicao() {
  const invalidar = useInvalidarDiario();
  return useMutation({
    mutationFn: async (m: Pick<Meal, 'id' | 'foto_url'>) => {
      const { error } = await supabase.from('meals').delete().eq('id', m.id);
      if (error) throw error;
      if (m.foto_url) await supabase.storage.from('meal-photos').remove([m.foto_url]);
    },
    onSuccess: invalidar,
  });
}

export function useDuplicarRefeicao() {
  const invalidar = useInvalidarDiario();
  return useMutation({
    mutationFn: async ({ refeicao, data, tipo }: { refeicao: Meal; data: string; tipo?: TipoRefeicao }) => {
      const novaId = await criarRefeicao(data, tipo ?? refeicao.tipo, 'manual');
      const { error } = await supabase
        .from('meal_items')
        .insert(refeicao.meal_items.map((i) => ({ meal_id: novaId, food_id: i.food_id, gramas: i.gramas })));
      if (error) throw error;
      return novaId;
    },
    onSuccess: invalidar,
  });
}

// ─── Alimentos ──────────────────────────────────────────────────────────────

export function useBuscaAlimentos(q: string) {
  const termo = q.trim();
  return useQuery({
    queryKey: ['busca', termo],
    enabled: termo.length >= 2,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Food[]> => {
      const { data, error } = await supabase.rpc('search_foods', { q: termo, lim: 40 });
      if (error) throw error;
      return (data ?? []).map(food);
    },
  });
}

export function useAlimento(id: number | undefined) {
  return useQuery({
    queryKey: ['alimento', id],
    enabled: id != null && !Number.isNaN(id),
    staleTime: 30 * 60_000,
    queryFn: async (): Promise<{ food: Food; porcoes: FoodPortion[] }> => {
      const [f, p] = await Promise.all([
        supabase.from('foods').select('*').eq('id', id!).single(),
        supabase.from('food_portions').select('*').eq('food_id', id!).order('gramas'),
      ]);
      if (f.error) throw f.error;
      return {
        food: food(f.data),
        porcoes: (p.data ?? []).map((r) => ({ ...r, gramas: n(r.gramas) }) as FoodPortion),
      };
    },
  });
}

export function useRecentes() {
  const uid = useUid();
  return useQuery({
    queryKey: ['recentes', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Food[]> => {
      const { data, error } = await supabase
        .from('meal_items')
        .select('food_id, foods(*)')
        .order('created_at', { ascending: false })
        .limit(80);
      if (error) throw error;
      const vistos = new Set<number>();
      const lista: Food[] = [];
      for (const r of data ?? []) {
        const f = r.foods as unknown as Record<string, unknown> | null;
        if (f && !vistos.has(r.food_id)) {
          vistos.add(r.food_id);
          lista.push(food(f));
        }
      }
      return lista.slice(0, 25);
    },
  });
}

export function useFavoritos() {
  const uid = useUid();
  return useQuery({
    queryKey: ['favoritos', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Food[]> => {
      const { data, error } = await supabase
        .from('favorite_foods')
        .select('food_id, foods(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).flatMap((r) => (r.foods ? [food(r.foods as unknown as Record<string, unknown>)] : []));
    },
  });
}

export function useAlternarFavorito() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ food_id, favorito }: { food_id: number; favorito: boolean }) => {
      const { error } = favorito
        ? await supabase.from('favorite_foods').delete().eq('food_id', food_id)
        : await supabase.from('favorite_foods').insert({ food_id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favoritos'] }),
  });
}

// ─── Água ───────────────────────────────────────────────────────────────────

export function useAgua(data: string) {
  const uid = useUid();
  return useQuery({
    queryKey: ['agua', uid, data],
    enabled: Boolean(uid),
    queryFn: async (): Promise<{ total: number; registros: { id: number; ml: number }[] }> => {
      const { data: rows, error } = await supabase
        .from('water_logs')
        .select('id, ml')
        .eq('data', data)
        .order('created_at');
      if (error) throw error;
      const registros = rows ?? [];
      return { total: registros.reduce((s, r) => s + r.ml, 0), registros };
    },
  });
}

export function useRegistrarAgua(data: string) {
  const qc = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: async (acao: { tipo: 'adicionar'; ml?: number } | { tipo: 'remover'; id: number }) => {
      const { error } =
        acao.tipo === 'adicionar'
          ? await supabase.from('water_logs').insert({ data, ml: acao.ml ?? COPO_ML })
          : await supabase.from('water_logs').delete().eq('id', acao.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agua', uid, data] }),
  });
}

// ─── Peso ───────────────────────────────────────────────────────────────────

export function usePesos() {
  const uid = useUid();
  return useQuery({
    queryKey: ['pesos', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<WeightLog[]> => {
      const { data, error } = await supabase
        .from('weight_logs')
        .select('id, data, peso_kg, cintura_cm, gordura_pct')
        .order('data', { ascending: false })
        .limit(365);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        ...r,
        peso_kg: n(r.peso_kg),
        cintura_cm: r.cintura_cm == null ? null : n(r.cintura_cm),
        gordura_pct: r.gordura_pct == null ? null : n(r.gordura_pct),
      }));
    },
  });
}

export async function registrarPeso(p: Omit<WeightLog, 'id'>) {
  const { error } = await supabase.from('weight_logs').upsert(p, { onConflict: 'user_id,data' });
  if (error) throw error;
}

export function useRegistrarPeso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: registrarPeso,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pesos'] }),
  });
}

export function useApagarPeso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('weight_logs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pesos'] }),
  });
}

// ─── Uso de IA (limite do plano grátis) ─────────────────────────────────────

export function useUsoFotosHoje() {
  const uid = useUid();
  return useQuery({
    queryKey: ['uso-ia', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<number> => {
      // O servidor conta pelo dia de Brasília.
      const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
      const { data, error } = await supabase
        .from('ai_usage')
        .select('qtd')
        .eq('data', hoje)
        .eq('tipo', 'foto')
        .maybeSingle();
      if (error) throw error;
      return data?.qtd ?? 0;
    },
  });
}
