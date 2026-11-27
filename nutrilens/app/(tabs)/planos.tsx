import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { Cartao, cores, type NomeIcone, Tela, Titulo } from '@/components/ui';

const EM_BREVE: { icone: NomeIcone; titulo: string; texto: string }[] = [
  { icone: 'calendar', titulo: 'Plano alimentar semanal', texto: 'Cardápio montado para a sua meta e restrições.' },
  { icone: 'book', titulo: 'Receitas', texto: 'Receitas com macros calculados, filtradas pelo seu objetivo.' },
  { icone: 'timer', titulo: 'Jejum intermitente', texto: 'Timer com protocolos 12:12, 16:8 e 18:6.' },
  { icone: 'cart', titulo: 'Lista de compras', texto: 'Gerada a partir do plano, com estimativa em R$.' },
  { icone: 'school', titulo: 'Lições diárias', texto: 'Conteúdos curtos sobre hábitos e nutrição.' },
];

export default function Planos() {
  return (
    <Tela>
      <Titulo sub="Essas funções chegam nas próximas versões.">Planos</Titulo>
      {EM_BREVE.map((f) => (
        <Cartao key={f.titulo}>
          <View className="flex-row items-center">
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-brand-50">
              <Ionicons name={f.icone} size={22} color={cores.brand} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center">
                <Text className="text-base font-semibold text-ink">{f.titulo}</Text>
                <View className="ml-2 rounded-full bg-slate-100 px-2 py-0.5">
                  <Text className="text-[10px] font-semibold uppercase text-ink-muted">Em breve</Text>
                </View>
              </View>
              <Text className="mt-0.5 text-sm text-ink-muted">{f.texto}</Text>
            </View>
          </View>
        </Cartao>
      ))}
    </Tela>
  );
}
