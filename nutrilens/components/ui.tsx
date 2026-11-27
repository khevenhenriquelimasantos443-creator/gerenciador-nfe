import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Nota } from '@/lib/types';

export type NomeIcone = ComponentProps<typeof Ionicons>['name'];

export const cores = {
  brand: '#16A34A',
  brandEscuro: '#15803D',
  ink: '#0F172A',
  muted: '#64748B',
  faint: '#94A3B8',
  linha: '#E2E8F0',
  prot: '#3B82F6',
  carb: '#F59E0B',
  gord: '#EC4899',
  agua: '#0EA5E9',
  perigo: '#DC2626',
};

/** Tela com área segura e rolagem opcional. */
export function Tela({
  children,
  rolar = true,
  semTopo = false,
  rodape,
}: PropsWithChildren<{ rolar?: boolean; semTopo?: boolean; rodape?: ReactNode }>) {
  const ins = useSafeAreaInsets();
  const topo = semTopo ? 0 : ins.top;
  return (
    <View className="flex-1 bg-surface" style={{ paddingTop: topo }}>
      {rolar ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 32 + (rodape ? 0 : ins.bottom) }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 px-4">{children}</View>
      )}
      {rodape ? (
        <View className="border-t border-slate-200 bg-white px-4 pt-3" style={{ paddingBottom: ins.bottom + 12 }}>
          {rodape}
        </View>
      ) : null}
    </View>
  );
}

export function Titulo({ children, sub }: PropsWithChildren<{ sub?: string }>) {
  return (
    <View className="mb-4">
      <Text className="text-2xl font-bold text-ink">{children}</Text>
      {sub ? <Text className="mt-1 text-base text-ink-muted">{sub}</Text> : null}
    </View>
  );
}

