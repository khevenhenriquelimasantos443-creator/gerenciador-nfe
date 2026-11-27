import { useState } from 'react';
import { type LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { dataCurta } from '@/lib/dates';
import { fmt } from '@/lib/nutrition';
import type { WeightLog } from '@/lib/types';

import { cores } from './ui';

/** Gráfico de linha simples da evolução do peso (mais antigo → mais recente). */
export function WeightChart({ pesos, meta, altura = 180 }: { pesos: WeightLog[]; meta?: number | null; altura?: number }) {
  const [largura, setLargura] = useState(0);
  const pontos = [...pesos].sort((a, b) => a.data.localeCompare(b.data)).slice(-30);

  if (pontos.length < 2) {
    return (
      <View className="h-24 items-center justify-center">
        <Text className="text-sm text-ink-muted">Registre pelo menos 2 pesagens para ver o gráfico.</Text>
      </View>
    );
  }

  const valores = pontos.map((p) => p.peso_kg).concat(meta ? [meta] : []);
  const min = Math.floor(Math.min(...valores) - 1);
  const max = Math.ceil(Math.max(...valores) + 1);
  const padX = 8;
  const padTopo = 12;
  const padBase = 22;
  const x = (i: number) => padX + (i / (pontos.length - 1)) * (largura - padX * 2);
  const y = (v: number) => padTopo + (1 - (v - min) / (max - min)) * (altura - padTopo - padBase);
  const ultimo = pontos.at(-1)!;

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}
      style={{ height: altura }}
      accessibilityLabel={`Gráfico de peso: de ${fmt(pontos[0].peso_kg, 1)} para ${fmt(ultimo.peso_kg, 1)} quilos`}
    >
      {largura > 0 ? (
        <Svg width={largura} height={altura}>
          {meta ? (
            <>
              <Line x1={padX} x2={largura - padX} y1={y(meta)} y2={y(meta)} stroke={cores.brand} strokeDasharray="4 4" strokeWidth={1} />
              <SvgText x={largura - padX} y={y(meta) - 4} fontSize={10} fill={cores.brand} textAnchor="end">
                meta {fmt(meta, 1)} kg
              </SvgText>
            </>
          ) : null}
          <Polyline
            points={pontos.map((p, i) => `${x(i)},${y(p.peso_kg)}`).join(' ')}
            fill="none"
            stroke={cores.prot}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {pontos.map((p, i) => (
            <Circle key={p.id} cx={x(i)} cy={y(p.peso_kg)} r={i === pontos.length - 1 ? 4.5 : 2.5} fill={cores.prot} />
          ))}
          <SvgText x={padX} y={altura - 6} fontSize={10} fill={cores.muted}>
            {dataCurta(pontos[0].data)}
          </SvgText>
          <SvgText x={largura - padX} y={altura - 6} fontSize={10} fill={cores.muted} textAnchor="end">
            {dataCurta(ultimo.data)}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}
