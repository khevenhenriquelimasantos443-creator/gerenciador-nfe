import Ionicons from '@expo/vector-icons/Ionicons';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao, cores } from '@/components/ui';
import { dataISO } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { TipoRefeicao } from '@/lib/types';

/** Procura o produto em foods; se não houver, a função busca no Open Food Facts e grava em foods. */
async function buscarCodigo(codigo: string): Promise<number> {
  const { data, error } = await supabase.functions.invoke('lookup-barcode', { body: { codigo } });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const corpo = await error.context.json().catch(() => null);
      throw new Error(corpo?.erro ?? 'Não foi possível consultar o código.');
    }
    throw new Error('Sem conexão com o servidor.');
  }
  return (data as { food: { id: number } }).food.id;
}

export default function Barcode() {
  const ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tipo?: TipoRefeicao; data?: string }>();
  const [permissao, pedir] = useCameraPermissions();
  const [consultando, setConsultando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [manual, setManual] = useState('');
  const travado = useRef(false);

  async function consultar(codigo: string) {
    const limpo = codigo.replace(/\D/g, '');
    if (travado.current || limpo.length < 8) return;
    travado.current = true;
    setConsultando(true);
    setErro(null);
    try {
      const id = await buscarCodigo(limpo);
      router.replace({
        pathname: '/alimento/[id]',
        params: { id: String(id), tipo: p.tipo ?? '', data: p.data ?? dataISO(), origem: 'barcode' },
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao consultar.');
      // Libera nova leitura depois de um tempo, para não repetir o mesmo erro em loop
      setTimeout(() => {
        travado.current = false;
      }, 2500);
    } finally {
      setConsultando(false);
    }
  }

  const aoLer = (r: BarcodeScanningResult) => consultar(r.data);

  return (
    <View className="flex-1 bg-black">
      {permissao?.granted ? (
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={consultando ? undefined : aoLer}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="barcode-outline" size={48} color="#fff" />
          <Text className="mb-6 mt-4 text-center text-base text-slate-300">
            Permita a câmera para ler o código de barras, ou digite o número abaixo.
          </Text>
          {permissao?.canAskAgain !== false ? <Botao titulo="Permitir câmera" onPress={pedir} className="self-stretch" /> : null}
        </View>
      )}

      {permissao?.granted ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-40 w-72 rounded-2xl border-2 border-white/80" />
          <Text className="mt-3 text-sm text-white">Aponte para o código de barras da embalagem</Text>
        </View>
      ) : null}

      <View className="absolute left-4" style={{ top: ins.top + 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Fechar"
          className="h-10 w-10 items-center justify-center rounded-full bg-black/50"
        >
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
      </View>

      <View className="absolute bottom-0 left-0 right-0 rounded-t-3xl bg-white p-4" style={{ paddingBottom: ins.bottom + 16 }}>
        {consultando ? (
          <View className="flex-row items-center justify-center py-2">
            <ActivityIndicator color={cores.brand} />
            <Text className="ml-2 text-ink">Procurando o produto…</Text>
          </View>
        ) : null}
        {erro ? <Text className="mb-2 text-center text-sm text-red-600">{erro}</Text> : null}
        <Text className="mb-2 text-sm font-medium text-ink-muted">Ou digite o código</Text>
        <View className="flex-row">
          <TextInput
            value={manual}
            onChangeText={(t) => setManual(t.replace(/\D/g, '').slice(0, 14))}
            keyboardType="number-pad"
            placeholder="7891000100103"
            placeholderTextColor={cores.faint}
            className="mr-2 min-h-[50px] flex-1 rounded-xl border border-slate-200 px-4 text-base text-ink"
          />
          <Botao
            titulo="Buscar"
            desabilitado={manual.length < 8}
            carregando={consultando}
            onPress={() => {
              travado.current = false;
              consultar(manual);
            }}
          />
        </View>
      </View>
    </View>
  );
}
