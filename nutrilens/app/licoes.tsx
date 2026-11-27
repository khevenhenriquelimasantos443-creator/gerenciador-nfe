import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Botao, Cabecalho, Carregando, Cartao, cores, Tela } from '@/components/ui';
import { type Licao, licoesLiberadas, ordemDasLicoes } from '@/lib/licoes';
import { useProfile } from '@/lib/queries';
import { useLicoesLidas, useMarcarLicao } from '@/lib/queries-planos';

export default function Licoes() {
  const perfil = useProfile();
  const lidas = useLicoesLidas();
  const marcar = useMarcarLicao();
  const [aberta, setAberta] = useState<string | null>(null);

  if (perfil.isPending || lidas.isPending) return <Carregando />;

  const ordem = ordemDasLicoes(perfil.data?.dificuldades ?? []);
  const liberadas = licoesLiberadas(perfil.data?.created_at);
  const disponiveis = ordem.slice(0, liberadas);
  const lidasSet = lidas.data ?? new Set<string>();
  const deHoje = disponiveis.at(-1);
  const abertaId = aberta ?? (deHoje && !lidasSet.has(deHoje.id) ? deHoje.id : null);

  return (
    <Tela>
      <Cabecalho titulo="Lições diárias" onVoltar={() => router.back()} />
      <Text className="mb-1 text-base text-ink-muted">Uma lição nova por dia, de 1 minuto.</Text>
      <View className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <View
          className="h-2 rounded-full bg-brand-500"
          style={{ width: `${(ordem.filter((l) => lidasSet.has(l.id)).length / ordem.length) * 100}%` }}
        />
      </View>
      <Text className="mb-4 text-xs text-ink-faint">
        {ordem.filter((l) => lidasSet.has(l.id)).length} de {ordem.length} lidas
      </Text>

      {[...disponiveis].reverse().map((l, i) => (
        <CartaoLicao
          key={l.id}
          licao={l}
          hoje={i === 0}
          lida={lidasSet.has(l.id)}
          aberta={abertaId === l.id}
          onAbrir={() => setAberta(abertaId === l.id ? '' : l.id)}
          onMarcar={(lida) => marcar.mutate({ id: l.id, lida })}
        />
      ))}

      {ordem.slice(liberadas, liberadas + 3).map((l, i) => (
        <View key={l.id} className="mb-2 flex-row items-center rounded-2xl bg-white/60 p-4">
          <Ionicons name="lock-closed" size={18} color={cores.faint} />
          <Text className="ml-3 flex-1 text-base text-ink-faint">{l.titulo}</Text>
          <Text className="text-xs text-ink-faint">{i === 0 ? 'amanhã' : `em ${i + 1} dias`}</Text>
        </View>
      ))}
    </Tela>
  );
}

function CartaoLicao({
  licao,
  hoje,
  lida,
  aberta,
  onAbrir,
  onMarcar,
}: {
  licao: Licao;
  hoje: boolean;
  lida: boolean;
  aberta: boolean;
  onAbrir: () => void;
  onMarcar: (lida: boolean) => void;
}) {
  return (
    <Cartao className={hoje && !lida ? 'border-brand-500' : ''}>
      <Pressable onPress={onAbrir} accessibilityRole="button" className="flex-row items-center">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-brand-50">
          <Ionicons name={licao.icone as never} size={22} color={cores.brand} />
        </View>
        <View className="flex-1">
          {hoje ? <Text className="text-[10px] font-bold uppercase tracking-wide text-brand-600">Lição de hoje</Text> : null}
          <Text className="text-base font-semibold text-ink">{licao.titulo}</Text>
          <Text className="text-sm text-ink-muted">{licao.resumo}</Text>
        </View>
        <Ionicons
          name={lida ? 'checkmark-circle' : aberta ? 'chevron-up' : 'chevron-down'}
          size={22}
          color={lida ? cores.brand : cores.faint}
        />
      </Pressable>
      {aberta ? (
        <View className="mt-3">
          {licao.paragrafos.map((p, i) => (
            <Text key={i} className="mb-3 text-base leading-6 text-ink">
              {p}
            </Text>
          ))}
          <View className="mb-3 rounded-xl bg-brand-50 p-3">
            <Text className="text-xs font-bold uppercase tracking-wide text-brand-700">Desafio de hoje</Text>
            <Text className="mt-1 text-base text-ink">{licao.desafio}</Text>
          </View>
          <Botao
            titulo={lida ? 'Marcar como não lida' : 'Concluir lição'}
            variante={lida ? 'fantasma' : 'primario'}
            icone={lida ? undefined : 'checkmark'}
            onPress={() => onMarcar(!lida)}
          />
        </View>
      ) : null}
    </Cartao>
  );
}
