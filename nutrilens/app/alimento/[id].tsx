import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Botao, Cabecalho, Campo, Carregando, Cartao, Chip, cores, ErroTela, NotaBadge, Tela } from '@/components/ui';
import { TIPOS_REFEICAO } from '@/lib/constants';
import { dataISO, rotuloDia, tipoPorHorario } from '@/lib/dates';
import { fmt, valoresPorcao } from '@/lib/nutrition';
import { usePremium } from '@/lib/plano';
import { useAdicionarAlimento, useAlimento, useAlternarFavorito, useFavoritos } from '@/lib/queries';
import { mensagemDeErro } from '@/lib/supabase';
import type { OrigemRefeicao, TipoRefeicao } from '@/lib/types';

const DICAS: Record<string, string> = {
  A: 'Ótima escolha: boa densidade nutricional.',
  B: 'Boa escolha para o dia a dia.',
  C: 'Equilibre com vegetais ou uma fonte de proteína magra.',
  D: 'Consuma com moderação e em porções menores.',
  E: 'Melhor deixar para ocasiões especiais.',
};

export default function DetalheAlimento() {
  const p = useLocalSearchParams<{ id: string; tipo?: TipoRefeicao; data?: string; origem?: OrigemRefeicao }>();
  const id = Number(p.id);
  const alimento = useAlimento(id);
  const favoritos = useFavoritos();
  const alternarFav = useAlternarFavorito();
  const adicionar = useAdicionarAlimento();
  const premium = usePremium();

  const [tipo, setTipo] = useState<TipoRefeicao>(p.tipo || tipoPorHorario());
  const [porcao, setPorcao] = useState<number | 'g'>('g'); // id da porção ou gramas livres
  const [qtd, setQtd] = useState('1');
  const [gramasLivres, setGramasLivres] = useState('100');
  const data = p.data || dataISO();

  if (alimento.isPending) return <Carregando />;
  if (!alimento.data) {
    return (
      <Tela>
        <Cabecalho titulo="Alimento" onVoltar={() => router.back()} />
        <ErroTela erro={mensagemDeErro(alimento.error)} />
      </Tela>
    );
  }

  const { food, porcoes } = alimento.data;
  const favorito = Boolean(favoritos.data?.some((f) => f.id === food.id));
  const porcaoSel = porcoes.find((x) => x.id === porcao);
  const gramas = porcaoSel
    ? porcaoSel.gramas * (Number(qtd.replace(',', '.')) || 0)
    : Number(gramasLivres.replace(',', '.')) || 0;
  const v = valoresPorcao(food, gramas);

  function salvar() {
    adicionar.mutate(
      { data, tipo, origem: p.origem ?? 'manual', food_id: food.id, gramas: Math.round(gramas * 10) / 10 },
      {
        onSuccess: () => {
          router.dismissAll();
        },
        onError: (e) => Alert.alert('Não foi possível adicionar', mensagemDeErro(e)),
      },
    );
  }

  return (
    <Tela
      rodape={
        <Botao
          titulo={`Adicionar · ${fmt(v.kcal)} kcal`}
          desabilitado={gramas <= 0 || gramas > 5000}
          carregando={adicionar.isPending}
          onPress={salvar}
        />
      }
    >
      <Cabecalho
        titulo=""
        onVoltar={() => router.back()}
        direita={
          <Pressable
            onPress={() => alternarFav.mutate({ food_id: food.id, favorito })}
            accessibilityLabel={favorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            className="p-2"
          >
            <Ionicons name={favorito ? 'heart' : 'heart-outline'} size={24} color={favorito ? cores.gord : cores.ink} />
          </Pressable>
        }
      />
      <View className="mb-4 flex-row items-start">
        <View className="mr-3 flex-1">
          <Text className="text-2xl font-bold text-ink">{food.nome}</Text>
          <Text className="mt-1 text-sm text-ink-muted">
            {[food.marca, food.fonte === 'OFF' ? 'Open Food Facts' : food.fonte, food.categoria].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <NotaBadge nota={food.nota} grande />
      </View>

      {food.nota ? (
        <Cartao className="flex-row items-center">
          <Ionicons name="bulb-outline" size={20} color={cores.brand} />
          <Text className="ml-2 flex-1 text-sm text-ink">{DICAS[food.nota]}</Text>
        </Cartao>
      ) : null}

      <Text className="mb-2 mt-1 text-base font-semibold text-ink">Quantidade</Text>
      <View className="flex-row flex-wrap">
        {porcoes.map((x) => (
          <Chip key={x.id} rotulo={`${x.descricao} (${fmt(x.gramas)} g)`} ativo={porcao === x.id} onPress={() => setPorcao(x.id)} />
        ))}
        <Chip rotulo="Em gramas" ativo={porcao === 'g'} onPress={() => setPorcao('g')} />
      </View>
      {porcaoSel ? (
        <Campo rotulo="Quantas porções?" value={qtd} onChangeText={setQtd} keyboardType="decimal-pad" sufixo={`= ${fmt(gramas)} g`} />
      ) : (
        <Campo rotulo="Gramas" value={gramasLivres} onChangeText={setGramasLivres} keyboardType="decimal-pad" sufixo="g" />
      )}

      <Cartao>
        <Text className="text-3xl font-bold text-ink">{fmt(v.kcal)} kcal</Text>
        <View className="mt-3 flex-row">
          <Valor rotulo="Proteína" valor={v.prot} cor={cores.prot} />
          <Valor rotulo="Carboidrato" valor={v.carb} cor={cores.carb} />
          <Valor rotulo="Gordura" valor={v.gord} cor={cores.gord} />
        </View>
      </Cartao>

      <Cartao>
        <Text className="mb-2 text-base font-semibold text-ink">Por 100 g</Text>
        <Linha rotulo="Energia" valor={`${fmt(food.kcal_100g)} kcal`} />
        <Linha rotulo="Proteína" valor={`${fmt(food.prot, 1)} g`} />
        <Linha rotulo="Carboidrato" valor={`${fmt(food.carb, 1)} g`} />
        <Linha rotulo="Gordura" valor={`${fmt(food.gord, 1)} g`} />
        {premium ? (
          <>
            <Linha rotulo="Fibra" valor={food.fibra == null ? '—' : `${fmt(food.fibra, 1)} g`} />
            <Linha rotulo="Açúcar" valor={food.acucar == null ? '—' : `${fmt(food.acucar, 1)} g`} />
            <Linha rotulo="Gordura saturada" valor={food.gord_sat == null ? '—' : `${fmt(food.gord_sat, 1)} g`} />
            <Linha rotulo="Sódio" valor={food.sodio == null ? '—' : `${fmt(food.sodio)} mg`} />
          </>
        ) : (
          <Pressable onPress={() => router.push('/paywall')} className="mt-2 flex-row items-center">
            <Ionicons name="lock-closed" size={14} color={cores.muted} />
            <Text className="ml-1 text-sm text-ink-muted">Fibras, açúcar e sódio no Premium</Text>
          </Pressable>
        )}
      </Cartao>

      <Text className="mb-2 text-base font-semibold text-ink">Adicionar em · {rotuloDia(data)}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TIPOS_REFEICAO.map((t) => (
          <Chip key={t.tipo} rotulo={t.rotulo} ativo={tipo === t.tipo} onPress={() => setTipo(t.tipo)} />
        ))}
      </ScrollView>
    </Tela>
  );
}

function Valor({ rotulo, valor, cor }: { rotulo: string; valor: number; cor: string }) {
  return (
    <View className="flex-1">
      <View className="mb-1 h-1.5 w-6 rounded-full" style={{ backgroundColor: cor }} />
      <Text className="text-lg font-semibold text-ink">{fmt(valor, 1)} g</Text>
      <Text className="text-xs text-ink-muted">{rotulo}</Text>
    </View>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-row justify-between border-b border-slate-50 py-1.5">
      <Text className="text-ink-muted">{rotulo}</Text>
      <Text className="font-medium text-ink">{valor}</Text>
    </View>
  );
}
