import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { MacrosResumo } from '@/components/MacroBar';
import { PortionSlider } from '@/components/PortionSlider';
import { Botao, Cabecalho, Cartao, Chip, cores, NotaBadge, Tela, Vazio } from '@/components/ui';
import { AVISO_SAUDE, TIPOS_REFEICAO } from '@/lib/constants';
import { urlAssinadaFoto } from '@/lib/fotos';
import { fmt, somar, valoresPorcao } from '@/lib/nutrition';
import { useSalvarRefeicaoAnalisada } from '@/lib/queries';
import { type ItemEmEdicao, useApp } from '@/lib/store';
import { mensagemDeErro, supabase } from '@/lib/supabase';

export default function Resultado() {
  const analise = useApp((s) => s.analise);
  const { atualizarItem, removerItem, definirTipo, limparAnalise, setAlvoBusca } = useApp.getState();
  const salvar = useSalvarRefeicaoAnalisada();
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    if (analise?.foto_path) urlAssinadaFoto(analise.foto_path).then(setFoto);
  }, [analise?.foto_path]);

  const tot = useMemo(
    () => somar((analise?.itens ?? []).filter((i) => i.food).map((i) => valoresPorcao(i.food!, i.gramas))),
    [analise?.itens],
  );

  if (!analise) {
    return (
      <Tela>
        <Cabecalho titulo="Resultado" onVoltar={() => router.back()} />
        <Vazio icone="camera-outline" titulo="Nenhuma análise em andamento" />
      </Tela>
    );
  }

  const pendentes = analise.itens.filter((i) => !i.food);

  async function descartar() {
    const sair = () => {
      // Foto que não virou refeição não precisa ficar guardada
      supabase.storage.from('meal-photos').remove([analise!.foto_path]).catch(() => {});
      limparAnalise();
      router.back();
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Descartar esta análise?')) sair();
      return;
    }
    Alert.alert('Descartar análise?', 'A refeição não será registrada.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: sair },
    ]);
  }

  function buscar(indice: number) {
    setAlvoBusca(indice);
    router.push({ pathname: '/busca', params: { modo: 'resultado', q: indice >= 0 ? analise!.itens[indice].nome_ia : '' } });
  }

  function confirmar() {
    const a = analise!;
    salvar.mutate(
      {
        data: a.data,
        tipo: a.tipo,
        foto_path: a.foto_path,
        itens: a.itens.map((i) => ({
          food_id: i.food!.id,
          gramas: i.gramas,
          confianca_ia: i.nome_ia ? i.confianca : null,
          nome_ia: i.nome_ia || undefined,
          food_id_sugerido: i.food_id_sugerido,
          gramas_ia: i.gramas_ia,
        })),
        removidos: useApp.getState().removidos.map((r) => ({
          nome_ia: r.nome_ia,
          food_id_sugerido: r.food_id_sugerido,
          gramas_ia: r.gramas_ia,
        })),
      },
      {
        onSuccess: () => {
          limparAnalise();
          router.dismissAll();
          router.navigate('/');
        },
        onError: (e) => Alert.alert('Não foi possível salvar', mensagemDeErro(e)),
      },
    );
  }

  return (
    <Tela
      rodape={
        <>
          {pendentes.length ? (
            <Text className="mb-2 text-center text-sm text-amber-700">
              Escolha o alimento dos itens marcados para poder salvar.
            </Text>
          ) : null}
          <Botao
            titulo={`Salvar · ${fmt(tot.kcal)} kcal`}
            desabilitado={pendentes.length > 0 || analise.itens.length === 0}
            carregando={salvar.isPending}
            onPress={confirmar}
          />
        </>
      }
    >
      <Cabecalho titulo="Confira sua refeição" onVoltar={descartar} direita={<NotaBadge nota={analise.nota} grande />} />

      {foto ? (
        <Image source={{ uri: foto }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16, marginBottom: 12 }} contentFit="cover" />
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
        {TIPOS_REFEICAO.map((t) => (
          <Chip key={t.tipo} rotulo={t.rotulo} ativo={analise.tipo === t.tipo} onPress={() => definirTipo(t.tipo)} />
        ))}
      </ScrollView>

      <Cartao>
        <Text className="text-3xl font-bold text-ink">{fmt(tot.kcal)} kcal</Text>
        <MacrosResumo prot={tot.prot} carb={tot.carb} gord={tot.gord} />
        {analise.nota ? (
          <Text className="mt-1 text-xs text-ink-faint">Nota {analise.nota} estimada para as porções sugeridas.</Text>
        ) : null}
      </Cartao>

      {analise.itens.length === 0 ? (
        <Vazio icone="sad-outline" titulo="Não reconhecemos alimentos nesta foto" texto="Adicione os itens manualmente." />
      ) : null}

      {analise.itens.map((item, indice) => (
        <ItemCard
          key={item.chave}
          item={item}
          onGramas={(g) => atualizarItem(item.chave, { gramas: g })}
          onRemover={() => removerItem(item.chave)}
          onTrocar={() => buscar(indice)}
          onCandidato={(f) => atualizarItem(item.chave, { food: f, status: 'ok' })}
        />
      ))}

      <Botao titulo="Adicionar item" variante="secundario" icone="add" onPress={() => buscar(-1)} />
      <Text className="mt-4 text-center text-xs text-ink-faint">
        Valores calculados pela tabela TACO/TBCA a partir das porções estimadas. {AVISO_SAUDE}
      </Text>
    </Tela>
  );
}

