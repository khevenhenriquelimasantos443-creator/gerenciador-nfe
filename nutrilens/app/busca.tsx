import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FoodRow } from '@/components/FoodRow';
import { cores, ErroTela, Vazio } from '@/components/ui';
import { ROTULO_REFEICAO } from '@/lib/constants';
import { dataISO, tipoPorHorario } from '@/lib/dates';
import { useBuscaAlimentos, useFavoritos, useRecentes } from '@/lib/queries';
import { useApp } from '@/lib/store';
import { mensagemDeErro } from '@/lib/supabase';
import type { Food, TipoRefeicao } from '@/lib/types';

type Aba = 'recentes' | 'favoritos';

export default function Busca() {
  const ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tipo?: TipoRefeicao; data?: string; modo?: 'resultado'; q?: string }>();
  const tipo = p.tipo ?? tipoPorHorario();
  const data = p.data ?? dataISO();
  const modoResultado = p.modo === 'resultado';

  const [texto, setTexto] = useState(p.q ?? '');
  const [termo, setTermo] = useState(p.q ?? '');
  const [aba, setAba] = useState<Aba>('recentes');

  // Espera o usuário parar de digitar antes de buscar
  useEffect(() => {
    const t = setTimeout(() => setTermo(texto), 300);
    return () => clearTimeout(t);
  }, [texto]);

  const busca = useBuscaAlimentos(termo);
  const recentes = useRecentes();
  const favoritos = useFavoritos();
  const buscando = termo.trim().length >= 2;

  function escolher(f: Food) {
    if (modoResultado) {
      useApp.getState().definirAlimento(f);
      router.back();
    } else {
      router.push({ pathname: '/alimento/[id]', params: { id: String(f.id), tipo, data } });
    }
  }

  const lista = buscando ? busca.data : aba === 'recentes' ? recentes.data : favoritos.data;
  const carregando = buscando ? busca.isFetching : aba === 'recentes' ? recentes.isPending : favoritos.isPending;
  const erro = buscando ? busca.error : null;

  return (
    <View className="flex-1 bg-surface" style={{ paddingTop: ins.top }}>
      <View className="bg-white px-4 pb-3 pt-2">
        <View className="mb-3 flex-row items-center">
          <Pressable onPress={() => router.back()} accessibilityLabel="Voltar" className="-ml-2 p-2">
            <Ionicons name="chevron-back" size={26} color={cores.ink} />
          </Pressable>
          <Text className="flex-1 text-lg font-semibold text-ink">
            {modoResultado ? 'Escolher alimento' : `Adicionar em ${ROTULO_REFEICAO[tipo]}`}
          </Text>
          {!modoResultado ? (
            <Pressable
              onPress={() => router.push({ pathname: '/barcode', params: { tipo, data } })}
              accessibilityLabel="Ler código de barras"
              className="p-2"
            >
              <Ionicons name="barcode-outline" size={26} color={cores.ink} />
            </Pressable>
          ) : null}
        </View>
        <View className="flex-row items-center rounded-xl bg-slate-100 px-3">
          <Ionicons name="search" size={18} color={cores.muted} />
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Arroz, feijão, pão francês…"
            placeholderTextColor={cores.faint}
            autoFocus={!p.q}
            autoCorrect={false}
            returnKeyType="search"
            className="ml-2 min-h-[46px] flex-1 text-base text-ink"
          />
          {texto ? (
            <Pressable onPress={() => setTexto('')} accessibilityLabel="Limpar busca" hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={cores.faint} />
            </Pressable>
          ) : null}
        </View>
        {!buscando ? (
          <View className="mt-3 flex-row">
            {(['recentes', 'favoritos'] as Aba[]).map((a) => (
              <Pressable
                key={a}
                onPress={() => setAba(a)}
                className={`mr-2 rounded-full px-4 py-1.5 ${aba === a ? 'bg-ink' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-medium ${aba === a ? 'text-white' : 'text-ink'}`}>
                  {a === 'recentes' ? 'Recentes' : 'Favoritos'}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {erro ? (
        <View className="p-4">
          <ErroTela erro={mensagemDeErro(erro)} tentarDeNovo={busca.refetch} />
        </View>
      ) : null}

      <FlatList
        data={lista ?? []}
        keyExtractor={(f) => String(f.id)}
        renderItem={({ item }) => <FoodRow food={item} onPress={() => escolher(item)} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: ins.bottom + 24 }}
        ListHeaderComponent={carregando ? <ActivityIndicator color={cores.brand} style={{ margin: 16 }} /> : undefined}
        ListEmptyComponent={
          carregando ? undefined : buscando ? (
            <Vazio icone="search-outline" titulo={`Nada encontrado para "${termo}"`} texto="Tente um nome mais simples, como “arroz” ou “frango”." />
          ) : aba === 'recentes' ? (
            <Vazio icone="time-outline" titulo="Nenhum alimento recente" texto="Os alimentos que você registrar aparecem aqui." />
          ) : (
            <Vazio icone="heart-outline" titulo="Nenhum favorito" texto="Toque no coração de um alimento para favoritar." />
          )
        }
      />
    </View>
  );
}
