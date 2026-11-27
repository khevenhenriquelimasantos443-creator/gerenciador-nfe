import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { ROTULO_REFEICAO, TIPOS_REFEICAO } from '@/lib/constants';
import { fmt, somar } from '@/lib/nutrition';
import type { Meal, TipoRefeicao } from '@/lib/types';

import { MacrosResumo } from './MacroBar';
import { Cartao, cores, NotaBadge } from './ui';

const ICONE_ORIGEM = { foto: 'camera', voz: 'mic', texto: 'chatbox', barcode: 'barcode', manual: 'search' } as const;

/** Bloco de um tipo de refeição no dia (pode ter várias refeições registradas). */
export function MealSection({
  tipo,
  refeicoes,
  onAdicionar,
  onAbrir,
}: {
  tipo: TipoRefeicao;
  refeicoes: Meal[];
  onAdicionar: () => void;
  onAbrir: (m: Meal) => void;
}) {
  const info = TIPOS_REFEICAO.find((t) => t.tipo === tipo)!;
  const itens = refeicoes.flatMap((m) => m.meal_items);
  const tot = somar(itens);

  return (
    <Cartao>
      <View className="flex-row items-center">
        <Ionicons name={info.icone as never} size={20} color={cores.brand} />
        <View className="ml-2 flex-1">
          <Text className="text-base font-semibold text-ink">{ROTULO_REFEICAO[tipo]}</Text>
          {itens.length ? <MacrosResumo prot={tot.prot} carb={tot.carb} gord={tot.gord} /> : null}
        </View>
        {itens.length ? <Text className="mr-3 text-base font-semibold text-ink">{fmt(tot.kcal)} kcal</Text> : null}
        <Pressable
          onPress={onAdicionar}
          accessibilityLabel={`Adicionar em ${ROTULO_REFEICAO[tipo]}`}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full bg-brand-50 active:bg-brand-100"
        >
          <Ionicons name="add" size={22} color={cores.brand} />
        </Pressable>
      </View>

      {refeicoes.map((m) => (
        <Pressable
          key={m.id}
          onPress={() => onAbrir(m)}
          accessibilityRole="button"
          className="mt-3 flex-row items-start rounded-xl bg-slate-50 p-3 active:bg-slate-100"
        >
          <Ionicons name={ICONE_ORIGEM[m.origem]} size={16} color={cores.muted} style={{ marginTop: 2 }} />
          <View className="ml-2 flex-1">
            {m.meal_items.length === 0 ? (
              <Text className="text-sm text-ink-muted">Sem itens</Text>
            ) : (
              m.meal_items.map((i) => (
                <Text key={i.id} className="text-sm text-ink" numberOfLines={1}>
                  {i.nome} <Text className="text-ink-faint">· {fmt(i.gramas)} g</Text>
                </Text>
              ))
            )}
          </View>
          <NotaBadge nota={m.nota} />
        </Pressable>
      ))}
    </Cartao>
  );
}
