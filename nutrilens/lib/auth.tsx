import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import { makeRedirectUri } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { createContext, type PropsWithChildren, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { abertoPorRecuperacao, supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

type AuthCtx = {
  session: Session | null;
  carregando: boolean;
  /** Entrou pelo link de recuperação: mostrar a tela de nova senha. */
  recuperandoSenha: boolean;
  concluirRecuperacao: () => void;
};
const Ctx = createContext<AuthCtx>({
  session: null,
  carregando: true,
  recuperandoSenha: false,
  concluirRecuperacao: () => {},
});

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recuperandoSenha, setRecuperandoSenha] = useState(abertoPorRecuperacao);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setCarregando(false));
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSession(s);
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <Ctx.Provider
      value={{ session, carregando, recuperandoSenha, concluirRecuperacao: () => setRecuperandoSenha(false) }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

export function useUserId(): string {
  const { session } = useAuth();
  if (!session) throw new Error('useUserId usado fora de uma tela logada');
  return session.user.id;
}

export async function entrarComEmail(email: string, senha: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw error;
}

/** Retorna true se a conta já entrou logada (confirmação de e-mail desligada). */
export async function cadastrar(nome: string, email: string, senha: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: senha,
    options: { data: { nome: nome.trim() }, emailRedirectTo: urlRetorno() },
  });
  if (error) throw error;
  return Boolean(data.session);
}

export async function recuperarSenha(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: urlRetorno() });
  if (error) throw error;
}

/** URL para onde o Supabase devolve o usuário depois do login social. */
export function urlRetorno(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  // Expo Go: exp://IP:8081/--/auth ; build: nutrilens://auth
  return makeRedirectUri({ scheme: 'nutrilens', path: 'auth' });
}

export async function entrarComGoogle() {
  const redirectTo = urlRetorno();
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) throw error;
    return;
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const resultado = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (resultado.type !== 'success') return; // usuário fechou o navegador
  const url = new URL(resultado.url);
  const code = url.searchParams.get('code');
  if (code) {
    const { error: e } = await supabase.auth.exchangeCodeForSession(code);
    if (e) throw e;
    return;
  }
  const erro = url.searchParams.get('error_description');
  if (erro) throw new Error(erro);
}

export const appleDisponivel = () => Platform.OS === 'ios' && AppleAuthentication.isAvailableAsync();

export async function entrarComApple() {
  const nonce = Crypto.randomUUID();
  const nonceHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  const cred = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: nonceHash,
  });
  if (!cred.identityToken) throw new Error('A Apple não retornou o token de login.');
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: cred.identityToken,
    nonce,
  });
  if (error) throw error;
  // A Apple só envia o nome no primeiro login.
  const nome = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
  if (nome && data.user) {
    await supabase.from('profiles').update({ nome }).eq('id', data.user.id).is('nome', null);
  }
}

export async function definirNovaSenha(senha: string) {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) throw error;
}

export async function sair() {
  await supabase.auth.signOut();
}
