import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { fmt } from '@/lib/nutrition';

import { cores } from './ui';

/** Anel de calorias restantes (consumido vs meta). */
export function KcalRing({ consumido, meta, tamanho = 180 }: { consumido: number; meta: number; tamanho?: number }) {
  const espessura = 14;
  const r = (tamanho - espessura) / 2;
  const c = 2 * Math.PI * r;
  const prog = meta > 0 ? Math.min(consumido / meta, 1) : 0;
  const restante = Math.round(meta - consumido);
  const passou = restante < 0;

  return (
    <View
      style={{ width: tamanho, height: tamanho }}
      className="items-center justify-center"
      accessibilityLabel={
        passou
          ? `${fmt(-restante)} quilocalorias acima da meta`
          : `${fmt(restante)} quilocalorias restantes de ${fmt(meta)}`
      }
    >
      <Svg width={tamanho} height={tamanho} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={tamanho / 2} cy={tamanho / 2} r={r} stroke={cores.linha} strokeWidth={espessura} fill="none" />
        <Circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={r}
          stroke={passou ? cores.gord : cores.brand}
          strokeWidth={espessura}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - prog)}
        />
      </Svg>
      <Text className={`text-4xl font-bold ${passou ? 'text-pink-600' : 'text-ink'}`}>{fmt(Math.abs(restante))}</Text>
      <Text className="text-sm text-ink-muted">{passou ? 'kcal acima' : 'kcal restantes'}</Text>
    </View>
  );
}
