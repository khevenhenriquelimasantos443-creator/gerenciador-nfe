// Assinaturas via RevenueCat.
//
// Enquanto EXPO_PUBLIC_PAYWALL_ENABLED não for "true", nada aqui é ativado e o
// app trata todo mundo como Premium no cliente (o limite real de fotos continua
// sendo decidido no servidor, pela Edge Function analyze-meal).
//
// No Expo Go o SDK roda em "Preview API mode" (ofertas simuladas). Compra de
// verdade exige development build: `npx eas-cli build --profile development`.
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type PurchasesPackage } from 'react-native-purchases';

import { env } from './env';

export const ENTITLEMENT = 'premium';

let configurado = false;

function chave(): string {
  return Platform.OS === 'ios' ? env.revenueCatIos : env.revenueCatAndroid;
}

export function comprasAtivas(): boolean {
  return env.paywallAtivo && Platform.OS !== 'web' && Boolean(chave());
}

/** Liga o SDK ao usuário do Supabase (o webhook usa esse id para liberar o Premium). */
export async function configurarCompras(userId: string) {
  if (!comprasAtivas()) return;
  try {
    if (!configurado) {
      if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
      Purchases.configure({ apiKey: chave(), appUserID: userId });
      configurado = true;
    } else {
      await Purchases.logIn(userId);
    }
  } catch (e) {
    console.warn('RevenueCat não configurado', e);
  }
}

export async function pacotesDisponiveis(): Promise<PurchasesPackage[]> {
  if (!comprasAtivas()) return [];
  const ofertas = await Purchases.getOfferings();
  return ofertas.current?.availablePackages ?? [];
}

/** Retorna true se o usuário ficou com o Premium ativo. */
export async function comprar(pacote: PurchasesPackage): Promise<boolean> {
  const { customerInfo } = await Purchases.purchasePackage(pacote);
  return Boolean(customerInfo.entitlements.active[ENTITLEMENT]);
}

export async function restaurarCompras(): Promise<boolean> {
  if (!comprasAtivas()) return false;
  const info = await Purchases.restorePurchases();
  return Boolean(info.entitlements.active[ENTITLEMENT]);
}

export async function sairDasCompras() {
  if (comprasAtivas() && configurado) await Purchases.logOut().catch(() => {});
}

/** Erro de compra cancelada pelo usuário não deve aparecer como erro. */
export function compraCancelada(e: unknown): boolean {
  return Boolean(e && typeof e === 'object' && 'userCancelled' in e && e.userCancelled);
}
