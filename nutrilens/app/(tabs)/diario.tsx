import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MealSection } from '@/components/MealCard';
import { Cartao, cores } from '@/components/ui';
import { TIPOS_REFEICAO } from '@/lib/constants';
import { dataISO, DIAS_CURTOS, MESES_LONGOS, rotuloDia } from '@/lib/dates';
import { fmt, somar } from '@/lib/nutrition';
import { useKcalPorDia, useMetaVigente, useRefeicoesDia } from '@/lib/queries';

export default function Diario() {
  const ins = useSafeAreaInsets();
  const hoje = dataISO();
  const [selecionado, setSelecionado] = useState(hoje);
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return { ano: d.getFullYear(), mes: d.getMonth() };
  });

  const inicio = dataISO(new Date(mes.ano, mes.mes, 1));
  const fim = dataISO(new Date(mes.ano, mes.mes + 1, 0));
  const kcalDias = useKcalPorDia(inicio, fim);
  const meta = useMetaVigente(selecionado);
  const refeicoes = useRefeicoesDia(selecionado);
  const tot = somar((refeicoes.data ?? []).flatMap((m) => m.meal_items));

  const celulas = useMemo(() => {
    const primeiroDiaSemana = new Date(mes.ano, mes.mes, 1).getDay();
    const dias = new Date(mes.ano, mes.mes + 1, 0).getDate();
    return [
      ...Array<null>(primeiroDiaSemana).fill(null),
      ...Array.from({ length: dias }, (_, i) => dataISO(new Date(mes.ano, mes.mes, i + 1))),
    ];
  }, [mes]);

  const mudarMes = (d: number) =>
    setMes(({ ano, mes: m }) => {
      const nd = new Date(ano, m + d, 1);
      return { ano: nd.getFullYear(), mes: nd.getMonth() };
    });

  const metaKcal = meta.data?.kcal;

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ padding: 16, paddingTop: ins.top + 12, paddingBottom: 32 }}
    >
      <Text className="mb-4 text-2xl font-bold text-ink">Diário</Text>

      <Cartao>
        <View className="mb-3 flex-row items-center justify-between">
          <Pressable onPress={() => mudarMes(-1)} accessibilityLabel="Mês anterior" className="p-1" hitSlop={8}>
            <Ionicons name="chevron-back" size={22} color={cores.ink} />
          </Pressable>
          <Text className="text-base font-semibold text-ink">
            {MESES_LONGOS[mes.mes]} {mes.ano}
          </Text>
          <Pressable onPress={() => mudarMes(1)} accessibilityLabel="Próximo mês" className="p-1" hitSlop={8}>
            <Ionicons name="chevron-forward" size={22} color={cores.ink} />
          </Pressable>
        </View>
        <View className="flex-row">
          {DIAS_CURTOS.map((d, i) => (
            <Text key={i} className="flex-1 text-center text-xs font-medium text-ink-faint">
              {d}
            </Text>
          ))}
        </View>
        <View className="mt-1 flex-row flex-wrap">
          {celulas.map((d, i) => {
            if (!d) return <View key={`v${i}`} style={{ width: `${100 / 7}%` }} className="h-11" />;
            const kcal = kcalDias.data?.[d] ?? 0;
            const ativo = d === selecionado;
            const futuro = d > hoje;
            return (
              <Pressable
                key={d}
                disabled={futuro}
                onPress={() => setSelecionado(d)}
                style={{ width: `${100 / 7}%` }}
                className="h-11 items-center justify-center"
                accessibilityLabel={`${rotuloDia(d)}${kcal ? `, ${fmt(kcal)} kcal` : ''}`}
                accessibilityState={{ selected: ativo }}
              >
                <View className={`h-8 w-8 items-center justify-center rounded-full ${ativo ? 'bg-brand-500' : ''}`}>
                  <Text
                    className={`text-sm ${ativo ? 'font-bold text-white' : futuro ? 'text-slate-300' : d === hoje ? 'font-bold text-brand-600' : 'text-ink'}`}
                  >
                    {Number(d.slice(8))}
                  </Text>
                </View>
                {kcal > 0 && !ativo ? (
                  <View
                    className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                      metaKcal && Math.abs(kcal - metaKcal) / metaKcal <= 0.1 ? 'bg-brand-500' : 'bg-amber-400'
                    }`}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Text className="mt-2 text-xs text-ink-faint">
          Verde: dentro de 10% da meta · Amarelo: fora da meta
        </Text>
      </Cartao>

      <View className="mb-2 mt-2 flex-row items-baseline justify-between">
        <Text className="text-lg font-semibold capitalize text-ink">{rotuloDia(selecionado)}</Text>
        <Text className="text-sm text-ink-muted">
          <Text className="font-semibold text-ink">{fmt(tot.kcal)}</Text>
          {metaKcal ? ` / ${fmt(metaKcal)}` : ''} kcal
        </Text>
      </View>

      {TIPOS_REFEICAO.map(({ tipo }) => (
        <MealSection
          key={tipo}
          tipo={tipo}
          refeicoes={(refeicoes.data ?? []).filter((r) => r.tipo === tipo)}
          onAdicionar={() => router.push({ pathname: '/busca', params: { tipo, data: selecionado } })}
          onAbrir={(r) => router.push({ pathname: '/refeicao/[id]', params: { id: r.id } })}
        />
      ))}
    </ScrollView>
  );
}
