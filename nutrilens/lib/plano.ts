import { env } from './env';
import { useProfile } from './queries';

/**
 * Premium no cliente. Com o paywall desligado (app gratuito), tudo fica
 * liberado na interface. O limite de fotos é decidido pelo servidor.
 */
export function usePremium(): boolean {
  const perfil = useProfile();
  return !env.paywallAtivo || perfil.data?.plano === 'premium';
}
