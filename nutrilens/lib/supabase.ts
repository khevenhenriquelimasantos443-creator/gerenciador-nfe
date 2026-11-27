import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { env } from './env';

export const supabase = createClient(
  env.supabaseUrl || 'https://configure-o-env.supabase.co',
  env.supabaseAnonKey || 'configure-o-env',
  {
    auth: {
      // No web o supabase-js usa localStorage por padrão.
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
      flowType: 'pkce',
    },
  },
);

// No celular, só renova o token com o app em primeiro plano.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Erro amigável para mostrar na tela. */
export function mensagemDeErro(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e && typeof e.message === 'string') {
    const m = e.message;
    if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar.';
    if (/user already registered/i.test(m)) return 'Já existe uma conta com esse e-mail.';
    if (/password should be at least/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/signups? (are|is)? ?(disabled|not allowed)/i.test(m))
      return 'Cadastro por e-mail desativado no servidor. Ative o provedor Email no painel do Supabase.';
    if (/rate limit|too many requests/i.test(m)) return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
    if (/network request failed|failed to fetch/i.test(m)) return 'Sem conexão. Verifique sua internet.';
    return m;
  }
  return 'Algo deu errado. Tente de novo.';
}
