import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { Botao, Campo, Carregando, Cartao, Chip, cores, Opcao, Tela } from '@/components/ui';
import { metaAguaMl } from '@/lib/agua';
import { useAuth } from '@/lib/auth';
import {
  AVALIACOES_ALIMENTACAO,
  AVISO_SAUDE,
  DIFICULDADES,
  MOTIVACOES,
  NIVEIS_ATIVIDADE,
  OBJETIVOS,
  OPCOES_AGUA,
  OPCOES_COZINHA,
  OPCOES_SONO,
  RESTRICOES,
  RITMOS,
  TREINOS,
} from '@/lib/constants';
import { brParaISO, dataISO, horaValida, mascaraHora } from '@/lib/dates';
import { env } from '@/lib/env';
import { agendarLembretesAgua, pedirPermissaoNotificacoes } from '@/lib/lembretes';
import { ordemDasLicoes } from '@/lib/licoes';
import { calcularMeta, fmt, idade } from '@/lib/nutrition';
import { inserirMeta, registrarPeso, usePesos, useProfile } from '@/lib/queries';
import { useApp } from '@/lib/store';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import type { NivelAtividade, Objetivo, Profile, Sexo } from '@/lib/types';

type Respostas = {
  objetivo: Objetivo | null;
  ritmo: number | null;
  motivacoes: string[];
  sexo: Sexo | null;
  nascimento: string; // dd/mm/aaaa
  altura: string;
  peso: string;
  pesoMeta: string;
  atividade: NivelAtividade | null;
  treinos: string[];
  treinoDias: number | null;
  avaliacao: number | null;
  refeicoes: number | null;
  cozinha: Profile['cozinha'];
  aguaCopos: number | null;
  sono: number | null;
  acorda: string;
  dorme: string;
  lembreteAgua: boolean;
  dificuldades: string[];
  restricoes: string[];
  consentiu: boolean;
};

type Passo =
  | 'objetivo'
  | 'ritmo'
  | 'motivacoes'
  | 'sexo'
  | 'nascimento'
  | 'medidas'
  | 'atividade'
  | 'treino'
  | 'alimentacao'
  | 'rotina'
  | 'dificuldades'
  | 'restricoes'
  | 'consentimento'
  | 'meta';

function mascaraData(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
const isoParaBr = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '');
const num = (s: string) => Number(s.replace(',', '.'));
const alternar = (lista: string[], x: string) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x]);

/** Espera perfil e peso para pré-preencher (quem refaz o questionário não começa do zero). */
export default function Onboarding() {
  const perfil = useProfile();
  const pesos = usePesos();
  if (!perfil.data || pesos.isPending) return <Carregando />;
  return <Questionario perfil={perfil.data} pesoAtual={pesos.data?.[0]?.peso_kg ?? null} />;
}