function ItemCard({
  item,
  onGramas,
  onRemover,
  onTrocar,
  onCandidato,
}: {
  item: ItemEmEdicao;
  onGramas: (g: number) => void;
  onRemover: () => void;
  onTrocar: () => void;
  onCandidato: (f: NonNullable<ItemEmEdicao['food']>) => void;
}) {
  const v = item.food ? valoresPorcao(item.food, item.gramas) : null;
  const revisar = item.status === 'revisar' || !item.food;
  const outros = item.candidatos.filter((c) => c.id !== item.food?.id).slice(0, 3);

  return (
    <Cartao className={revisar ? 'border-amber-300' : ''}>
      <View className="flex-row items-start">
        <View className="mr-2 flex-1">
          {item.nome_ia ? (
            <Text className="text-xs uppercase tracking-wide text-ink-faint">
              IA viu: {item.nome_ia}
              {item.confianca ? ` · ${Math.round(item.confianca * 100)}%` : ''}
            </Text>
          ) : null}
          <Pressable onPress={onTrocar} className="flex-row items-center">
            <Text className={`text-base font-semibold ${item.food ? 'text-ink' : 'text-amber-700'}`}>
              {item.food ? item.food.nome : 'Escolher alimento'}
            </Text>
            <Ionicons name="pencil" size={14} color={cores.muted} style={{ marginLeft: 6 }} />
          </Pressable>
          {v ? (
            <Text className="text-sm text-ink-muted">
              {fmt(v.kcal)} kcal · <MacrosResumo prot={v.prot} carb={v.carb} gord={v.gord} />
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onRemover} accessibilityLabel="Remover item" hitSlop={8}>
          <Ionicons name="close-circle" size={22} color={cores.faint} />
        </Pressable>
      </View>

      {revisar ? (
        <View className="mt-2 rounded-lg bg-amber-50 px-3 py-2">
          <Text className="text-xs text-amber-800">
            {item.food ? 'Não temos certeza deste item. Confira o alimento.' : 'Não encontramos este item na tabela.'}
          </Text>
        </View>
      ) : null}

      {outros.length ? (
        <View className="mt-2 flex-row flex-wrap">
          {outros.map((c) => (
            <Pressable key={c.id} onPress={() => onCandidato(c)} className="mb-1 mr-1 rounded-full bg-slate-100 px-3 py-1">
              <Text className="text-xs text-ink" numberOfLines={1}>
                {c.nome}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="mt-2">
        <PortionSlider gramas={item.gramas} onChange={onGramas} max={Math.max(item.gramas_ia * 3, 300)} />
      </View>
    </Cartao>
  );
}
