// Jejum intermitente: protocolos e fases aproximadas (conteúdo educativo).

export type Protocolo = '12:12' | '16:8' | '18:6';

export const PROTOCOLOS: { valor: Protocolo; horas: number; rotulo: string; descricao: string }[] = [
  { valor: '12:12', horas: 12, rotulo: '12:12', descricao: '12 h de jejum, 12 h para comer. Bom para começar.' },
  { valor: '16:8', horas: 16, rotulo: '16:8', descricao: '16 h de jejum, 8 h para comer. O mais comum.' },
  { valor: '18:6', horas: 18, rotulo: '18:6', descricao: '18 h de jejum, 6 h para comer. Para quem já tem prática.' },
];

export const horasDoProtocolo = (p: string) => PROTOCOLOS.find((x) => x.valor === p)?.horas ?? 16;

/** Fases aproximadas — variam de pessoa para pessoa. */
export const FASES: { desde: number; titulo: string; texto: string }[] = [
  { desde: 0, titulo: 'Digestão', texto: 'O corpo ainda está usando a energia da última refeição.' },
  { desde: 4, titulo: 'Glicose em queda', texto: 'A glicose da refeição já foi usada e a insulina baixa.' },
  { desde: 12, titulo: 'Uso maior de gordura', texto: 'Com o estoque de glicogênio menor, o corpo usa mais gordura como energia.' },
  { desde: 16, titulo: 'Jejum prolongado', texto: 'Mantenha a hidratação. Se sentir tontura ou mal-estar, interrompa.' },
];

export function faseAtual(horas: number) {
  return [...FASES].reverse().find((f) => horas >= f.desde) ?? FASES[0];
}

export function formatarDuracao(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AVISO_JEJUM =
  'Jejum não é indicado para gestantes, lactantes, menores de 18 anos, pessoas com diabetes em uso de medicação ou com histórico de transtorno alimentar sem acompanhamento profissional.';
