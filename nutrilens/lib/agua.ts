// Lembrete de água: quantos copos por dia (pela meta, que vem do peso) e em que horários.
import { COPO_ML } from './constants';

const MAX_LEMBRETES = 12;

const paraMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
const paraHHMM = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Meta diária de água: 35 ml por kg, em copos de 250 ml, entre 1,5 L e 4 L. */
export function metaAguaMl(pesoKg: number): number {
  return Math.min(4000, Math.max(1500, Math.round((pesoKg * 35) / COPO_ML) * COPO_ML));
}

/**
 * Horários dos lembretes, espalhados entre 30 min depois de acordar e 1 h antes de dormir.
 * Aceita quem dorme depois da meia-noite (ex.: acorda 08:00, dorme 01:00).
 */
export function horariosLembrete(acorda: string, dorme: string, metaMl: number, copoMl = COPO_ML): string[] {
  const inicio = paraMin(acorda) + 30;
  let fim = paraMin(dorme) - 60;
  if (fim <= inicio) fim += 24 * 60;
  const copos = Math.max(1, Math.ceil(metaMl / copoMl));
  const n = Math.min(copos, MAX_LEMBRETES);
  if (n === 1) return [paraHHMM(inicio)];
  const passo = (fim - inicio) / (n - 1);
  return Array.from({ length: n }, (_, i) => paraHHMM(Math.round((inicio + passo * i) / 5) * 5));
}

/** Quanto deveria ter sido bebido até agora (linear entre acordar e dormir). */
export function aguaEsperadaAte(agora: Date, acorda: string, dorme: string, metaMl: number): number {
  const inicio = paraMin(acorda);
  let fim = paraMin(dorme);
  if (fim <= inicio) fim += 24 * 60;
  let atual = agora.getHours() * 60 + agora.getMinutes();
  if (atual < inicio && fim > 24 * 60) atual += 24 * 60;
  const frac = Math.min(1, Math.max(0, (atual - inicio) / (fim - inicio)));
  return Math.round(metaMl * frac);
}
