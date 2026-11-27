import Slider from '@react-native-community/slider';
import { Pressable, Text, View } from 'react-native';

import { fmt } from '@/lib/nutrition';

import { cores } from './ui';

/** Ajuste de porção em gramas: slider + botões de -/+ 10 g. */
export function PortionSlider({
  gramas,
  onChange,
  max,
}: {
  gramas: number;
  onChange: (g: number) => void;
  max?: number;
}) {
  const limite = Math.max(max ?? Math.max(gramas * 2.5, 300), 50);
  const ajustar = (d: number) => onChange(Math.max(5, Math.min(limite, Math.round(gramas + d))));
  return (
    <View className="flex-row items-center">
      <Pressable
        onPress={() => ajustar(-10)}
        accessibilityLabel="Menos 10 gramas"
        className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
      >
        <Text className="text-lg font-semibold text-ink">−</Text>
      </Pressable>
      <Slider
        style={{ flex: 1, height: 40, marginHorizontal: 6 }}
        minimumValue={5}
        maximumValue={limite}
        step={5}
        value={gramas}
        onValueChange={(v) => onChange(Math.round(v))}
        minimumTrackTintColor={cores.brand}
        maximumTrackTintColor={cores.linha}
        thumbTintColor={cores.brand}
        accessibilityLabel="Quantidade em gramas"
      />
      <Pressable
        onPress={() => ajustar(10)}
        accessibilityLabel="Mais 10 gramas"
        className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
      >
        <Text className="text-lg font-semibold text-ink">+</Text>
      </Pressable>
      <Text className="ml-2 w-16 text-right text-base font-semibold text-ink">{fmt(gramas)} g</Text>
    </View>
  );
}
