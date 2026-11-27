import { FunctionsHttpError } from '@supabase/supabase-js';
import { decode } from 'base64-arraybuffer';
import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { supabase } from './supabase';
import type { AnaliseRefeicao, Food } from './types';
import { normalizarFood } from './queries';

const LADO_MAX = 1024;

/** Pipeline, passo 1: reduz para no máximo 1024 px e JPEG ~80%. */
export async function comprimirFoto(uri: string, largura?: number, altura?: number): Promise<string> {
  let w = largura;
  let h = altura;
  if (!w || !h) {
    const ref = await ImageManipulator.manipulate(uri).renderAsync();
    w = ref.width;
    h = ref.height;
  }
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(w, h) > LADO_MAX) ctx.resize(w >= h ? { width: LADO_MAX } : { height: LADO_MAX });
  const img = await ctx.renderAsync();
  const r = await img.saveAsync({ compress: 0.8, format: SaveFormat.JPEG, base64: true });
  if (!r.base64) throw new Error('Não foi possível processar a foto.');
  return r.base64;
}

/** Envia para o bucket privado em {user_id}/{uuid}.jpg e devolve o caminho. */
export async function enviarFoto(userId: string, base64: string): Promise<string> {
  const caminho = `${userId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from('meal-photos')
    .upload(caminho, decode(base64), { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return caminho;
}

export class LimiteAtingido extends Error {
  constructor(public limite: number) {
    super(`Você usou as ${limite} análises por foto de hoje.`);
  }
}

/** Chama a Edge Function analyze-meal (a chave da IA fica só no servidor). */
export async function analisarFoto(caminho: string): Promise<AnaliseRefeicao> {
  const { data, error } = await supabase.functions.invoke('analyze-meal', { body: { foto_path: caminho } });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const corpo = await error.context.json().catch(() => null);
      if (error.context.status === 429) throw new LimiteAtingido(corpo?.limite ?? 3);
      throw new Error(corpo?.erro ?? 'Não foi possível analisar a foto.');
    }
    throw new Error('Sem conexão com o servidor. Tente de novo.');
  }
  const a = data as AnaliseRefeicao;
  return {
    ...a,
    itens: a.itens.map((i) => ({
      ...i,
      food: i.food ? normalizarFood(i.food as unknown as Record<string, unknown>) : null,
      candidatos: i.candidatos.map((c: Food) => normalizarFood(c as unknown as Record<string, unknown>)),
    })),
  };
}

export async function urlAssinadaFoto(caminho: string): Promise<string | null> {
  const { data } = await supabase.storage.from('meal-photos').createSignedUrl(caminho, 3600);
  return data?.signedUrl ?? null;
}
