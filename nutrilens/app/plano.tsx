import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { MacrosResumo } from '@/components/MacroBar';
import { Botao, Cabecalho, Carregando, Cartao, Chip, cores, ErroTela, Tela, Vazio } from '@/components/ui';
import { ROTULO_REFEICAO } from '@/lib/constants';
import { dataCurta, dataISO, somarDias } from '@/lib/dates';
import { fmt, somar, valoresPorcao } from '@/lib/nutrition';
import { gerarPlano, NOMES_DIAS, type RefeicaoPlano, segundaDaSemana } from '@/lib/plano-alimentar';
import { useMetaVigente, useProfile } from '@/lib/queries';
import {
  useAlimentosDoPlano,
  useAlimentosPorId,
  usePlanoSemana,
  useRegistrarRefeicaoDoPlano,
  useSalvarPlano,
} from '@/lib/queries-planos';
import { mensagemDeErro } from '@/lib/supabase';
import type { Food } from '@/lib/types';

export default function PlanoAlimentar() {
  const hoje = dataISO();
  const [semana, setSemana] = useState(segundaDaSemana());
  const ehSemanaAtual = semana === segundaDaSemana();
  const diaHoje = (new Date().getDay() + 6) % 7;
  const [dia, setDia] = useState(ehSemanaAtual ? diaHoje : 0);

  const perfil = useProfile();
  const meta = useMetaVigente(hoje);
  const plano = usePlanoSemana(semana);
  const base = useAlimentosDoPlano();
  const salvar = useSalvarPlano(semana);
  const registrar = useRegistrarRefeicaoDoPlano();
  const [registradas, setRegistradas] = useState<Set<string>>(new Set());

  const ids = useMemo(
    () => (plano.data?.dias ?? []).flatMap((d) => d.refeicoes.flatMap((r) => r.itens.map((i) => i.food_id))),
    [plano.data],
  );
  const alimentos = useAlimentosPorId(ids);

  function gerar() {
    if (!meta.data || !base.data?.length) return;
    const novo = gerarPlano({
      metaKcal: meta.data.kcal,
      refeicoesDia: perfil.data?.refeicoes_dia,
      restricoes: perfil.data?.restricoes ?? [],
      foods: base.data,
      semente: (plano.data?.semente ?? Math.floor(Math.random() * 1000)) + 7,
    });
    salvar.mutate(novo, { onError: (e) => Alert.alert('Erro', mensagemDeErro(e)) });
  }

  function mudarSemana(d: number) {
    const nova = somarDias(semana, d * 7);
    setSemana(nova);
    setDia(nova === segundaDaSemana() ? diaHoje : 0);
  }

  if (plano.isPending || meta.isPending || perfil.isPending) return <Carregando />;

  const diaPlano = plano.data?.dias.find((d) => d.dia === dia);
  const mapa = alimentos.data;
  const totalDia = diaPlano && mapa ? somar(diaPlano.refeicoes.map((r) => totalRefeicao(r, mapa))) : null;
  const metaMudou = plano.data && meta.data && Math.abs(plano.data.meta_kcal - meta.data.kcal) > 50;

  return (
    <Tela>
      <Cabecalho titulo="Plano alimentar" onVoltar={() => router.back()} />

      <View className="mb-3 flex-row items-center justify-between">
        <Pressable onPress={() => mudarSemana(-1)} className="p-2" accessibilityLabel="Semana anterior">
          <Ionicons name="chevron-back" size={22} color={cores.ink} />
        </Pressable>
        <Text className="text-base font-semibold text-ink">
          {ehSemanaAtual ? 'Esta semana' : `Semana de ${dataCurta(semana)}`} · {dataCurta(semana)} a {dataCurta(somarDias(semana, 6))}
        </Text>
        <Pressable onPress={() => mudarSemana(1)} className="p-2" accessibilityLabel="Próxima semana">
          <Ionicons name="chevron-forward" size={22} color={cores.ink} />
        </Pressable>
      </View>

      {plano.error ? <ErroTela erro={mensagemDeErro(plano.error)} tentarDeNovo={plano.refetch} /> : null}

      {!meta.data ? (
        <Cartao>
          <Text className="mb-3 text-ink">Defina sua meta diária para montar o plano.</Text>
          <Botao titulo="Definir meta" onPress={() => router.push('/metas')} />
        </Cartao>
      ) : !plano.data ? (
        <Cartao className="items-center">
          <Vazio
            icone="calendar-outline"
            titulo="Nenhum plano para esta semana"
            texto={`Montamos um cardápio de 7 dias com cerca de ${fmt(meta.data.kcal)} kcal por dia${
              perfil.data?.restricoes.length ? `, respeitando: ${perfil.data.restricoes.join(', ')}` : ''
            }.`}
          />
          <Botao
            titulo="Gerar plano da semana"
            icone="sparkles"
            className="self-stretch"
            carregando={salvar.isPending || base.isPending}
            desabilitado={!base.data?.length}
            onPress={gerar}
          />
          {base.data && !base.data.length ? (
            <Text className="mt-2 text-center text-sm text-red-600">A base de alimentos ainda não foi importada.</Text>
          ) : null}
        </Cartao>
      ) : (
        <>
          {metaMudou ? (
            <Cartao className="bg-amber-50">
              <Text className="text-sm text-amber-900">
                Sua meta mudou desde que este plano foi gerado ({fmt(plano.data.meta_kcal)} → {fmt(meta.data.kcal)} kcal). Gere de novo para ajustar as porções.
              </Text>
            </Cartao>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
            {NOMES_DIAS.map((nome, i) => (
              <Chip
                key={nome}
                rotulo={`${nome.slice(0, 3)} ${dataCurta(somarDias(semana, i)).slice(0, 2)}${ehSemanaAtual && i === diaHoje ? ' · hoje' : ''}`}
                ativo={dia === i}
                onPress={() => setDia(i)}
              />
            ))}
          </ScrollView>

          {totalDia ? (
            <Cartao>
              <Text className="text-sm text-ink-muted">{NOMES_DIAS[dia]}</Text>
              <Text className="text-2xl font-bold text-ink">
                {fmt(totalDia.kcal)} <Text className="text-base font-normal text-ink-muted">/ {fmt(meta.data.kcal)} kcal</Text>
              </Text>
              <MacrosResumo prot={totalDia.prot} carb={totalDia.carb} gord={totalDia.gord} />
            </Cartao>
          ) : null}

          {!mapa ? <Carregando /> : null}
          {mapa &&
            diaPlano?.refeicoes.map((r) => {
              const chave = `${semana}-${dia}-${r.tipo}`;
              const data = somarDias(semana, dia);
              const futuro = data > hoje;
              const tot = totalRefeicao(r, mapa);
              return (
                <Cartao key={r.tipo}>
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-base font-semibold text-ink">{ROTULO_REFEICAO[r.tipo]}</Text>
                    <Text className="font-semibold text-ink">{fmt(tot.kcal)} kcal</Text>
                  </View>
                  {r.itens.map((i) => {
                    const f = mapa.get(i.food_id);
                    return (
                      <Text key={i.food_id} className="py-0.5 text-sm text-ink" numberOfLines={1}>
                        {f?.nome ?? 'Alimento'} <Text className="text-ink-faint">· {fmt(i.gramas)} g</Text>
                      </Text>
                    );
                  })}
                  <Botao
                    titulo={registradas.has(chave) ? 'Registrado no diário ✓' : futuro ? 'Disponível no dia' : 'Registrar no diário'}
                    variante="secundario"
                    className="mt-3"
                    desabilitado={futuro || registradas.has(chave)}
                    carregando={registrar.isPending && registrar.variables?.refeicao === r}
                    onPress={() =>
                      registrar.mutate(
                        { semana, dia, refeicao: r },
                        {
                          onSuccess: () => setRegistradas((s) => new Set(s).add(chave)),
                          onError: (e) => Alert.alert('Erro', mensagemDeErro(e)),
                        },
                      )
                    }
                  />
                </Cartao>
              );
            })}

          <Botao
            titulo="Gerar outro cardápio"
            variante="fantasma"
            icone="refresh"
            carregando={salvar.isPending}
            onPress={gerar}
          />
          <Text className="mt-2 text-center text-xs text-ink-faint">
            Sugestão automática com alimentos da Tabela TACO, ajustada à sua meta. Não substitui um plano feito por nutricionista.
          </Text>
        </>
      )}
    </Tela>
  );
}

function totalRefeicao(r: RefeicaoPlano, mapa: Map<number, Food>) {
  return somar(r.itens.flatMap((i) => (mapa.get(i.food_id) ? [valoresPorcao(mapa.get(i.food_id)!, i.gramas)] : [])));
}
