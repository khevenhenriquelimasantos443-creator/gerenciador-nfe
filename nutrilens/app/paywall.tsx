import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { Botao, cores, type NomeIcone, Tela } from '@/components/ui';
import { env } from '@/lib/env';
import { usePremium } from '@/lib/plano';
import { comprar, compraCancelada, comprasAtivas, pacotesDisponiveis, restaurarCompras } from '@/lib/purchases';
import { mensagemDeErro } from '@/lib/supabase';

const BENEFICIOS: { icone: NomeIcone; texto: string }[] = [
  { icone: 'camera', texto: 'Fotos dos pratos ilimitadas (grátis: 3 por dia)' },
  { icone: 'pulse', texto: 'Micronutrientes: fibras, açúcar, sódio e mais' },
  { icone: 'chatbubbles', texto: 'Assistente de IA e registro por voz (em breve)' },
  { icone: 'restaurant', texto: 'Receitas, plano alimentar e jejum (em breve)' },
  { icone: 'document-text', texto: 'Relatório em PDF para o nutricionista (em breve)' },
];

function rotuloPacote(p: PurchasesPackage) {
  switch (p.packageType) {
    case 'ANNUAL':
      return { titulo: 'Anual', detalhe: `${p.product.priceString}/ano`, destaque: 'Economize 50%' };
    case 'MONTHLY':
      return { titulo: 'Mensal', detalhe: `${p.product.priceString}/mês`, destaque: null };
    default:
      return { titulo: p.product.title, detalhe: p.product.priceString, destaque: null };
  }
}

export default function Paywall() {
  const qc = useQueryClient();
  const premium = usePremium();
  const ativas = comprasAtivas();
  const pacotes = useQuery({ queryKey: ['pacotes'], queryFn: pacotesDisponiveis, enabled: ativas });
  const [sel, setSel] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const lista = pacotes.data ?? [];
  const escolhido = lista.find((p) => p.identifier === sel) ?? lista.find((p) => p.packageType === 'ANNUAL') ?? lista[0];

  async function liberar() {
    // O webhook do RevenueCat atualiza profiles.plano em alguns segundos.
    for (let i = 0; i < 5; i++) {
      await qc.invalidateQueries({ queryKey: ['profile'] });
      if (qc.getQueriesData<{ plano: string }>({ queryKey: ['profile'] }).some(([, d]) => d?.plano === 'premium')) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
    Alert.alert('Bem-vindo ao Premium!', 'Tudo liberado.');
    router.back();
  }

  async function assinar() {
    if (!escolhido) return;
    setProcessando(true);
    try {
      if (await comprar(escolhido)) await liberar();
    } catch (e) {
      if (!compraCancelada(e)) Alert.alert('Compra não concluída', mensagemDeErro(e));
    } finally {
      setProcessando(false);
    }
  }

  async function restaurar() {
    setProcessando(true);
    try {
      if (await restaurarCompras()) await liberar();
      else Alert.alert('Nada para restaurar', 'Não encontramos assinatura ativa nesta conta da loja.');
    } catch (e) {
      Alert.alert('Erro', mensagemDeErro(e));
    } finally {
      setProcessando(false);
    }
  }

  return (
    <Tela>
      <Pressable onPress={() => router.back()} accessibilityLabel="Fechar" className="self-end p-2">
        <Ionicons name="close" size={26} color={cores.ink} />
      </Pressable>

      <View className="mb-6 items-center">
        <View className="mb-3 h-16 w-16 items-center justify-center rounded-3xl bg-amber-100">
          <Ionicons name="star" size={32} color="#D97706" />
        </View>
        <Text className="text-3xl font-bold text-ink">NutriLens Premium</Text>
        <Text className="mt-1 text-center text-base text-ink-muted">Registre tudo por foto, sem limite.</Text>
      </View>

      {BENEFICIOS.map((b) => (
        <View key={b.texto} className="mb-3 flex-row items-center">
          <Ionicons name={b.icone} size={20} color={cores.brand} />
          <Text className="ml-3 flex-1 text-base text-ink">{b.texto}</Text>
        </View>
      ))}

      <View className="mt-4">
        {!env.paywallAtivo ? (
          <View className="rounded-2xl bg-brand-50 p-4">
            <Text className="text-center text-base font-semibold text-brand-700">
              Por enquanto o NutriLens é gratuito: tudo que já existe está liberado.
            </Text>
          </View>
        ) : premium ? (
          <Text className="text-center text-base font-semibold text-brand-700">Você já é Premium. 🎉</Text>
        ) : !ativas ? (
          <Text className="text-center text-base text-ink-muted">
            A assinatura é feita pelo app no iPhone ou Android.
          </Text>
        ) : pacotes.isPending ? (
          <ActivityIndicator color={cores.brand} />
        ) : lista.length === 0 ? (
          <Text className="text-center text-ink-muted">
            Nenhum plano disponível agora. {pacotes.error ? mensagemDeErro(pacotes.error) : ''}
          </Text>
        ) : (
          <>
            {lista.map((p) => {
              const r = rotuloPacote(p);
              const ativo = escolhido?.identifier === p.identifier;
              return (
                <Pressable
                  key={p.identifier}
                  onPress={() => setSel(p.identifier)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: ativo }}
                  className={`mb-3 flex-row items-center rounded-2xl border-2 p-4 ${ativo ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white'}`}
                >
                  <View className="flex-1">
                    <Text className="text-lg font-semibold text-ink">{r.titulo}</Text>
                    <Text className="text-ink-muted">{r.detalhe}</Text>
                  </View>
                  {r.destaque ? (
                    <View className="rounded-full bg-amber-400 px-2 py-1">
                      <Text className="text-xs font-bold text-white">{r.destaque}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            <Botao titulo="Começar 7 dias grátis" carregando={processando} onPress={assinar} />
            <Text className="mt-2 text-center text-xs text-ink-faint">
              Depois do teste, cobrança automática pelo plano escolhido. Cancele quando quiser na loja de apps.
            </Text>
            <Pressable onPress={restaurar} className="mt-3 items-center p-2">
              <Text className="text-sm font-medium text-brand-600">Restaurar compras</Text>
            </Pressable>
          </>
        )}
      </View>

      <Botao titulo="Continuar no plano grátis" variante="fantasma" className="mt-4" onPress={() => router.back()} />
    </Tela>
  );
}