function Questionario({ perfil: p, pesoAtual }: { perfil: Profile; pesoAtual: number | null }) {
  const { session } = useAuth();
  const qc = useQueryClient();
  const refazendo = Boolean(p.consentimento_saude_em);
  const [i, setI] = useState(0);
  const [r, setR] = useState<Respostas>({
    objetivo: p.objetivo,
    ritmo: p.ritmo_semanal_kg ?? null,
    motivacoes: p.motivacoes,
    sexo: p.sexo,
    nascimento: isoParaBr(p.nascimento),
    altura: p.altura_cm ? String(p.altura_cm) : '',
    peso: pesoAtual ? String(pesoAtual).replace('.', ',') : '',
    pesoMeta: '',
    atividade: p.nivel_atividade,
    treinos: p.treino_tipos,
    treinoDias: p.treino_dias_semana,
    avaliacao: p.avaliacao_alimentacao,
    refeicoes: p.refeicoes_dia,
    cozinha: p.cozinha,
    aguaCopos: p.agua_copos_atual,
    sono: p.horas_sono,
    acorda: p.acorda?.slice(0, 5) ?? '07:00',
    dorme: p.dorme?.slice(0, 5) ?? '23:00',
    lembreteAgua: p.lembrete_agua,
    dificuldades: p.dificuldades,
    restricoes: p.restricoes,
    consentiu: refazendo,
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const set = <K extends keyof Respostas>(k: K, v: Respostas[K]) => setR((x) => ({ ...x, [k]: v }));

  // "ritmo" só faz sentido para quem quer perder ou ganhar peso
  const passos = useMemo<Passo[]>(
    () =>
      [
        'objetivo',
        r.objetivo && r.objetivo !== 'manter' ? 'ritmo' : null,
        'motivacoes',
        'sexo',
        'nascimento',
        'medidas',
        'atividade',
        'treino',
        'alimentacao',
        'rotina',
        'dificuldades',
        'restricoes',
        'consentimento',
        'meta',
      ].filter(Boolean) as Passo[],
    [r.objetivo],
  );
  const passo = passos[Math.min(i, passos.length - 1)];

  const nascISO = brParaISO(r.nascimento);
  const anos = nascISO ? idade(nascISO) : null;
  const altura = num(r.altura);
  const peso = num(r.peso);
  const pesoMeta = r.pesoMeta ? num(r.pesoMeta) : null;
  const ritmo = r.objetivo === 'manter' ? null : r.ritmo;

  const erros: Partial<Record<Passo, string | null>> = {
    nascimento: !r.nascimento
      ? null
      : !nascISO
        ? 'Data inválida. Use dd/mm/aaaa.'
        : anos! < 16 || anos! > 100
          ? 'O NutriLens é para maiores de 16 anos.'
          : null,
    medidas:
      (r.altura && (altura < 120 || altura > 230) && 'Altura deve estar entre 120 e 230 cm.') ||
      (r.peso && (peso < 30 || peso > 300) && 'Peso deve estar entre 30 e 300 kg.') ||
      (pesoMeta != null && (pesoMeta < 30 || pesoMeta > 300) && 'Peso desejado deve estar entre 30 e 300 kg.') ||
      (pesoMeta != null && r.objetivo === 'emagrecer' && pesoMeta >= peso && 'Para emagrecer, o peso desejado precisa ser menor que o atual.') ||
      (pesoMeta != null && r.objetivo === 'ganhar_massa' && pesoMeta <= peso && 'Para ganhar massa, o peso desejado precisa ser maior que o atual.') ||
      null,
    rotina:
      (!horaValida(r.acorda) && 'Hora de acordar inválida (HH:MM).') ||
      (!horaValida(r.dorme) && 'Hora de dormir inválida (HH:MM).') ||
      null,
  };

  const pode: Record<Passo, boolean> = {
    objetivo: Boolean(r.objetivo),
    ritmo: Boolean(r.ritmo),
    motivacoes: r.motivacoes.length > 0,
    sexo: Boolean(r.sexo),
    nascimento: Boolean(nascISO) && !erros.nascimento,
    medidas: Boolean(r.altura && r.peso) && !erros.medidas,
    atividade: Boolean(r.atividade),
    treino: r.treinoDias != null,
    alimentacao: Boolean(r.avaliacao && r.refeicoes && r.cozinha),
    rotina: Boolean(r.aguaCopos && r.sono) && !erros.rotina,
    dificuldades: true,
    restricoes: true,
    consentimento: r.consentiu,
    meta: true,
  };

  const meta = useMemo(() => {
    if (!r.sexo || !r.atividade || !r.objetivo || anos == null || !altura || !peso) return null;
    return calcularMeta({
      sexo: r.sexo,
      idade: anos,
      peso_kg: peso,
      altura_cm: altura,
      nivel_atividade: r.atividade,
      objetivo: r.objetivo,
      ritmo_semanal_kg: ritmo,
    });
  }, [r.sexo, r.atividade, r.objetivo, anos, altura, peso, ritmo]);

  const semanasAteMeta = pesoMeta && ritmo ? Math.ceil(Math.abs(peso - pesoMeta) / ritmo) : null;
  const primeirasLicoes = ordemDasLicoes(r.dificuldades).slice(0, 3);

  async function concluir() {
    if (!meta || !session || !nascISO) return;
    setSalvando(true);
    setErro(null);
    try {
      const hoje = dataISO();
      // O navegador só pede permissão de notificação a partir de um toque — é este.
      if (r.lembreteAgua) await pedirPermissaoNotificacoes().catch(() => false);
      if (peso !== pesoAtual) await registrarPeso({ data: hoje, peso_kg: peso, cintura_cm: null, gordura_pct: null });
      await inserirMeta({
        kcal: meta.kcal,
        proteina_g: meta.proteina_g,
        carbo_g: meta.carbo_g,
        gordura_g: meta.gordura_g,
        agua_ml: metaAguaMl(peso),
        peso_meta_kg: pesoMeta,
        vigente_desde: hoje,
      });
      const { error } = await supabase
        .from('profiles')
        .update({
          sexo: r.sexo,
          nascimento: nascISO,
          altura_cm: altura,
          nivel_atividade: r.atividade,
          objetivo: r.objetivo,
          ritmo_semanal_kg: ritmo,
          motivacoes: r.motivacoes,
          treino_tipos: r.treinos,
          treino_dias_semana: r.treinoDias,
          avaliacao_alimentacao: r.avaliacao,
          refeicoes_dia: r.refeicoes,
          cozinha: r.cozinha,
          agua_copos_atual: r.aguaCopos,
          horas_sono: r.sono,
          acorda: r.acorda,
          dorme: r.dorme,
          lembrete_agua: r.lembreteAgua,
          dificuldades: r.dificuldades,
          restricoes: r.restricoes,
          consentimento_saude_em: p.consentimento_saude_em ?? new Date().toISOString(),
          onboarding_completo: true,
        })
        .eq('id', session.user.id);
      if (error) throw error;
      await agendarLembretesAgua({ ativo: r.lembreteAgua, acorda: r.acorda, dorme: r.dorme, metaMl: metaAguaMl(peso) }).catch(() => 0);
      if (env.paywallAtivo && !refazendo) useApp.getState().setPaywallPendente(true);
      // Ao recarregar o perfil, o guard do layout raiz leva para as abas.
      await qc.invalidateQueries();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setSalvando(false);
    }
  }

  async function voltarOuSair() {
    if (i > 0) return setI(i - 1);
    if (refazendo) {
      // Desistiu de refazer: volta para o app com as respostas antigas.
      await supabase.from('profiles').update({ onboarding_completo: true }).eq('id', p.id);
      await qc.invalidateQueries({ queryKey: ['profile'] });
    } else {
      await supabase.auth.signOut();
    }
  }

  const ultimo = passo === 'meta';

  return (
    <Tela
      rodape={
        <>
          {erro ? <Text className="mb-2 text-center text-sm text-red-600">{erro}</Text> : null}
          <Botao
            titulo={ultimo ? (refazendo ? 'Salvar e voltar' : 'Começar a usar') : 'Continuar'}
            desabilitado={!pode[passo]}
            carregando={salvando}
            onPress={() => (ultimo ? concluir() : setI(i + 1))}
          />
        </>
      }
    >
      <View className="mb-6 flex-row items-center">
        <Pressable onPress={voltarOuSair} accessibilityLabel={i > 0 ? 'Voltar' : 'Sair'} className="-ml-2 p-2">
          <Ionicons name={i > 0 ? 'chevron-back' : 'close'} size={24} color={cores.ink} />
        </Pressable>
        <View className="ml-2 h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <View className="h-2 rounded-full bg-brand-500" style={{ width: `${((i + 1) / passos.length) * 100}%` }} />
        </View>
        <Text className="ml-3 text-sm text-ink-muted">
          {i + 1}/{passos.length}
        </Text>
      </View>

      {passo === 'objetivo' && (
        <>
          <Pergunta titulo="Qual é o seu objetivo?" sub="Vamos montar sua meta diária a partir disso." />
          {OBJETIVOS.map((o) => (
            <Opcao
              key={o.valor}
              titulo={o.rotulo}
              descricao={o.descricao}
              selecionado={r.objetivo === o.valor}
              onPress={() => set('objetivo', o.valor)}
              icone={o.valor === 'emagrecer' ? 'trending-down' : o.valor === 'manter' ? 'remove' : 'trending-up'}
            />
          ))}
        </>
      )}

      {passo === 'ritmo' && (
        <>
          <Pergunta
            titulo={r.objetivo === 'emagrecer' ? 'Em que ritmo quer emagrecer?' : 'Em que ritmo quer ganhar peso?'}
            sub="Ritmos mais lentos são mais fáceis de manter e preservam mais massa muscular."
          />
          {RITMOS.filter((x) => r.objetivo && x.objetivos.includes(r.objetivo)).map((x) => (
            <Opcao
              key={x.valor}
              titulo={x.rotulo}
              descricao={x.descricao}
              selecionado={r.ritmo === x.valor}
              onPress={() => set('ritmo', x.valor)}
              icone="speedometer-outline"
            />
          ))}
        </>
      )}

      {passo === 'motivacoes' && (
        <>
          <Pergunta titulo="O que te motiva?" sub="Escolha quantas quiser." />
          <Chips opcoes={MOTIVACOES} marcadas={r.motivacoes} onToggle={(x) => set('motivacoes', alternar(r.motivacoes, x))} />
        </>
      )}

      {passo === 'sexo' && (
        <>
          <Pergunta titulo="Qual seu sexo biológico?" sub="A fórmula de gasto calórico (Mifflin-St Jeor) é diferente para cada um." />
          <Opcao titulo="Feminino" selecionado={r.sexo === 'feminino'} onPress={() => set('sexo', 'feminino')} icone="female" />
          <Opcao titulo="Masculino" selecionado={r.sexo === 'masculino'} onPress={() => set('sexo', 'masculino')} icone="male" />
        </>
      )}

      {passo === 'nascimento' && (
        <>
          <Pergunta titulo="Quando você nasceu?" sub="O gasto calórico muda com a idade." />
          <Campo
            rotulo="Data de nascimento"
            value={r.nascimento}
            onChangeText={(v) => set('nascimento', mascaraData(v))}
            keyboardType="number-pad"
            placeholder="dd/mm/aaaa"
            maxLength={10}
            erro={erros.nascimento}
          />
          {anos != null && !erros.nascimento ? <Text className="text-ink-muted">{anos} anos</Text> : null}
        </>
      )}

      {passo === 'medidas' && (
        <>
          <Pergunta titulo="Altura e peso" sub="Use o peso de hoje. Você pode atualizar depois." />
          <Campo
            rotulo="Altura"
            value={r.altura}
            onChangeText={(v) => set('altura', v.replace(/[^\d]/g, '').slice(0, 3))}
            keyboardType="number-pad"
            placeholder="170"
            sufixo="cm"
          />
          <Campo
            rotulo="Peso atual"
            value={r.peso}
            onChangeText={(v) => set('peso', v.replace(/[^\d,.]/g, '').slice(0, 5))}
            keyboardType="decimal-pad"
            placeholder="70,5"
            sufixo="kg"
          />
          {r.objetivo !== 'manter' ? (
            <Campo
              rotulo="Peso que deseja alcançar (opcional)"
              value={r.pesoMeta}
              onChangeText={(v) => set('pesoMeta', v.replace(/[^\d,.]/g, '').slice(0, 5))}
              keyboardType="decimal-pad"
              placeholder={r.objetivo === 'emagrecer' ? '65' : '75'}
              sufixo="kg"
            />
          ) : null}
          {erros.medidas ? <Text className="text-sm text-red-600">{erros.medidas}</Text> : null}
        </>
      )}

      {passo === 'atividade' && (
        <>
          <Pergunta titulo="Quanto você se movimenta?" sub="Conte trabalho, deslocamento e exercícios." />
          {NIVEIS_ATIVIDADE.map((n) => (
            <Opcao
              key={n.valor}
              titulo={n.rotulo}
              descricao={n.descricao}
              selecionado={r.atividade === n.valor}
              onPress={() => set('atividade', n.valor)}
            />
          ))}
        </>
      )}

      {passo === 'treino' && (
        <>
          <Pergunta titulo="Você treina?" sub="Quantos dias por semana, em média." />
          <View className="mb-4 flex-row flex-wrap">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
              <Chip key={d} rotulo={d === 0 ? 'Não treino' : `${d}x`} ativo={r.treinoDias === d} onPress={() => set('treinoDias', d)} />
            ))}
          </View>
          {r.treinoDias ? (
            <>
              <Text className="mb-2 text-base font-semibold text-ink">O que você pratica?</Text>
              <Chips opcoes={TREINOS} marcadas={r.treinos} onToggle={(x) => set('treinos', alternar(r.treinos, x))} />
            </>
          ) : null}
        </>
      )}

      {passo === 'alimentacao' && (
        <>
          <Pergunta titulo="Como está sua alimentação hoje?" sub="Sem julgamento: é só para saber de onde partimos." />
          {AVALIACOES_ALIMENTACAO.map((a) => (
            <Opcao key={a.valor} titulo={a.rotulo} descricao={a.descricao} selecionado={r.avaliacao === a.valor} onPress={() => set('avaliacao', a.valor)} />
          ))}
          <Text className="mb-2 mt-3 text-base font-semibold text-ink">Quantas refeições você faz por dia?</Text>
          <View className="flex-row flex-wrap">
            {[2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} rotulo={n === 6 ? '6 ou mais' : String(n)} ativo={r.refeicoes === n} onPress={() => set('refeicoes', n)} />
            ))}
          </View>
          <Text className="mb-2 mt-3 text-base font-semibold text-ink">Você cozinha?</Text>
          <View className="flex-row flex-wrap">
            {OPCOES_COZINHA.map((c) => (
              <Chip key={c.valor} rotulo={c.rotulo} ativo={r.cozinha === c.valor} onPress={() => set('cozinha', c.valor)} />
            ))}
          </View>
        </>
      )}

      {passo === 'rotina' && (
        <>
          <Pergunta titulo="Sua rotina" sub="Usamos para os lembretes de água e para entender seu dia." />
          <Text className="mb-2 text-base font-semibold text-ink">Quanta água você bebe por dia hoje?</Text>
          <View className="mb-3 flex-row flex-wrap">
            {OPCOES_AGUA.map((a) => (
              <Chip key={a.valor} rotulo={a.rotulo} ativo={r.aguaCopos === a.valor} onPress={() => set('aguaCopos', a.valor)} />
            ))}
          </View>
          <Text className="mb-2 text-base font-semibold text-ink">Quantas horas você dorme?</Text>
          <View className="mb-3 flex-row flex-wrap">
            {OPCOES_SONO.map((s) => (
              <Chip key={s.valor} rotulo={s.rotulo} ativo={r.sono === s.valor} onPress={() => set('sono', s.valor)} />
            ))}
          </View>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo rotulo="Costumo acordar às" value={r.acorda} onChangeText={(v) => set('acorda', mascaraHora(v))} keyboardType="number-pad" maxLength={5} />
            </View>
            <View className="flex-1">
              <Campo rotulo="Costumo dormir às" value={r.dorme} onChangeText={(v) => set('dorme', mascaraHora(v))} keyboardType="number-pad" maxLength={5} />
            </View>
          </View>
          {erros.rotina ? <Text className="mb-2 text-sm text-red-600">{erros.rotina}</Text> : null}
          <Cartao>
            <View className="flex-row items-center">
              <Ionicons name="water" size={22} color={cores.agua} />
              <View className="ml-2 flex-1">
                <Text className="text-base font-semibold text-ink">Lembrete para beber água</Text>
                <Text className="text-sm text-ink-muted">
                  {peso
                    ? `Meta de ${fmt(metaAguaMl(peso) / 1000, 1)} L por dia, calculada pelo seu peso.`
                    : 'Meta calculada pelo seu peso.'}
                </Text>
              </View>
              <Switch value={r.lembreteAgua} onValueChange={(v) => set('lembreteAgua', v)} trackColor={{ true: cores.brand, false: cores.linha }} />
            </View>
          </Cartao>
        </>
      )}

      {passo === 'dificuldades' && (
        <>
          <Pergunta titulo="O que mais atrapalha você hoje?" sub="Opcional. Suas lições diárias começam por esses temas." />
          <Chips opcoes={DIFICULDADES} marcadas={r.dificuldades} onToggle={(x) => set('dificuldades', alternar(r.dificuldades, x))} />
        </>
      )}

      {passo === 'restricoes' && (
        <>
          <Pergunta titulo="Alguma restrição ou condição?" sub="Opcional. O plano alimentar respeita o que você marcar." />
          <Chips opcoes={RESTRICOES} marcadas={r.restricoes} onToggle={(x) => set('restricoes', alternar(r.restricoes, x))} />
        </>
      )}

      {passo === 'consentimento' && (
        <>
          <Pergunta titulo="Seus dados de saúde" />
          <Cartao>
            <Text className="text-base leading-6 text-ink">
              Para calcular suas metas, o NutriLens guarda peso, altura, idade, rotina, refeições e fotos dos pratos. Pela
              LGPD esses são dados sensíveis: usamos só para o funcionamento do app, nunca vendemos, e você pode apagar
              tudo em Perfil → Apagar conta.
            </Text>
          </Cartao>
          <Cartao className="bg-amber-50">
            <Text className="text-sm leading-5 text-amber-900">{AVISO_SAUDE}</Text>
          </Cartao>
          <Pressable
            onPress={() => set('consentiu', !r.consentiu)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: r.consentiu }}
            className="mt-2 flex-row items-center"
          >
            <Ionicons name={r.consentiu ? 'checkbox' : 'square-outline'} size={26} color={r.consentiu ? cores.brand : cores.muted} />
            <Text className="ml-3 flex-1 text-base text-ink">Concordo com o uso dos meus dados de saúde para essa finalidade.</Text>
          </Pressable>
        </>
      )}

      {passo === 'meta' && meta && (
        <>
          <Pergunta titulo="Sua meta diária" sub="Calculada com Mifflin-St Jeor, seu nível de atividade, objetivo e ritmo." />
          <Cartao className="items-center">
            <Text className="text-5xl font-bold text-brand-600">{fmt(meta.kcal)}</Text>
            <Text className="text-base text-ink-muted">kcal por dia</Text>
          </Cartao>
          <View className="flex-row">
            <Macro rotulo="Proteína" valor={meta.proteina_g} cor={cores.prot} />
            <Macro rotulo="Carboidrato" valor={meta.carbo_g} cor={cores.carb} />
            <Macro rotulo="Gordura" valor={meta.gordura_g} cor={cores.gord} />
          </View>
          <Cartao>
            <Linha rotulo="Metabolismo basal" valor={`${fmt(meta.tmb)} kcal`} />
            <Linha rotulo="Gasto total estimado" valor={`${fmt(meta.gasto_total)} kcal`} />
            <Linha rotulo="Água (35 ml/kg)" valor={`${fmt(metaAguaMl(peso) / 1000, 1)} L`} />
            {semanasAteMeta ? (
              <Linha rotulo={`Até ${fmt(pesoMeta!, 1)} kg`} valor={`≈ ${semanasAteMeta} semanas`} />
            ) : null}
          </Cartao>
          {primeirasLicoes.length ? (
            <Cartao>
              <Text className="mb-1 text-base font-semibold text-ink">Suas primeiras lições</Text>
              {primeirasLicoes.map((l) => (
                <Text key={l.id} className="text-sm text-ink-muted">• {l.titulo}</Text>
              ))}
            </Cartao>
          ) : null}
          <Text className="text-center text-sm text-ink-muted">Você pode ajustar tudo depois em Perfil.</Text>
        </>
      )}
    </Tela>
  );
}

