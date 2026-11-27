import { Text, View } from 'react-native';

import { fmt } from '@/lib/nutrition';

export function MacroBar({ rotulo, valor, meta, cor }: { rotulo: string; valor: number; meta: number; cor: string }) {
  const pct = meta > 0 ? Math.min(valor / meta, 1) : 0;
  return (
    <View className="flex-1">
      <Text className="text-xs font-medium text-ink-muted">{rotulo}</Text>
      <View className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <View style={{ width: `${pct * 100}%`, backgroundColor: cor }} className="h-2 rounded-full" />
      </View>
      <Text className="mt-1 text-sm font-semibold text-ink">
        {fmt(valor)}
        <Text className="font-normal text-ink-faint"> / {fmt(meta)} g</Text>
      </Text>
    </View>
  );
}

/** Linha compacta "P 12 · C 30 · G 5" */
export function MacrosResumo({ prot, carb, gord }: { prot: number; carb: number; gord: number }) {
  return (
    <Text className="text-xs text-ink-muted">
      <Text className="text-blue-500">P</Text> {fmt(prot)}g · <Text className="text-amber-500">C</Text> {fmt(carb)}g ·{' '}
      <Text className="text-pink-500">G</Text> {fmt(gord)}g
    </Text>
  );
}
