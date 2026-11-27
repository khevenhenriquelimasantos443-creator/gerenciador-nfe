import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { fmt } from '@/lib/nutrition';
import type { Food } from '@/lib/types';

import { cores, NotaBadge } from './ui';

export function FoodRow({ food, onPress, direita }: { food: Food; onPress: () => void; direita?: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center border-b border-slate-100 bg-white px-4 py-3 active:bg-slate-50"
    >
      <View className="mr-3 flex-1">
        <Text className="text-base text-ink" numberOfLines={2}>
          {food.nome}
        </Text>
        <Text className="mt-0.5 text-xs text-ink-muted" numberOfLines={1}>
          {[food.marca, `${fmt(food.kcal_100g)} kcal / 100 g`, food.fonte === 'usuario' ? 'meu alimento' : food.fonte]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <NotaBadge nota={food.nota} />
      {direita ?? <Ionicons name="chevron-forward" size={18} color={cores.faint} style={{ marginLeft: 8 }} />}
    </Pressable>
  );
}
