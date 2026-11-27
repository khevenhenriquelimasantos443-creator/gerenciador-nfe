import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Botao, Cabecalho, Campo, Carregando, Cartao, Chip, Tela } from '@/components/ui';
import { NIVEIS_ATIVIDADE, OBJETIVOS } from '@/lib/constants';
import { calcularMeta, fmt, idade } from '@/lib/nutrition';
import { useAtualizarPerfil, useMetaVigente, usePesos, useProfile, useSalvarMeta } from '@/lib/queries';
import { mensagemDeErro } from '@/lib/supabase';
import type { Goal, NivelAtividade, Objetivo, Profile } from '@/lib/types';

type Form = { kcal: string; prot: string; carb: string; gord: string; agua: string; pesoMeta: string };

const int = (s: string) => Math.round(Number(s.replace(',', '.')) || 0);

export default function Metas() {
  const perfil = useProfile();
  const meta = useMetaVigente();
  const pesos = usePesos();

  if (!perfil.data || !meta.isSuccess || !pesos.isSuccess) {
    return (
      <Tela>
        <Cabecalho titulo="Metas diárias" onVoltar={() => router.back()} />
        <Carregando />
      </Tela>
    );
  }
  return <FormMetas perfil={perfil.data} meta={meta.data} pesoAtual={pesos.data[0]?.peso_kg} />;
}

function FormMetas({ perfil: p, meta: m, pesoAtual }: { perfil: Profile; meta: Goal | null; pesoAtual?: number }) {
  const salvarMeta = useSalvarMeta();
  const atualizarPerfil = useAtualizarPerfil();
  const [objetivo, setObjetivo] = useState<Objetivo | null>(p.objetivo);
  const [atividade, setAtividade] = useState<NivelAtividade | null>(p.nivel_atividade);
  const [f, setF] = useState<Form>({
    kcal: m ? String(m.kcal) : '',
    prot: m ? String(m.proteina_g) : '',
    carb: m ? String(m.carbo_g) : '',
    gord: m ? String(m.gordura_g) : '',
    agua: m ? String(m.agua_ml) : '2000',
    pesoMeta: m?.peso_meta_kg ? String(m.peso_meta_kg).replace('.', ',') : '',
  });

  const podeCalcular = Boolean(p?.sexo && p.nascimento && p.altura_cm && pesoAtual && objetivo && atividade);

  function recalcular() {
    if (!podeCalcular || !p) return;
    const c = calcularMeta({
      sexo: p.sexo!,
      idade: idade(p.nascimento!),
      peso_kg: pesoAtual!,
      altura_cm: p.altura_cm!,
      nivel_atividade: atividade!,
      objetivo: objetivo!,
      ritmo_semanal_kg: objetivo === 'manter' ? null : p.ritmo_semanal_kg,
    });
    setF((x) => ({
      ...x,
      kcal: String(c.kcal),
      prot: String(c.proteina_g),
      carb: String(c.carbo_g),
      gord: String(c.gordura_g),
      agua: String(c.agua_ml),
    }));
  }

  const kcalMacros = int(f.prot) * 4 + int(f.carb) * 4 + int(f.gord) * 9;
  const kcal = int(f.kcal);
  const erro =
    kcal < 800 || kcal > 6000
      ? 'Calorias devem ficar entre 800 e 6.000 kcal.'
      : int(f.agua) < 500 || int(f.agua) > 8000
        ? 'Água deve ficar entre 500 e 8.000 ml.'
        : null;

  async function salvar() {
    try {
      if (objetivo !== p?.objetivo || atividade !== p?.nivel_atividade) {
        await atualizarPerfil.mutateAsync({ objetivo, nivel_atividade: atividade });
      }
      await salvarMeta.mutateAsync({
        kcal,
        proteina_g: int(f.prot),
        carbo_g: int(f.carb),
        gordura_g: int(f.gord),
        agua_ml: int(f.agua),
        peso_meta_kg: f.pesoMeta ? Number(f.pesoMeta.replace(',', '.')) : null,
      });
      router.back();
    } catch (e) {
      Alert.alert('Erro', mensagemDeErro(e));
    }
  }

  const set = (k: keyof Form) => (v: string) => setF((x) => ({ ...x, [k]: v.replace(/[^\d,]/g, '') }));

  return (
    <Tela
      rodape={
        <Botao titulo="Salvar metas" desabilitado={Boolean(erro)} carregando={salvarMeta.isPending} onPress={salvar} />
      }
    >
      <Cabecalho titulo="Metas diárias" onVoltar={() => router.back()} />

      <Text className="mb-2 text-base font-semibold text-ink">Objetivo</Text>
      <View className="flex-row flex-wrap">
        {OBJETIVOS.map((o) => (
          <Chip key={o.valor} rotulo={o.rotulo} ativo={objetivo === o.valor} onPress={() => setObjetivo(o.valor)} />
        ))}
      </View>
      <Text className="mb-2 mt-2 text-base font-semibold text-ink">Nível de atividade</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {NIVEIS_ATIVIDADE.map((n) => (
          <Chip key={n.valor} rotulo={n.rotulo} ativo={atividade === n.valor} onPress={() => setAtividade(n.valor)} />
        ))}
      </ScrollView>

      <Botao
        titulo="Recalcular pela fórmula"
        variante="secundario"
        icone="calculator-outline"
        desabilitado={!podeCalcular}
        onPress={recalcular}
        className="my-3"
      />
      {!podeCalcular ? (
        <Text className="mb-3 text-sm text-ink-muted">Registre seu peso para recalcular automaticamente.</Text>
      ) : (
        <Text className="mb-3 text-xs text-ink-faint">Usa seu último peso ({fmt(pesoAtual!, 1)} kg) e Mifflin-St Jeor.</Text>
      )}

      <Cartao>
        <Campo rotulo="Calorias" value={f.kcal} onChangeText={set('kcal')} keyboardType="number-pad" sufixo="kcal" />
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Campo rotulo="Proteína" value={f.prot} onChangeText={set('prot')} keyboardType="number-pad" sufixo="g" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Carbo" value={f.carb} onChangeText={set('carb')} keyboardType="number-pad" sufixo="g" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Gordura" value={f.gord} onChangeText={set('gord')} keyboardType="number-pad" sufixo="g" />
          </View>
        </View>
        <Text className={`mb-3 text-xs ${Math.abs(kcalMacros - kcal) > 50 ? 'text-amber-700' : 'text-ink-faint'}`}>
          Os macros somam {fmt(kcalMacros)} kcal{Math.abs(kcalMacros - kcal) > 50 ? ' (diferente da meta de calorias)' : ''}.
        </Text>
        <Campo rotulo="Água" value={f.agua} onChangeText={set('agua')} keyboardType="number-pad" sufixo="ml" />
        <Campo rotulo="Peso desejado (opcional)" value={f.pesoMeta} onChangeText={set('pesoMeta')} keyboardType="decimal-pad" sufixo="kg" />
        {erro ? <Text className="text-sm text-red-600">{erro}</Text> : null}
      </Cartao>
    </Tela>
  );
}
