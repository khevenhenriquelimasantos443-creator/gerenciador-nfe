import { create } from 'zustand';

import type { AnaliseRefeicao, Food, TipoRefeicao } from './types';

/** Item da refeição em edição na tela de resultado da IA. */
export type ItemEmEdicao = {
  chave: string;
  nome_ia: string;
  confianca: number;
  status: 'ok' | 'revisar';
  gramas: number;
  gramas_ia: number;
  food: Food | null;
  food_id_sugerido: number | null;
  candidatos: Food[];
};

type Estado = {
  analise: (Omit<AnaliseRefeicao, 'itens'> & { itens: ItemEmEdicao[]; tipo: TipoRefeicao; data: string }) | null;
  removidos: ItemEmEdicao[];
  /** Índice do item que a busca vai substituir; -1 = adicionar novo. */
  alvoBusca: number | null;
  paywallPendente: boolean;
  iniciarAnalise: (a: AnaliseRefeicao, tipo: TipoRefeicao, data: string) => void;
  atualizarItem: (chave: string, mudancas: Partial<ItemEmEdicao>) => void;
  removerItem: (chave: string) => void;
  definirAlimento: (food: Food) => void;
  definirTipo: (t: TipoRefeicao) => void;
  limparAnalise: () => void;
  setAlvoBusca: (i: number | null) => void;
  setPaywallPendente: (v: boolean) => void;
};

let seq = 0;

export const useApp = create<Estado>((set, get) => ({
  analise: null,
  removidos: [],
  alvoBusca: null,
  paywallPendente: false,
  iniciarAnalise: (a, tipo, data) =>
    set({
      removidos: [],
      analise: {
        ...a,
        tipo,
        data,
        itens: a.itens.map((i) => ({
          chave: `i${++seq}`,
          nome_ia: i.nome_ia,
          confianca: i.confianca,
          status: i.status,
          gramas: i.gramas,
          gramas_ia: i.gramas,
          food: i.food,
          food_id_sugerido: i.food?.id ?? null,
          candidatos: i.candidatos,
        })),
      },
    }),
  atualizarItem: (chave, m) => {
    const a = get().analise;
    if (!a) return;
    set({ analise: { ...a, itens: a.itens.map((i) => (i.chave === chave ? { ...i, ...m } : i)) } });
  },
  removerItem: (chave) => {
    const a = get().analise;
    if (!a) return;
    const item = a.itens.find((i) => i.chave === chave);
    set({
      analise: { ...a, itens: a.itens.filter((i) => i.chave !== chave) },
      removidos: item && item.nome_ia ? [...get().removidos, item] : get().removidos,
    });
  },
  definirAlimento: (food) => {
    const { analise: a, alvoBusca } = get();
    if (!a || alvoBusca == null) return;
    if (alvoBusca >= 0 && a.itens[alvoBusca]) {
      const itens = [...a.itens];
      itens[alvoBusca] = { ...itens[alvoBusca], food, status: 'ok' };
      set({ analise: { ...a, itens }, alvoBusca: null });
    } else {
      const novo: ItemEmEdicao = {
        chave: `i${++seq}`,
        nome_ia: '',
        confianca: 1,
        status: 'ok',
        gramas: 100,
        gramas_ia: 100,
        food,
        food_id_sugerido: null,
        candidatos: [],
      };
      set({ analise: { ...a, itens: [...a.itens, novo] }, alvoBusca: null });
    }
  },
  definirTipo: (tipo) => {
    const a = get().analise;
    if (a) set({ analise: { ...a, tipo } });
  },
  limparAnalise: () => set({ analise: null, removidos: [], alvoBusca: null }),
  setAlvoBusca: (alvoBusca) => set({ alvoBusca }),
  setPaywallPendente: (paywallPendente) => set({ paywallPendente }),
}));
