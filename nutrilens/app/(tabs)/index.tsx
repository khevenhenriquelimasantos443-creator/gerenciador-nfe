import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KcalRing } from '@/components/KcalRing';
import { MacroBar } from '@/components/MacroBar';
import { MealSection } from '@/components/MealCard';
import { Botao, Cartao, cores, ErroTela } from '@/components/ui';
import { WaterCounter } from '@/components/WaterCounter';
import { TIPOS_REFEICAO } from '@/lib/constants';
import { dataISO, rotuloDia } from '@/lib/dates';
import { fmt, somar } from '@/lib/nutrition';
import { useMetaVigente, useProfile, useRefeicoesDia } from '@/lib/queries';
import { useApp } from '@/lib/store';
import { mensagemDeErro } from '@/lib/supabase';

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Hoje() {
  const ins = useSafeAreaInsets();
  const hoje = dataISO();
  const perfil = useProfile();
  const meta = useMetaVigente(hoje);
  const refeicoes = useRefeicoesDia(hoje);

  // Paywall no fim do onboarding (quando o paywall está ativo)
  useFocusEffect(
    useCallback(() => {
      if (useApp.getState().paywallPendente) {
        useApp.getState().setPaywallPendente(false);
        router.push('/paywall');
      }
    }, []),
  );

  const tot = useMemo(() => somar((refeicoes.data ?? []).flatMap((m) => m.meal_items)), [refeicoes.data]);
  const m = meta.data;
  const primeiroNome = perfil.data?.nome?.split(' ')[0];

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ padding: 16, paddingTop: ins.top + 12, paddingBottom: 32 }}
      refreshControl={
        <RefreshControl
          refreshing={refeicoes.isRefetching}
          onRefresh={() => {
            refeicoes.refetch();
            meta.refetch();
          }}
          tintColor={cores.brand}
        />
      }
    >
      <Text className="text-sm text-ink-muted">{rotuloDia(hoje)}</Text>
      <Text className="mb-4 text-2xl font-bold text-ink">
        {saudacao()}
        {primeiroNome ? `, ${primeiroNome}` : ''}!
      </Text>

      {refeicoes.error ? <ErroTela erro={mensagemDeErro(refeicoes.error)} tentarDeNovo={refeicoes.refetch} /> : null}

      {m ? (
        <Cartao className="items-center">
          <KcalRing consumido={tot.kcal} meta={m.kcal} />
          <View className="mt-3 w-full flex-row justify-around">
            <Resumo rotulo="Meta" valor={fmt(m.kcal)} />
            <Resumo rotulo="Consumido" valor={fmt(tot.kcal)} />
          </View>
          <View className="mt-4 w-full flex-row gap-4">
            <MacroBar rotulo="Proteína" valor={tot.prot} meta={m.proteina_g} cor={cores.prot} />
            <MacroBar rotulo="Carboidrato" valor={tot.carb} meta={m.carbo_g} cor={cores.carb} />
            <MacroBar rotulo="Gordura" valor={tot.gord} meta={m.gordura_g} cor={cores.gord} />
          </View>
        </Cartao>
      ) : meta.isSuccess ? (
        <Cartao>
          <Text className="mb-3 text-base text-ink">Você ainda não tem uma meta diária.</Text>
          <Botao titulo="Definir minha meta" onPress={() => router.push('/metas')} />
        </Cartao>
      ) : null}

      {TIPOS_REFEICAO.map(({ tipo }) => (
        <MealSection
          key={tipo}
          tipo={tipo}
          refeicoes={(refeicoes.data ?? []).filter((r) => r.tipo === tipo)}
          onAdicionar={() => router.push({ pathname: '/busca', params: { tipo, data: hoje } })}
          onAbrir={(r) => router.push({ pathname: '/refeicao/[id]', params: { id: r.id } })}
        />
      ))}

      <WaterCounter data={hoje} metaMl={m?.agua_ml ?? 2000} />
    </ScrollView>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="items-center">
      <Text className="text-lg font-semibold text-ink">{valor}</Text>
      <Text className="text-xs text-ink-muted">{rotulo}</Text>
    </View>
  );
}
