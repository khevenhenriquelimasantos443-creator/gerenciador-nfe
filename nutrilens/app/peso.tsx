import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Botao, Cabecalho, Campo, Carregando, Cartao, cores, ErroTela, Tela, Vazio } from '@/components/ui';
import { WeightChart } from '@/components/WeightChart';
import { dataISO, rotuloDia } from '@/lib/dates';
import { fmt } from '@/lib/nutrition';
import { useApagarPeso, useMetaVigente, usePesos, useRegistrarPeso } from '@/lib/queries';
import { mensagemDeErro } from '@/lib/supabase';
import type { WeightLog } from '@/lib/types';

const num = (s: string) => (s.trim() ? Number(s.replace(',', '.')) : null);

export default function Peso() {
  const pesos = usePesos();
  // Espera o histórico para preencher o peso de hoje, se já houver
  if (!pesos.isSuccess) {
    return (
      <Tela>
        <Cabecalho titulo="Peso e medidas" onVoltar={() => router.back()} />
        {pesos.isError ? <ErroTela erro={mensagemDeErro(pesos.error)} tentarDeNovo={pesos.refetch} /> : <Carregando />}
      </Tela>
    );
  }
  return <FormPeso lista={pesos.data} />;
}

function FormPeso({ lista }: { lista: WeightLog[] }) {
  const meta = useMetaVigente();
  const registrar = useRegistrarPeso();
  const apagar = useApagarPeso();
  const hoje = dataISO();
  const deHoje = lista.find((p) => p.data === hoje);

  const [peso, setPeso] = useState(deHoje ? String(deHoje.peso_kg).replace('.', ',') : '');
  const [cintura, setCintura] = useState('');
  const [gordura, setGordura] = useState('');

  const p = num(peso);
  const c = num(cintura);
  const g = num(gordura);
  const erro =
    (p != null && (p < 20 || p > 400) && 'Peso inválido.') ||
    (c != null && (c < 30 || c > 250) && 'Cintura inválida.') ||
    (g != null && (g < 2 || g > 70) && '% de gordura inválido.') ||
    null;

  const anterior = lista.find((x) => x.data < hoje);
  const variacao = p != null && anterior ? p - anterior.peso_kg : null;

  function salvar() {
    if (p == null) return;
    registrar.mutate(
      { data: hoje, peso_kg: p, cintura_cm: c, gordura_pct: g },
      {
        onSuccess: () => {
          setCintura('');
          setGordura('');
        },
        onError: (e) => Alert.alert('Erro', mensagemDeErro(e)),
      },
    );
  }

  return (
    <Tela>
      <Cabecalho titulo="Peso e medidas" onVoltar={() => router.back()} />

      <Cartao>
        <WeightChart pesos={lista} meta={meta.data?.peso_meta_kg} />
      </Cartao>

      <Cartao>
        <Text className="mb-3 text-base font-semibold text-ink">Registro de hoje</Text>
        <Campo rotulo="Peso" value={peso} onChangeText={setPeso} keyboardType="decimal-pad" placeholder="70,5" sufixo="kg" />
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Campo rotulo="Cintura (opcional)" value={cintura} onChangeText={setCintura} keyboardType="decimal-pad" sufixo="cm" />
          </View>
          <View className="flex-1">
            <Campo rotulo="% gordura (opcional)" value={gordura} onChangeText={setGordura} keyboardType="decimal-pad" sufixo="%" />
          </View>
        </View>
        {erro ? <Text className="mb-2 text-sm text-red-600">{erro}</Text> : null}
        {variacao != null && !erro ? (
          <Text className="mb-3 text-sm text-ink-muted">
            {variacao === 0
              ? 'Mesmo peso da última pesagem.'
              : `${variacao > 0 ? '+' : '−'}${fmt(Math.abs(variacao), 1)} kg desde ${rotuloDia(anterior!.data).toLowerCase()}`}
          </Text>
        ) : null}
        <Botao
          titulo={deHoje ? 'Atualizar registro de hoje' : 'Salvar'}
          desabilitado={p == null || Boolean(erro)}
          carregando={registrar.isPending}
          onPress={salvar}
        />
      </Cartao>

      <Text className="mb-2 mt-2 text-base font-semibold text-ink">Histórico</Text>
      {lista.length === 0 ? <Vazio icone="scale-outline" titulo="Nenhuma pesagem ainda" /> : null}
      {lista.map((x) => (
        <View key={x.id} className="mb-2 flex-row items-center rounded-xl bg-white px-4 py-3">
          <View className="flex-1">
            <Text className="text-base font-semibold text-ink">{fmt(x.peso_kg, 1)} kg</Text>
            <Text className="text-xs text-ink-muted">
              {[
                rotuloDia(x.data),
                x.cintura_cm ? `cintura ${fmt(x.cintura_cm, 1)} cm` : null,
                x.gordura_pct ? `${fmt(x.gordura_pct, 1)}% gordura` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Pressable onPress={() => apagar.mutate(x.id)} accessibilityLabel="Apagar pesagem" hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={cores.faint} />
          </Pressable>
        </View>
      ))}
    </Tela>
  );
}
