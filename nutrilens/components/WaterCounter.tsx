import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { aguaEsperadaAte } from '@/lib/agua';
import { COPO_ML } from '@/lib/constants';
import { dataISO } from '@/lib/dates';
import { hhmm } from '@/lib/lembretes';
import { fmt } from '@/lib/nutrition';
import { useAgua, useProfile, useRegistrarAgua } from '@/lib/queries';

import { Cartao, cores } from './ui';

export function WaterCounter({ data, metaMl }: { data: string; metaMl: number }) {
  const agua = useAgua(data);
  const registrar = useRegistrarAgua(data);
  const total = agua.data?.total ?? 0;
  const copos = Math.ceil(metaMl / COPO_ML);
  const cheios = Math.floor(total / COPO_ML);
  const ultimo = agua.data?.registros.at(-1);
  const perfil = useProfile();
  const esperado =
    data === dataISO()
      ? aguaEsperadaAte(new Date(), hhmm(perfil.data?.acorda, '07:00'), hhmm(perfil.data?.dorme, '23:00'), metaMl)
      : 0;
  const atrasado = esperado - total >= COPO_ML;

  return (
    <Cartao>
      <View className="mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Ionicons name="water" size={20} color={cores.agua} />
          <Text className="ml-2 text-base font-semibold text-ink">Água</Text>
        </View>
        <Text className="text-sm text-ink-muted">
          <Text className="font-semibold text-ink">{fmt(total / 1000, 2)} L</Text> / {fmt(metaMl / 1000, 1)} L
        </Text>
      </View>
      <View className="flex-row flex-wrap">
        {Array.from({ length: Math.max(copos, cheios) }).map((_, i) => (
          <Ionicons
            key={i}
            name={i < cheios ? 'beer' : 'beer-outline'}
            size={26}
            color={i < cheios ? cores.agua : cores.linha}
            style={{ marginRight: 4, marginBottom: 4 }}
          />
        ))}
      </View>
      {atrasado ? (
        <Text className="mb-1 text-sm text-sky-700">
          💧 Até agora o ideal seria {fmt(esperado / 1000, 1)} L. Que tal um copo?
        </Text>
      ) : null}
      <View className="mt-2 flex-row">
        <Pressable
          onPress={() => ultimo && registrar.mutate({ tipo: 'remover', id: ultimo.id })}
          disabled={!ultimo || registrar.isPending}
          accessibilityLabel="Remover último copo"
          className={`mr-2 h-11 w-11 items-center justify-center rounded-xl bg-slate-100 ${!ultimo ? 'opacity-40' : ''}`}
        >
          <Ionicons name="remove" size={22} color={cores.ink} />
        </Pressable>
        <Pressable
          onPress={() => registrar.mutate({ tipo: 'adicionar' })}
          disabled={registrar.isPending}
          accessibilityLabel={`Adicionar copo de ${COPO_ML} mililitros`}
          className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-sky-50 active:bg-sky-100"
        >
          <Ionicons name="add" size={20} color={cores.agua} />
          <Text className="ml-1 font-semibold text-sky-600">1 copo ({COPO_ML} ml)</Text>
        </Pressable>
      </View>
    </Cartao>
  );
}