function Pergunta({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <View className="mb-5">
      <Text className="text-2xl font-bold text-ink">{titulo}</Text>
      {sub ? <Text className="mt-1.5 text-base text-ink-muted">{sub}</Text> : null}
    </View>
  );
}

function Chips({ opcoes, marcadas, onToggle }: { opcoes: string[]; marcadas: string[]; onToggle: (x: string) => void }) {
  return (
    <View className="flex-row flex-wrap">
      {opcoes.map((x) => (
        <Chip key={x} rotulo={x} ativo={marcadas.includes(x)} onPress={() => onToggle(x)} />
      ))}
    </View>
  );
}

function Macro({ rotulo, valor, cor }: { rotulo: string; valor: number; cor: string }) {
  return (
    <View className="mx-1 mb-3 flex-1 items-center rounded-2xl bg-white p-3">
      <View className="mb-1 h-2 w-8 rounded-full" style={{ backgroundColor: cor }} />
      <Text className="text-xl font-bold text-ink">{valor} g</Text>
      <Text className="text-xs text-ink-muted">{rotulo}</Text>
    </View>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-row justify-between py-1.5">
      <Text className="text-ink-muted">{rotulo}</Text>
      <Text className="font-semibold text-ink">{valor}</Text>
    </View>
  );
}
