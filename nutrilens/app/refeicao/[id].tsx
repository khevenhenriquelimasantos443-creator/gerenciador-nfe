import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { MacrosResumo } from '@/components/MacroBar';
import { PortionSlider } from '@/components/PortionSlider';
import { Botao, Cabecalho, Carregando, Cartao, cores, ErroTela, NotaBadge, Tela } from '@/components/ui';
import { ROTULO_REFEICAO } from '@/lib/constants';
import { dataISO, rotuloDia } from '@/lib/dates';
import { urlAssinadaFoto } from '@/lib/fotos';
import { fmt, somar } from '@/lib/nutrition';
import {
  useApagarRefeicao,
  useAtualizarItem,
  useDuplicarRefeicao,
  useRefeicao,
  useRemoverItem,
} from '@/lib/queries';
import { mensagemDeErro } from '@/lib/supabase';

function perguntar(titulo: string, msg: string, ok: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${msg}`));
  return new Promise((res) =>
    Alert.alert(titulo, msg, [
      { text: 'Cancelar', style: 'cancel', onPress: () => res(false) },
      { text: ok, style: 'destructive', onPress: () => res(true) },
    ]),
  );
}

export default function DetalheRefeicao() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const refeicao = useRefeicao(id);
  const atualizar = useAtualizarItem();
  const remover = useRemoverItem();
  const apagar = useApagarRefeicao();
  const duplicar = useDuplicarRefeicao();
  const [edicoes, setEdicoes] = useState<Record<number, number>>({});
  const [foto, setFoto] = useState<string | null>(null);

  const m = refeicao.data;
  useEffect(() => {
    if (m?.foto_url) urlAssinadaFoto(m.foto_url).then(setFoto);
  }, [m?.foto_url]);

  if (refeicao.isPending) return <Carregando />;
  if (!m) {
    return (
      <Tela>
        <Cabecalho titulo="Refeição" onVoltar={() => router.back()} />
        <ErroTela erro={refeicao.error ? mensagemDeErro(refeicao.error) : 'Refeição não encontrada.'} />
      </Tela>
    );
  }

  // Prévia das alterações: escala os valores já calculados pelo banco
  // (mesma proporção por grama; a gravação recalcula a partir de foods).
  const itens = m.meal_items.map((i) => {
    const g = edicoes[i.id] ?? i.gramas;
    const f = g / i.gramas;
    return { ...i, gramas: g, kcal: i.kcal * f, prot: i.prot * f, carb: i.carb * f, gord: i.gord * f };
  });
  const tot = somar(itens);
  const alterados = Object.entries(edicoes).filter(([iid, g]) => m.meal_items.find((i) => i.id === Number(iid))?.gramas !== g);

  async function salvar() {
    try {
      for (const [iid, gramas] of alterados) await atualizar.mutateAsync({ id: Number(iid), gramas });
      setEdicoes({});
    } catch (e) {
      Alert.alert('Erro', mensagemDeErro(e));
    }
  }

  async function removerItem(itemId: number, nome: string) {
    if (!(await perguntar('Remover item?', nome, 'Remover'))) return;
    remover.mutate(itemId, { onError: (e) => Alert.alert('Erro', mensagemDeErro(e)) });
  }

  async function apagarRefeicao() {
    if (!(await perguntar('Apagar refeição?', 'Todos os itens desta refeição serão apagados.', 'Apagar'))) return;
    apagar.mutate(m!, {
      onSuccess: () => router.back(),
      onError: (e) => Alert.alert('Erro', mensagemDeErro(e)),
    });
  }

  function duplicarParaHoje() {
    duplicar.mutate(
      { refeicao: m!, data: dataISO() },
      {
        onSuccess: () => {
          Alert.alert('Pronto', `Refeição copiada para hoje (${ROTULO_REFEICAO[m!.tipo]}).`);
          router.back();
        },
        onError: (e) => Alert.alert('Erro', mensagemDeErro(e)),
      },
    );
  }

  return (
    <Tela
      rodape={
        alterados.length ? (
          <Botao titulo="Salvar alterações" carregando={atualizar.isPending} onPress={salvar} />
        ) : undefined
      }
    >
      <Cabecalho
        titulo={`${ROTULO_REFEICAO[m.tipo]} · ${rotuloDia(m.data)}`}
        onVoltar={() => router.back()}
        direita={<NotaBadge nota={m.nota} grande />}
      />

      {foto ? (
        <Image source={{ uri: foto }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16, marginBottom: 12 }} contentFit="cover" />
      ) : null}

      <Cartao>
        <Text className="text-3xl font-bold text-ink">{fmt(tot.kcal)} kcal</Text>
        <MacrosResumo prot={tot.prot} carb={tot.carb} gord={tot.gord} />
      </Cartao>

      {itens.map((i) => (
        <Cartao key={i.id}>
          <View className="mb-2 flex-row items-start">
            <View className="mr-2 flex-1">
              <Text className="text-base font-medium text-ink">{i.nome}</Text>
              <Text className="text-sm text-ink-muted">
                {fmt(i.kcal)} kcal · <MacrosResumo prot={i.prot} carb={i.carb} gord={i.gord} />
              </Text>
            </View>
            <Pressable onPress={() => removerItem(i.id, i.nome)} accessibilityLabel={`Remover ${i.nome}`} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color={cores.perigo} />
            </Pressable>
          </View>
          <PortionSlider gramas={i.gramas} onChange={(g) => setEdicoes((e) => ({ ...e, [i.id]: g }))} />
        </Cartao>
      ))}

      <Botao
        titulo="Adicionar alimento"
        variante="secundario"
        icone="add"
        className="mb-3"
        onPress={() => router.push({ pathname: '/busca', params: { tipo: m.tipo, data: m.data } })}
      />
      <Botao titulo="Duplicar para hoje" variante="fantasma" icone="copy-outline" carregando={duplicar.isPending} onPress={duplicarParaHoje} />
      <Botao titulo="Apagar refeição" variante="perigo" icone="trash-outline" className="mt-2" carregando={apagar.isPending} onPress={apagarRefeicao} />
    </Tela>
  );
}
