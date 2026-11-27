// Lembretes de água.
// • Celular (Expo): notificações locais diárias, agendadas no aparelho — tocam com o app fechado.
// • Navegador: notificação enquanto o app está aberto (inclusive em outra aba), via service worker.
//   Com o navegador fechado seria preciso push do servidor (ainda não configurado).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { horariosLembrete } from './agua';

const PREFIXO = 'agua-';
const CANAL = 'agua';

const MENSAGENS = [
  'Hora de um copo de água 💧',
  'Pausa rápida: beba um copo de água 💧',
  'Seu corpo agradece: mais um copo de água 💧',
  'Já bebeu água agora? 💧',
];

export const mensagemAgua = (i: number) => MENSAGENS[i % MENSAGENS.length];

export type ConfigLembrete = { ativo: boolean; acorda: string; dorme: string; metaMl: number };

/** Normaliza "07:00:00" (Postgres) para "07:00". */
export const hhmm = (t: string | null | undefined, padrao: string) => (t ? t.slice(0, 5) : padrao);

export function configurarHandlerNotificacoes() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function notificacoesPermitidas(): Promise<boolean> {
  if (Platform.OS === 'web') return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function pedirPermissaoNotificacoes(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/** (Re)agenda os lembretes diários no celular. No navegador não há o que agendar. */
export async function agendarLembretesAgua(cfg: ConfigLembrete): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const agendadas = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    agendadas
      .filter((n) => n.identifier.startsWith(PREFIXO))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (!cfg.ativo || !(await notificacoesPermitidas())) return 0;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Lembretes de água',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const horarios = horariosLembrete(cfg.acorda, cfg.dorme, cfg.metaMl);
  await Promise.all(
    horarios.map((h, i) => {
      const [hour, minute] = h.split(':').map(Number);
      return Notifications.scheduleNotificationAsync({
        identifier: `${PREFIXO}${h}`,
        content: { title: 'NutriLens', body: mensagemAgua(i) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CANAL },
      });
    }),
  );
  return horarios.length;
}

/** Navegador: registra o service worker que exibe as notificações. */
export function registrarServiceWorker() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

/** Navegador: mostra a notificação agora (Android exige o service worker). */
export async function notificarWeb(corpo: string) {
  if (Platform.OS !== 'web' || !(await notificacoesPermitidas())) return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification('NutriLens', { body: corpo, icon: '/favicon.ico', tag: 'agua' });
    else new Notification('NutriLens', { body: corpo, tag: 'agua' });
  } catch {
    // sem suporte: o aviso dentro do app continua aparecendo
  }
}
