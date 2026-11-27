import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { Botao, Cartao, cores, type NomeIcone, Tela, Titulo } from '@/components/ui';
import { WeightChart } from '@/components/WeightChart';
import { sair } from '@/lib/auth';
import { AVISO_SAUDE, NIVEIS_ATIVIDADE, OBJETIVOS } from '@/lib/constants';
import { env } from '@/lib/env';
import { fmt } from '@/lib/nutrition';
import { usePremium } from '@/lib/plano';
import { sairDasCompras } from '@/lib/purchases';
import { useMetaVigente, usePesos, useProfile, useUsoFotosHoje } from '@/lib/queries';
import { mensagemDeErro, supabase } from '@/lib/supabase';

const LIMITE_FOTOS_GRATIS = 3;

function confirmar(titulo: string, msg: string, ok: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${msg}`));
  return new Promise((res) =>
    Alert.alert(titulo, msg, [
      { text: 'Cancelar', style: 'cancel', onPress: () => res(false) },
      { text: ok, style: 'destructive', onPress: () => res(true) },
    ]),
  );
}

export default function Perfil() {
  const qc = useQueryClient();
  const perfil = useProfile();
  const meta = useMetaVigente();
  const pesos = usePesos();
  const usoFotos = useUsoFotosHoje();
  const premium = usePremium();
  const [apagando, setApagando] = useState(false);

  const p = perfil.data;
  const m = meta.data;
  const ultimoPeso = pesos.data?.[0];

  async function deslogar() {
    await sairDasCompras();
    await sair();
    qc.clear();
  }

  async function refazerQuestionario() {
    const ok = await confirmar(
      'Refazer o questionário?',
      'Você revê suas respostas (já preenchidas) e sua meta é recalculada no final. Seu diário não muda.',
      'Refazer',
    );
    if (!ok || !p) return;
    const { error } = await supabase.from('profiles').update({ onboarding_completo: false }).eq('id', p.id);
    if (error) Alert.alert('Erro', mensagemDeErro(error));
    else qc.invalidateQueries({ queryKey: ['profile'] });
  }

  async function apagarConta() {
    const ok = await confirmar(
      'Apagar conta?',
      'Isso apaga para sempre seu perfil, refeições, fotos, pesos e metas. Não dá para desfazer.',
      'Apagar tudo',
    );
    if (!ok) return;
    setApagando(true);
    try {
      const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
      if (error) throw error;
      await deslogar();
    } catch (e) {
      Alert.alert('Não foi possível apagar', mensagemDeErro(e));
      setApagando(false);
    }
  }

  return (
    <Tela>
      <Titulo>Perfil</Titulo>

      <Cartao>
        <View className="flex-row items-center">
          <View className="mr-3 h-14 w-14 items-center justify-center rounded-full bg-brand-100">
            <Text className="text-2xl font-bold text-brand-700">{(p?.nome ?? '?').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-lg font-semibold text-ink">{p?.nome ?? 'Sem nome'}</Text>
            <Text className="text-sm text-ink-muted">
              {[
                OBJETIVOS.find((o) => o.valor === p?.objetivo)?.rotulo,
                NIVEIS_ATIVIDADE.find((n) => n.valor === p?.nivel_atividade)?.rotulo,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <View className={`rounded-full px-3 py-1 ${premium ? 'bg-amber-100' : 'bg-slate-100'}`}>
            <Text className={`text-xs font-bold ${premium ? 'text-amber-700' : 'text-ink-muted'}`}>
              {!env.paywallAtivo ? 'GRÁTIS' : premium ? 'PREMIUM' : 'GRÁTIS'}
            </Text>
          </View>
        </View>
        {p?.restricoes.length ? (
          <Text className="mt-3 text-sm text-ink-muted">Restrições: {p.restricoes.join(', ')}</Text>
        ) : null}
      </Cartao>

      <Cartao>
        <Cabeca titulo="Metas diárias" acao="Editar" onPress={() => router.push('/metas')} />
        {m ? (
          <View className="flex-row flex-wrap">
            <Item rotulo="Calorias" valor={`${fmt(m.kcal)} kcal`} />
            <Item rotulo="Proteína" valor={`${m.proteina_g} g`} />
            <Item rotulo="Carboidrato" valor={`${m.carbo_g} g`} />
            <Item rotulo="Gordura" valor={`${m.gordura_g} g`} />
            <Item rotulo="Água" valor={`${fmt(m.agua_ml / 1000, 1)} L`} />
            {m.peso_meta_kg ? <Item rotulo="Peso desejado" valor={`${fmt(m.peso_meta_kg, 1)} kg`} /> : null}
          </View>
        ) : (
          <Text className="text-ink-muted">Nenhuma meta definida.</Text>
        )}
      </Cartao>

      <Cartao>
        <Cabeca titulo="Peso e medidas" acao="Registrar" onPress={() => router.push('/peso')} />
        {ultimoPeso ? (
          <Text className="mb-2 text-3xl font-bold text-ink">
            {fmt(ultimoPeso.peso_kg, 1)} <Text className="text-base font-normal text-ink-muted">kg</Text>
          </Text>
        ) : null}
        <Pressable onPress={() => router.push('/peso')}>
          <WeightChart pesos={pesos.data ?? []} meta={m?.peso_meta_kg} altura={120} />
        </Pressable>
      </Cartao>

      {env.paywallAtivo ? (
        <Cartao>
          <Cabeca titulo="Assinatura" />
          {premium ? (
            <Text className="text-ink">Você é Premium. Fotos ilimitadas liberadas.</Text>
          ) : (
            <>
              <Text className="mb-3 text-ink-muted">
                Fotos analisadas hoje: {usoFotos.data ?? 0} de {LIMITE_FOTOS_GRATIS}
              </Text>
              <Botao titulo="Conhecer o Premium" icone="star" onPress={() => router.push('/paywall')} />
            </>
          )}
        </Cartao>
      ) : (
        <Cartao>
          <Cabeca titulo="Plano" />
          <Text className="text-ink-muted">Todas as funções estão liberadas. Fotos analisadas hoje: {usoFotos.data ?? 0}.</Text>
        </Cartao>
      )}

      <Cartao className="bg-amber-50">
        <Text className="text-sm leading-5 text-amber-900">{AVISO_SAUDE}</Text>
      </Cartao>

      <Linha icone="water-outline" rotulo="Lembrete de água" onPress={() => router.push('/lembretes')} />
      <Linha icone="clipboard-outline" rotulo="Refazer questionário" onPress={refazerQuestionario} />
      <Linha icone="log-out-outline" rotulo="Sair" onPress={deslogar} />
      <Linha icone="trash-outline" rotulo={apagando ? 'Apagando…' : 'Apagar conta e dados'} perigo onPress={apagarConta} />
    </Tela>
  );
}

function Cabeca({ titulo, acao, onPress }: { titulo: string; acao?: string; onPress?: () => void }) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-base font-semibold text-ink">{titulo}</Text>
      {acao ? (
        <Pressable onPress={onPress} hitSlop={8}>
          <Text className="font-semibold text-brand-600">{acao}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Item({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="mb-3 w-1/2">
      <Text className="text-xs text-ink-muted">{rotulo}</Text>
      <Text className="text-base font-semibold text-ink">{valor}</Text>
    </View>
  );
}

function Linha({ icone, rotulo, onPress, perigo }: { icone: NomeIcone; rotulo: string; onPress: () => void; perigo?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="mb-2 flex-row items-center rounded-2xl bg-white p-4 active:bg-slate-50"
    >
      <Ionicons name={icone} size={22} color={perigo ? cores.perigo : cores.ink} />
      <Text className={`ml-3 text-base font-medium ${perigo ? 'text-red-600' : 'text-ink'}`}>{rotulo}</Text>
    </Pressable>
  );
}
