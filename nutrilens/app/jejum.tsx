import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Botao, Cabecalho, Carregando, Cartao, cores, Opcao, Tela } from '@/components/ui';
import { rotuloDia } from '@/lib/dates';
import { AVISO_JEJUM, faseAtual, formatarDuracao, horasDoProtocolo, PROTOCOLOS, type Protocolo } from '@/lib/jejum';
import { fmt } from '@/lib/nutrition';
import { useApagarJejum, useEncerrarJejum, useIniciarJejum, useJejuns } from '@/lib/queries-planos';
import { mensagemDeErro } from '@/lib/supabase';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const diaLocal = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function confirmar(titulo: string, msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${msg}`));
  return new Promise((res) =>
    Alert.alert(titulo, msg, [
      { text: 'Cancelar', style: 'cancel', onPress: () => res(false) },
      { text: 'Confirmar', onPress: () => res(true) },
    ]),
  );
}

export default function Jejum() {
  const sessoes = useJejuns();
  const iniciar = useIniciarJejum();
  const encerrar = useEncerrarJejum();
  const apagar = useApagarJejum();
  const [protocolo, setProtocolo] = useState<Protocolo>('16:8');
  const [agora, setAgora] = useState(() => Date.now());

  const ativo = sessoes.data?.find((s) => !s.fim);
  useEffect(() => {
    if (!ativo) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ativo]);

  if (sessoes.isPending) return <Carregando />;

  const historico = (sessoes.data ?? []).filter((s) => s.fim);

  async function finalizar() {
    if (!ativo) return;
    const horasFeitas = (Date.now() - new Date(ativo.inicio).getTime()) / 3_600_000;
    const metaH = horasDoProtocolo(ativo.protocolo);
    if (horasFeitas < metaH && !(await confirmar('Encerrar antes da meta?', `Faltam ${fmt(metaH - horasFeitas, 1)} h para completar o ${ativo.protocolo}.`)))
      return;
    encerrar.mutate(ativo.id, { onError: (e) => Alert.alert('Erro', mensagemDeErro(e)) });
  }

  return (
    <Tela>
      <Cabecalho titulo="Jejum intermitente" onVoltar={() => router.back()} />

      {ativo ? (
        <JejumAtivo
          inicio={ativo.inicio}
          protocolo={ativo.protocolo}
          agora={agora}
          onEncerrar={finalizar}
          encerrando={encerrar.isPending}
        />
      ) : (
        <>
          <Text className="mb-3 text-base text-ink-muted">Escolha o protocolo e comece quando terminar a última refeição.</Text>
          {PROTOCOLOS.map((p) => (
            <Opcao
              key={p.valor}
              titulo={p.rotulo}
              descricao={p.descricao}
              selecionado={protocolo === p.valor}
              onPress={() => setProtocolo(p.valor)}
              icone="timer-outline"
            />
          ))}
          <Botao
            titulo={`Começar jejum ${protocolo}`}
            icone="play"
            className="mt-2"
            carregando={iniciar.isPending}
            onPress={() => iniciar.mutate({ protocolo }, { onError: (e) => Alert.alert('Erro', mensagemDeErro(e)) })}
          />
        </>
      )}

      <Cartao className="mt-4 bg-amber-50">
        <Text className="text-sm leading-5 text-amber-900">{AVISO_JEJUM}</Text>
      </Cartao>

      <Text className="mb-2 mt-2 text-base font-semibold text-ink">Histórico</Text>
      {historico.length === 0 ? <Text className="text-ink-muted">Nenhum jejum concluído ainda.</Text> : null}
      {historico.map((s) => {
        const horas = (new Date(s.fim!).getTime() - new Date(s.inicio).getTime()) / 3_600_000;
        const completou = horas >= horasDoProtocolo(s.protocolo);
        return (
          <View key={s.id} className="mb-2 flex-row items-center rounded-xl bg-white px-4 py-3">
            <Ionicons
              name={completou ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={completou ? cores.brand : cores.faint}
            />
            <View className="ml-3 flex-1">
              <Text className="text-base font-semibold text-ink">
                {fmt(horas, 1)} h <Text className="font-normal text-ink-muted">· {s.protocolo}</Text>
              </Text>
              <Text className="text-xs text-ink-muted">
                {rotuloDia(diaLocal(s.inicio))} {hora(s.inicio)} → {hora(s.fim!)}
              </Text>
            </View>
            <Pressable onPress={() => apagar.mutate(s.id)} accessibilityLabel="Apagar jejum" hitSlop={8}>
              <Ionicons name="trash-outline" size={18} color={cores.faint} />
            </Pressable>
          </View>
        );
      })}
    </Tela>
  );
}

function JejumAtivo({
  inicio,
  protocolo,
  agora,
  onEncerrar,
  encerrando,
}: {
  inicio: string;
  protocolo: string;
  agora: number;
  onEncerrar: () => void;
  encerrando: boolean;
}) {
  const metaMs = horasDoProtocolo(protocolo) * 3_600_000;
  const decorrido = agora - new Date(inicio).getTime();
  const prog = Math.min(decorrido / metaMs, 1);
  const fase = faseAtual(decorrido / 3_600_000);
  const fimPrevisto = new Date(new Date(inicio).getTime() + metaMs);
  const tamanho = 220;
  const esp = 16;
  const r = (tamanho - esp) / 2;
  const c = 2 * Math.PI * r;

  return (
    <Cartao className="items-center">
      <Text className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand-700">Jejum {protocolo} em andamento</Text>
      <View style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
        <Svg width={tamanho} height={tamanho} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={tamanho / 2} cy={tamanho / 2} r={r} stroke={cores.linha} strokeWidth={esp} fill="none" />
          <Circle
            cx={tamanho / 2}
            cy={tamanho / 2}
            r={r}
            stroke={prog >= 1 ? cores.brand : cores.carb}
            strokeWidth={esp}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - prog)}
          />
        </Svg>
        <Text className="text-4xl font-bold text-ink" style={{ fontVariant: ['tabular-nums'] }}>
          {formatarDuracao(decorrido)}
        </Text>
        <Text className="text-sm text-ink-muted">
          {prog >= 1 ? 'Meta concluída! 🎉' : `faltam ${formatarDuracao(metaMs - decorrido)}`}
        </Text>
      </View>
      <View className="mt-4 w-full flex-row justify-around">
        <View className="items-center">
          <Text className="text-xs text-ink-muted">Começou</Text>
          <Text className="font-semibold text-ink">{hora(inicio)}</Text>
        </View>
        <View className="items-center">
          <Text className="text-xs text-ink-muted">Meta</Text>
          <Text className="font-semibold text-ink">
            {fimPrevisto.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
      <View className="mt-4 w-full rounded-xl bg-slate-50 p-3">
        <Text className="font-semibold text-ink">{fase.titulo}</Text>
        <Text className="mt-0.5 text-sm text-ink-muted">{fase.texto}</Text>
        <Text className="mt-1 text-xs text-ink-faint">Fases aproximadas; variam de pessoa para pessoa.</Text>
      </View>
      <Botao
        titulo={prog >= 1 ? 'Encerrar jejum' : 'Encerrar agora'}
        variante={prog >= 1 ? 'primario' : 'perigo'}
        className="mt-4 self-stretch"
        carregando={encerrando}
        onPress={onEncerrar}
      />
    </Cartao>
  );
}