export function Cartao({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <View className={`mb-3 rounded-2xl border border-slate-100 bg-white p-4 ${className}`}>{children}</View>;
}

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo';

const estiloBotao: Record<Variante, { caixa: string; texto: string; spinner: string }> = {
  primario: { caixa: 'bg-brand-500 active:bg-brand-600', texto: 'text-white', spinner: '#fff' },
  secundario: { caixa: 'bg-brand-50 border border-brand-100 active:bg-brand-100', texto: 'text-brand-700', spinner: cores.brand },
  fantasma: { caixa: 'bg-transparent active:bg-slate-100', texto: 'text-ink', spinner: cores.ink },
  perigo: { caixa: 'bg-red-50 border border-red-100 active:bg-red-100', texto: 'text-red-600', spinner: cores.perigo },
};

export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  carregando = false,
  desabilitado = false,
  icone,
  className = '',
}: {
  titulo: string;
  onPress?: () => void;
  variante?: Variante;
  carregando?: boolean;
  desabilitado?: boolean;
  icone?: NomeIcone;
  className?: string;
}) {
  const e = estiloBotao[variante];
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inativo, busy: carregando }}
      onPress={inativo ? undefined : onPress}
      className={`min-h-[52px] flex-row items-center justify-center rounded-2xl px-5 ${e.caixa} ${inativo ? 'opacity-50' : ''} ${className}`}
    >
      {carregando ? (
        <ActivityIndicator color={e.spinner} />
      ) : (
        <>
          {icone ? (
            <Ionicons name={icone} size={20} color={variante === 'primario' ? '#fff' : e.spinner} style={{ marginRight: 8 }} />
          ) : null}
          <Text className={`text-base font-semibold ${e.texto}`}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Campo({
  rotulo,
  erro,
  sufixo,
  ...props
}: TextInputProps & { rotulo?: string; erro?: string | null; sufixo?: string }) {
  return (
    <View className="mb-3">
      {rotulo ? <Text className="mb-1.5 text-sm font-medium text-ink-muted">{rotulo}</Text> : null}
      <View
        className={`flex-row items-center rounded-xl border bg-white px-4 ${erro ? 'border-red-400' : 'border-slate-200'}`}
      >
        <TextInput
          placeholderTextColor={cores.faint}
          className="min-h-[50px] flex-1 text-base text-ink"
          {...props}
        />
        {sufixo ? <Text className="ml-2 text-base text-ink-muted">{sufixo}</Text> : null}
      </View>
      {erro ? <Text className="mt-1 text-sm text-red-600">{erro}</Text> : null}
    </View>
  );
}

/** Opção grande selecionável (onboarding, filtros). */
export function Opcao({
  titulo,
  descricao,
  selecionado,
  onPress,
  icone,
}: {
  titulo: string;
  descricao?: string;
  selecionado: boolean;
  onPress: () => void;
  icone?: NomeIcone;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selecionado }}
      onPress={onPress}
      className={`mb-2.5 flex-row items-center rounded-2xl border-2 p-4 ${
        selecionado ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-white'
      }`}
    >
      {icone ? (
        <Ionicons name={icone} size={22} color={selecionado ? cores.brand : cores.muted} style={{ marginRight: 12 }} />
      ) : null}
      <View className="flex-1">
        <Text className="text-base font-semibold text-ink">{titulo}</Text>
        {descricao ? <Text className="mt-0.5 text-sm text-ink-muted">{descricao}</Text> : null}
      </View>
      <Ionicons
        name={selecionado ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={selecionado ? cores.brand : cores.linha}
      />
    </Pressable>
  );
}

export function Chip({ rotulo, ativo, onPress }: { rotulo: string; ativo: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      className={`mb-2 mr-2 rounded-full border px-4 py-2 ${ativo ? 'border-brand-500 bg-brand-500' : 'border-slate-200 bg-white'}`}
    >
      <Text className={`text-sm font-medium ${ativo ? 'text-white' : 'text-ink'}`}>{rotulo}</Text>
    </Pressable>
  );
}

const corNota: Record<Nota, string> = {
  A: 'bg-green-600',
  B: 'bg-lime-500',
  C: 'bg-yellow-400',
  D: 'bg-orange-500',
  E: 'bg-red-500',
};

export function NotaBadge({ nota, grande = false }: { nota: Nota | null | undefined; grande?: boolean }) {
  if (!nota) return null;
  return (
    <View
      accessibilityLabel={`Nota ${nota}`}
      className={`items-center justify-center rounded-lg ${corNota[nota]} ${grande ? 'h-10 w-10' : 'h-6 w-6'}`}
    >
      <Text className={`font-bold text-white ${grande ? 'text-lg' : 'text-xs'}`}>{nota}</Text>
    </View>
  );
}

export function Carregando({ texto }: { texto?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-surface p-8">
      <ActivityIndicator size="large" color={cores.brand} />
      {texto ? <Text className="mt-3 text-center text-ink-muted">{texto}</Text> : null}
    </View>
  );
}

export function Vazio({ icone, titulo, texto }: { icone: NomeIcone; titulo: string; texto?: string }) {
  return (
    <View className="items-center px-6 py-10">
      <Ionicons name={icone} size={40} color={cores.faint} />
      <Text className="mt-3 text-center text-base font-semibold text-ink">{titulo}</Text>
      {texto ? <Text className="mt-1 text-center text-sm text-ink-muted">{texto}</Text> : null}
    </View>
  );
}

export function ErroTela({ erro, tentarDeNovo }: { erro: string; tentarDeNovo?: () => void }) {
  return (
    <View className="items-center rounded-2xl bg-red-50 p-4">
      <Text className="text-center text-sm text-red-700">{erro}</Text>
      {tentarDeNovo ? (
        <Pressable onPress={tentarDeNovo} className="mt-2">
          <Text className="font-semibold text-red-700">Tentar de novo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Cabeçalho simples com botão de voltar, para telas fora das abas. */
export function Cabecalho({ titulo, onVoltar, direita }: { titulo: string; onVoltar: () => void; direita?: ReactNode }) {
  return (
    <View className="mb-2 flex-row items-center">
      <Pressable onPress={onVoltar} accessibilityRole="button" accessibilityLabel="Voltar" className="-ml-2 p-2" hitSlop={8}>
        <Ionicons name="chevron-back" size={26} color={cores.ink} />
      </Pressable>
      <Text className="flex-1 text-lg font-semibold text-ink" numberOfLines={1}>
        {titulo}
      </Text>
      {direita}
    </View>
  );
}
