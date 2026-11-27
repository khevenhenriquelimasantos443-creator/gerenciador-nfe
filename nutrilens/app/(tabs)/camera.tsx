import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao, type NomeIcone } from '@/components/ui';
import { useUserId } from '@/lib/auth';
import { ROTULO_REFEICAO, TIPOS_REFEICAO } from '@/lib/constants';
import { dataISO, tipoPorHorario } from '@/lib/dates';
import { env } from '@/lib/env';
import { analisarFoto, comprimirFoto, enviarFoto, LimiteAtingido } from '@/lib/fotos';
import { useApp } from '@/lib/store';
import { mensagemDeErro } from '@/lib/supabase';
import type { TipoRefeicao } from '@/lib/types';

export default function Camera() {
  const ins = useSafeAreaInsets();
  const focado = useIsFocused();
  const userId = useUserId();
  const qc = useQueryClient();
  const [permissao, pedirPermissao] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [tipo, setTipo] = useState<TipoRefeicao>(tipoPorHorario());
  const [etapa, setEtapa] = useState<string | null>(null);
  const iniciarAnalise = useApp((s) => s.iniciarAnalise);

  const fechar = () => (router.canGoBack() ? router.back() : router.navigate('/'));

  async function processar(uri: string, w?: number, h?: number) {
    try {
      setEtapa('Preparando a foto…');
      const base64 = await comprimirFoto(uri, w, h);
      setEtapa('Enviando…');
      const caminho = await enviarFoto(userId, base64);
      setEtapa('Identificando os alimentos…');
      const analise = await analisarFoto(caminho);
      qc.invalidateQueries({ queryKey: ['uso-ia'] });
      iniciarAnalise(analise, tipo, dataISO());
      router.push('/refeicao/resultado');
    } catch (e) {
      if (e instanceof LimiteAtingido) {
        Alert.alert(
          'Limite diário atingido',
          `${e.message} Você ainda pode registrar pela busca ou pelo código de barras.`,
          env.paywallAtivo
            ? [
                { text: 'Agora não', style: 'cancel' },
                { text: 'Ver Premium', onPress: () => router.push('/paywall') },
              ]
            : [{ text: 'OK' }],
        );
      } else {
        Alert.alert('Não deu certo', mensagemDeErro(e));
      }
    } finally {
      setEtapa(null);
    }
  }

  async function tirarFoto() {
    if (!camera.current || etapa) return;
    try {
      const foto = await camera.current.takePictureAsync({ quality: 0.9, skipProcessing: Platform.OS === 'android' });
      if (foto) await processar(foto.uri, foto.width, foto.height);
    } catch (e) {
      Alert.alert('Câmera', mensagemDeErro(e));
    }
  }

  async function daGaleria() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!r.canceled && r.assets[0]) await processar(r.assets[0].uri, r.assets[0].width, r.assets[0].height);
  }

  const proximoTipo = () => {
    const i = TIPOS_REFEICAO.findIndex((t) => t.tipo === tipo);
    setTipo(TIPOS_REFEICAO[(i + 1) % TIPOS_REFEICAO.length].tipo);
  };

  const atalhos: { icone: NomeIcone; rotulo: string; acao: () => void }[] = [
    { icone: 'images-outline', rotulo: 'Galeria', acao: daGaleria },
    { icone: 'barcode-outline', rotulo: 'Código', acao: () => router.push({ pathname: '/barcode', params: { tipo } }) },
    {
      icone: 'search-outline',
      rotulo: 'Buscar',
      acao: () => router.push({ pathname: '/busca', params: { tipo, data: dataISO() } }),
    },
  ];

  if (!permissao) return <View className="flex-1 bg-black" />;

  return (
    <View className="flex-1 bg-black">
      {permissao.granted && focado ? (
        <CameraView ref={camera} style={{ flex: 1 }} facing="back" />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          {!permissao.granted ? (
            <>
              <Ionicons name="camera-outline" size={48} color="#fff" />
              <Text className="mt-4 text-center text-lg font-semibold text-white">Precisamos da câmera</Text>
              <Text className="mb-6 mt-2 text-center text-base text-slate-300">
                Para fotografar o prato e calcular calorias e macros.
              </Text>
              {permissao.canAskAgain ? (
                <Botao titulo="Permitir câmera" onPress={pedirPermissao} className="self-stretch" />
              ) : (
                <Text className="text-center text-slate-300">
                  Ative a câmera para o NutriLens nas configurações do celular.
                </Text>
              )}
              <Botao titulo="Escolher da galeria" variante="secundario" onPress={daGaleria} className="mt-3 self-stretch" />
            </>
          ) : null}
        </View>
      )}

      {/* Topo: fechar + tipo da refeição */}
      <View className="absolute left-0 right-0 flex-row items-center justify-between px-4" style={{ top: ins.top + 8 }}>
        <Pressable
          onPress={fechar}
          accessibilityLabel="Fechar câmera"
          className="h-10 w-10 items-center justify-center rounded-full bg-black/50"
        >
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
        <Pressable
          onPress={proximoTipo}
          accessibilityLabel={`Refeição: ${ROTULO_REFEICAO[tipo]}. Toque para trocar`}
          className="flex-row items-center rounded-full bg-black/50 px-4 py-2"
        >
          <Text className="font-semibold text-white">{ROTULO_REFEICAO[tipo]}</Text>
          <Ionicons name="swap-horizontal" size={16} color="#fff" style={{ marginLeft: 6 }} />
        </Pressable>
        <View className="w-10" />
      </View>

      {permissao.granted ? (
        <View className="absolute left-0 right-0 items-center" style={{ bottom: ins.bottom + 24 }}>
          <Text className="mb-4 rounded-full bg-black/40 px-3 py-1 text-sm text-white">
            Enquadre o prato inteiro, de cima
          </Text>
          <View className="w-full flex-row items-center justify-around px-6">
            <Atalho {...atalhos[0]} />
            <Pressable
              onPress={tirarFoto}
              disabled={Boolean(etapa)}
              accessibilityLabel="Tirar foto do prato"
              className="h-20 w-20 items-center justify-center rounded-full border-4 border-white"
            >
              <View className="h-16 w-16 rounded-full bg-white active:bg-slate-200" />
            </Pressable>
            <Atalho {...atalhos[1]} />
          </View>
          <Pressable onPress={atalhos[2].acao} className="mt-5 flex-row items-center rounded-full bg-black/40 px-4 py-2">
            <Ionicons name="search" size={16} color="#fff" />
            <Text className="ml-2 font-medium text-white">Buscar alimento</Text>
          </Pressable>
        </View>
      ) : null}

      {etapa ? (
        <View className="absolute inset-0 items-center justify-center bg-black/70">
          <ActivityIndicator size="large" color="#fff" />
          <Text className="mt-4 text-base font-medium text-white">{etapa}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Atalho({ icone, rotulo, acao }: { icone: NomeIcone; rotulo: string; acao: () => void }) {
  return (
    <Pressable onPress={acao} accessibilityLabel={rotulo} className="w-16 items-center">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-black/50">
        <Ionicons name={icone} size={24} color="#fff" />
      </View>
      <Text className="mt-1 text-xs text-white">{rotulo}</Text>
    </Pressable>
  );
}
