import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Botao, Campo, Cartao, Chip, cores, Opcao, Tela } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { AVISO_SAUDE, NIVEIS_ATIVIDADE, OBJETIVOS, RESTRICOES } from '@/lib/constants';
import { brParaISO, dataISO } from '@/lib/dates';
import { env } from '@/lib/env';
import { calcularMeta, fmt, idade } from '@/lib/nutrition';
import { inserirMeta, registrarPeso } from '@/lib/queries';
import { useApp } from '@/lib/store';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import type { NivelAtividade, Objetivo, Sexo } from '@/lib/types';

type Respostas = {
  objetivo: Objetivo | null;
  sexo: Sexo | null;
  nascimento: string; // dd/mm/aaaa
  altura: string;
  peso: string;
  pesoMeta: string;
  atividade: NivelAtividade | null;
  restricoes: string[];
  consentiu: boolean;
};

const PASSOS = ['objetivo', 'sexo', 'nascimento', 'medidas', 'atividade', 'restricoes', 'consentimento', 'meta'] as const;
type Passo = (typeof PASSOS)[number];

function mascaraData(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

const num = (s: string) => Number(s.replace(',', '.'));

export default function Onboarding() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const [i, setI] = useState(0);
  const [r, setR] = useState<Respostas>({
    objetivo: null,
    sexo: null,
    nascimento: '',
    altura: '',
    peso: '',
    pesoMeta: '',
    atividade: null,
    restricoes: [],
    consentiu: false,
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const passo: Passo = PASSOS[i];
  const set = <K extends keyof Respostas>(k: K, v: Respostas[K]) => setR((x) => ({ ...x, [k]: v }));

  const nascISO = brParaISO(r.nascimento);
  const anos = nascISO ? idade(nascISO) : null;
  const altura = num(r.altura);
  const peso = num(r.peso);
  const pesoMeta = r.pesoMeta ? num(r.pesoMeta) : null;

  const errosPasso: Partial<Record<Passo, string | null>> = {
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
      null,
  };

  const podeAvancar: Record<Passo, boolean> = {
    objetivo: Boolean(r.objetivo),
    sexo: Boolean(r.sexo),
    nascimento: Boolean(nascISO) && !errosPasso.nascimento,
    medidas: Boolean(r.altura && r.peso) && !errosPasso.medidas,
    atividade: Boolean(r.atividade),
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
    });
  }, [r.sexo, r.atividade, r.objetivo, anos, altura, peso]);

  async function concluir() {
    if (!meta || !session || !nascISO) return;
    setSalvando(true);
    setErro(null);
    try {
      const hoje = dataISO();
      await registrarPeso({ data: hoje, peso_kg: peso, cintura_cm: null, gordura_pct: null });
      await inserirMeta({
        kcal: meta.kcal,
        proteina_g: meta.proteina_g,
        carbo_g: meta.carbo_g,
        gordura_g: meta.gordura_g,
        agua_ml: meta.agua_ml,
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
          restricoes: r.restricoes,
          consentimento_saude_em: new Date().toISOString(),
          onboarding_completo: true,
        })
        .eq('id', session.user.id);
      if (error) throw error;
      // Ao recarregar o perfil, o guard do layout raiz leva para as abas.
      // Fim do onboarding = paywall (quando ativo); a aba Hoje abre ao entrar.
      if (env.paywallAtivo) useApp.getState().setPaywallPendente(true);
      await qc.invalidateQueries({ queryKey: ['profile'] });
    } catch (e) {
      setErro(mensagemDeErro(e));
      setSalvando(false);
    }
  }

  const ultimo = i === PASSOS.length - 1;

  return (
    <Tela
      rodape={
        <>
          {erro ? <Text className="mb-2 text-center text-sm text-red-600">{erro}</Text> : null}
          <Botao
            titulo={ultimo ? 'Começar a usar' : 'Continuar'}
            desabilitado={!podeAvancar[passo]}
            carregando={salvando}
            onPress={() => (ultimo ? concluir() : setI(i + 1))}
          />
        </>
      }
    >
      <View className="mb-6 flex-row items-center">
        <Pressable
          onPress={() => (i > 0 ? setI(i - 1) : supabase.auth.signOut())}
          accessibilityLabel={i > 0 ? 'Voltar' : 'Sair'}
          className="-ml-2 p-2"
        >
          <Ionicons name={i > 0 ? 'chevron-back' : 'close'} size={24} color={cores.ink} />
        </Pressable>
        <View className="ml-2 h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <View className="h-2 rounded-full bg-brand-500" style={{ width: `${((i + 1) / PASSOS.length) * 100}%` }} />
        </View>
        <Text className="ml-3 text-sm text-ink-muted">
          {i + 1}/{PASSOS.length}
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

      {passo === 'sexo' && (
        <>
          <Pergunta
            titulo="Qual seu sexo biológico?"
            sub="A fórmula de gasto calórico (Mifflin-St Jeor) é diferente para cada um."
          />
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
            erro={errosPasso.nascimento}
          />
          {anos != null && !errosPasso.nascimento ? <Text className="text-ink-muted">{anos} anos</Text> : null}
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
              placeholder="65"
              sufixo="kg"
            />
          ) : null}
          {errosPasso.medidas ? <Text className="text-sm text-red-600">{errosPasso.medidas}</Text> : null}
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

      {passo === 'restricoes' && (
        <>
          <Pergunta titulo="Alguma restrição ou condição?" sub="Opcional. Ajuda nas sugestões futuras." />
          <View className="flex-row flex-wrap">
            {RESTRICOES.map((x) => (
              <Chip
                key={x}
                rotulo={x}
                ativo={r.restricoes.includes(x)}
                onPress={() =>
                  set('restricoes', r.restricoes.includes(x) ? r.restricoes.filter((y) => y !== x) : [...r.restricoes, x])
                }
              />
            ))}
          </View>
        </>
      )}

      {passo === 'consentimento' && (
        <>
          <Pergunta titulo="Seus dados de saúde" />
          <Cartao>
            <Text className="text-base leading-6 text-ink">
              Para calcular suas metas, o NutriLens guarda peso, altura, idade, refeições e fotos dos pratos. Pela LGPD
              esses são dados sensíveis: usamos só para o funcionamento do app, nunca vendemos, e você pode apagar tudo
              em Perfil → Apagar conta.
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
            <Text className="ml-3 flex-1 text-base text-ink">
              Concordo com o uso dos meus dados de saúde para essa finalidade.
            </Text>
          </Pressable>
        </>
      )}

      {passo === 'meta' && meta && (
        <>
          <Pergunta titulo="Sua meta diária" sub="Calculada com Mifflin-St Jeor, seu nível de atividade e objetivo." />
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
            <Linha rotulo="Água" valor={`${fmt(meta.agua_ml / 1000, 1)} L`} />
          </Cartao>
          <Text className="text-center text-sm text-ink-muted">Você pode ajustar essas metas depois em Perfil.</Text>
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
