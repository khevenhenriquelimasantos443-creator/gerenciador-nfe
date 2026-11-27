import type { TipoRefeicao } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Data local no formato YYYY-MM-DD (o diário usa o dia do usuário, não UTC). */
export function dataISO(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function deISO(s: string): Date {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(s: string, dias: number): string {
  const d = deISO(s);
  d.setDate(d.getDate() + dias);
  return dataISO(d);
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_LONGOS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
export const DIAS_CURTOS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** "Hoje", "Ontem" ou "quinta, 27 de nov". */
export function rotuloDia(s: string, hoje: string = dataISO()): string {
  if (s === hoje) return 'Hoje';
  if (s === somarDias(hoje, -1)) return 'Ontem';
  const d = deISO(s);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function dataCurta(s: string): string {
  const d = deISO(s);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/** Sugere o tipo de refeição pelo horário. */
export function tipoPorHorario(d: Date = new Date()): TipoRefeicao {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 10.5) return 'cafe';
  if (h >= 10.5 && h < 15) return 'almoco';
  if (h >= 15 && h < 18.5) return 'lanche';
  if (h >= 18.5 && h < 22.5) return 'jantar';
  return 'extra';
}

/** dd/mm/aaaa → YYYY-MM-DD (ou null se inválida). */
export function brParaISO(s: string): string | null {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mes, a] = m.map(Number);
  const dt = new Date(a, mes - 1, d);
  if (dt.getFullYear() !== a || dt.getMonth() !== mes - 1 || dt.getDate() !== d) return null;
  return dataISO(dt);
}

/** Máscara HH:MM para campos de hora. */
export function mascaraHora(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}

export const horaValida = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
