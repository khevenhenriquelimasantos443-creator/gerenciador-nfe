import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Cartao, cores, type NomeIcone, Tela, Titulo } from '@/components/ui';
import { horasDoProtocolo } from '@/lib/jejum';
import { licoesLiberadas, ordemDasLicoes } from '@/lib/licoes';
import { fmt } from '@/lib/nutrition';
import { segundaDaSemana } from '@/lib/plano-alimentar';
import { useProfile } from '@/lib/queries';
import { useJejuns, useLicoesLidas, usePlanoSemana } from '@/lib/queries-planos';

export default function Planos() {
  const perfil = useProfile();
  const plano = usePlanoSemana(segundaDaSemana());
  const jejuns = useJejuns();
  const lidas = useLicoesLidas();

  const [agora] = useState(() => Date.now());
  const ativo = jejuns.data?.find((s) => !s.fim);
  const horasJejum = ativo ? (agora - new Date(ativo.inicio).getTime()) / 3_600_000 : 0;
  const licoes = ordemDasLicoes(perfil.data?.dificuldades ?? []).slice(0, licoesLiberadas(perfil.data?.created_at));
  const deHoje = licoes.at(-1);
  const pendentes = licoes.filter((l) => !lidas.data?.has(l.id)).length;

  return (
    <Tela>
      <Titulo sub="Ferramentas para organizar sua alimentação.">Planos</Titulo>
      <Item
        icone="calendar"
        titulo="Plano alimentar semanal"
        texto={plano.data ? 'Seu cardápio da semana está pronto.' : 'Cardápio de 7 dias montado para a sua meta e restrições.'}
        destaque={plano.data ? 'Ver plano' : 'Gerar'}
        href="/plano"
      />
      <Item
        icone="timer"
        titulo="Jejum intermitente"
        texto={
          ativo
            ? `Em andamento: ${fmt(horasJejum, 1)} h de ${horasDoProtocolo(ativo.protocolo)} h (${ativo.protocolo}).`
            : 'Timer com protocolos 12:12, 16:8 e 18:6.'
        }
        destaque={ativo ? 'Em andamento' : undefined}
        href="/jejum"
      />
      <Item
        icone="school"
        titulo="Lições diárias"
        texto={deHoje ? `Hoje: ${deHoje.titulo}` : 'Conteúdos curtos sobre hábitos e nutrição.'}
        destaque={pendentes ? `${pendentes} para ler` : undefined}
        href="/licoes"
      />
    </Tela>
  );
}

function Item({ icone, titulo, texto, destaque, href }: { icone: NomeIcone; titulo: string; texto: string; destaque?: string; href: Href }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="button">
      <Cartao>
        <View className="flex-row items-center">
          <View className="mr-3 h-12 w-12 items-center justify-center rounded-xl bg-brand-50">
            <Ionicons name={icone} size={24} color={cores.brand} />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="text-base font-semibold text-ink">{titulo}</Text>
              {destaque ? (
                <View className="ml-2 rounded-full bg-brand-50 px-2 py-0.5">
                  <Text className="text-[10px] font-bold uppercase text-brand-700">{destaque}</Text>
                </View>
              ) : null}
            </View>
            <Text className="mt-0.5 text-sm text-ink-muted">{texto}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={cores.faint} />
        </View>
      </Cartao>
    </Pressable>
  );
}
