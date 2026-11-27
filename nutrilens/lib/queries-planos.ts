// Dados da aba Planos: plano alimentar, jejum e lições.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from './auth';
import { somarDias } from './dates';
import type { PlanoSemana, RefeicaoPlano } from './plano-alimentar';
import { SLUGS_DO_PLANO } from './plano-alimentar';
import { normalizarFood } from './queries';
import { supabase } from './supabase';
import type { Food } from './types';

const useUid = () => useAuth().session?.user.id;

// ─── Plano alimentar ────────────────────────────────────────────────────────

export function usePlanoSemana(semana: string) {
  const uid = useUid();
  return useQuery({
    queryKey: ['plano', uid, semana],
    enabled: Boolean(uid),
    queryFn: async (): Promise<PlanoSemana | null> => {
      const { data, error } = await supabase.from('meal_plans').select('itens').eq('semana', semana).maybeSingle();
      if (error) throw error;
      const itens = data?.itens as PlanoSemana | [] | undefined;
      return itens && !Array.isArray(itens) && itens.versao === 1 ? itens : null;
    },
  });
}

export function useSalvarPlano(semana: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (plano: PlanoSemana) => {
      const { error } = await supabase
        .from('meal_plans')
        .upsert({ semana, itens: plano }, { onConflict: 'user_id,semana' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plano'] }),
  });
}

/** Alimentos usados pelos modelos do plano (busca pelo slug da TACO). */
export function useAlimentosDoPlano() {
  return useQuery({
    queryKey: ['alimentos-plano'],
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<Food[]> => {
      const { data, error } = await supabase
        .from('foods')
        .select('*')
        .in('fonte', ['TACO', 'TBCA'])
        .in('fonte_id', SLUGS_DO_PLANO);
      if (error) throw error;
      return (data ?? []).map(normalizarFood);
    },
  });
}

/** Alimentos por id (para mostrar um plano salvo). */
export function useAlimentosPorId(ids: number[]) {
  const chave = [...new Set(ids)].sort((a, b) => a - b);
  return useQuery({
    queryKey: ['alimentos-ids', chave.join(',')],
    enabled: chave.length > 0,
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<Map<number, Food>> => {
      const { data, error } = await supabase.from('foods').select('*').in('id', chave);
      if (error) throw error;
      return new Map((data ?? []).map((r) => [r.id as number, normalizarFood(r)]));
    },
  });
}

/** Copia uma refeição do plano para o diário (valores recalculados pelo banco). */
export function useRegistrarRefeicaoDoPlano() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ semana, dia, refeicao }: { semana: string; dia: number; refeicao: RefeicaoPlano }) => {
      const data = somarDias(semana, dia);
      const { data: m, error } = await supabase
        .from('meals')
        .insert({ data, tipo: refeicao.tipo, origem: 'manual' })
        .select('id')
        .single();
      if (error) throw error;
      const { error: e2 } = await supabase
        .from('meal_items')
        .insert(refeicao.itens.map((i) => ({ meal_id: m.id, food_id: i.food_id, gramas: i.gramas })));
      if (e2) {
        await supabase.from('meals').delete().eq('id', m.id);
        throw e2;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['refeicoes'] }),
  });
}

// ─── Jejum ──────────────────────────────────────────────────────────────────

export type SessaoJejum = { id: number; inicio: string; fim: string | null; protocolo: string };

export function useJejuns() {
  const uid = useUid();
  return useQuery({
    queryKey: ['jejum', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<SessaoJejum[]> => {
      const { data, error } = await supabase
        .from('fasting_sessions')
        .select('id, inicio, fim, protocolo')
        .order('inicio', { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useIniciarJejum() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ protocolo, inicio }: { protocolo: string; inicio?: Date }) => {
      const { error } = await supabase
        .from('fasting_sessions')
        .insert({ protocolo, inicio: (inicio ?? new Date()).toISOString() });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jejum'] }),
  });
}

export function useEncerrarJejum() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('fasting_sessions').update({ fim: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jejum'] }),
  });
}

export function useApagarJejum() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('fasting_sessions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jejum'] }),
  });
}

// ─── Lições ─────────────────────────────────────────────────────────────────

export function useLicoesLidas() {
  const uid = useUid();
  return useQuery({
    queryKey: ['licoes-lidas', uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase.from('lesson_reads').select('licao_id');
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.licao_id as string));
    },
  });
}

export function useMarcarLicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, lida }: { id: string; lida: boolean }) => {
      const { error } = lida
        ? await supabase.from('lesson_reads').upsert({ licao_id: id }, { onConflict: 'user_id,licao_id' })
        : await supabase.from('lesson_reads').delete().eq('licao_id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['licoes-lidas'] }),
  });
}
