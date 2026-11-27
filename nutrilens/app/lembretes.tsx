import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Switch, Text, View } from 'react-native';

import { Botao, Cabecalho, Campo, Carregando, Cartao, cores, Tela } from '@/components/ui';
import { horariosLembrete } from '@/lib/agua';
import { COPO_ML } from '@/lib/constants';
import { horaValida, mascaraHora } from '@/lib/dates';
import { agendarLembretesAgua, hhmm, notificarWeb, pedirPermissaoNotificacoes } from '@/lib/lembretes';
import { fmt } from '@/lib/nutrition';
import { useAtualizarPerfil, useMetaVigente, usePesos, useProfile } from '@/lib/queries';
import { mensagemDeErro } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

export default function Lembretes() {
  const perfil = useProfile();
  if (!perfil.data) return <Carregando />;
  return <FormLembretes perfil={perfil.data} />;
}

function FormLembretes({ perfil }: { perfil: Profile }) {
  const meta = useMetaVigente();
  const pesos = usePesos();
  const atualizar = useAtualizarPerfil();
  const [ativo, setAtivo] = useState(perfil.lembrete_agua);
  const [acorda, setAcorda] = useState(hhmm(perfil.acorda, '07:00'));
  const [dorme, setDorme] = useState(hhmm(perfil.dorme, '23:00'));

  const metaMl = meta.data?.agua_ml ?? 2000;
  const peso = pesos.data?.[0]?.peso_kg;
  const valido = horaValida(acorda) && horaValida(dorme);
  const horarios = valido ? horariosLembrete(acorda, dorme, metaMl) : [];

  async function salvar() {
    try {
      if (ativo && !(await pedirPermissaoNotificacoes())) {
        Alert.alert(
          'Notificações bloqueadas',
          Platform.OS === 'web'
            ? 'Permita notificações para este site nas configurações do navegador. O aviso dentro do app continua funcionando.'
            : 'Permita notificações para o NutriLens nas configurações do celular.',
        );
      }
      await atualizar.mutateAsync({ lembrete_agua: ativo, acorda, dorme });
      const n = await agendarLembretesAgua({ ativo, acorda, dorme, metaMl });
      if (Platform.OS !== 'web' && ativo) Alert.alert('Pronto', `${n} lembretes agendados por dia.`);
      router.back();
    } catch (e) {
      Alert.alert('Erro', mensagemDeErro(e));
    }
  }

  return (
    <Tela
      rodape={<Botao titulo="Salvar" desabilitado={!valido} carregando={atualizar.isPending} onPress={salvar} />}
    >
      <Cabecalho titulo="Lembrete de água" onVoltar={() => router.back()} />

      <Cartao>
        <View className="flex-row items-center">
          <Ionicons name="water" size={22} color={cores.agua} />
          <Text className="ml-2 flex-1 text-base font-semibold text-ink">Lembrar de beber água</Text>
          <Switch value={ativo} onValueChange={setAtivo} trackColor={{ true: cores.brand, false: cores.linha }} />
        </View>
        <Text className="mt-2 text-sm text-ink-muted">
          Sua meta é <Text className="font-semibold text-ink">{fmt(metaMl / 1000, 1)} L por dia</Text>
          {peso ? ` (35 ml por kg × ${fmt(peso, 1)} kg)` : ''}, ou {Math.ceil(metaMl / COPO_ML)} copos de {COPO_ML} ml. Os
          lembretes são distribuídos entre a hora que você acorda e a que dorme.
        </Text>
        <Pressable onPress={() => router.push('/metas')} className="mt-2">
          <Text className="text-sm font-semibold text-brand-600">Ajustar meta de água</Text>
        </Pressable>
      </Cartao>

      {ativo ? (
        <>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo
                rotulo="Acordo às"
                value={acorda}
                onChangeText={(v) => setAcorda(mascaraHora(v))}
                keyboardType="number-pad"
                maxLength={5}
                erro={acorda && !horaValida(acorda) ? 'Use HH:MM' : null}
              />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Durmo às"
                value={dorme}
                onChangeText={(v) => setDorme(mascaraHora(v))}
                keyboardType="number-pad"
                maxLength={5}
                erro={dorme && !horaValida(dorme) ? 'Use HH:MM' : null}
              />
            </View>
          </View>

          {horarios.length ? (
            <Cartao>
              <Text className="mb-2 text-base font-semibold text-ink">{horarios.length} lembretes por dia</Text>
              <View className="flex-row flex-wrap">
                {horarios.map((h) => (
                  <View key={h} className="mb-2 mr-2 rounded-full bg-sky-50 px-3 py-1">
                    <Text className="text-sm font-medium text-sky-700">{h}</Text>
                  </View>
                ))}
              </View>
              <Text className="mt-1 text-xs text-ink-faint">
                Se você já estiver em dia com a água, o lembrete não aparece.
              </Text>
            </Cartao>
          ) : null}

          {Platform.OS === 'web' ? (
            <Cartao className="bg-amber-50">
              <Text className="text-sm leading-5 text-amber-900">
                No navegador, os lembretes aparecem enquanto o NutriLens estiver aberto (pode ficar em outra aba). Para
                receber com o app fechado, use o app no celular.
              </Text>
              <Botao
                titulo="Testar notificação"
                variante="fantasma"
                className="mt-2"
                onPress={async () => {
                  if (await pedirPermissaoNotificacoes()) notificarWeb('Teste: hora de um copo de água 💧');
                  else Alert.alert('Notificações bloqueadas', 'Permita notificações para este site no navegador.');
                }}
              />
            </Cartao>
          ) : null}
        </>
      ) : null}
    </Tela>
  );
}
