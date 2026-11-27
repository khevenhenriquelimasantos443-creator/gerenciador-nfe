import * as AppleAuthentication from 'expo-apple-authentication';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { Botao, Campo, Tela } from '@/components/ui';
import { appleDisponivel, entrarComApple, entrarComEmail, entrarComGoogle, recuperarSenha } from '@/lib/auth';
import { erroDoLink, mensagemDeErro } from '@/lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  // Ex.: link de confirmação/nova senha expirado
  const [erro, setErro] = useState<string | null>(erroDoLink ? mensagemDeErro({ message: erroDoLink }) : null);
  const [carregando, setCarregando] = useState<'email' | 'google' | 'apple' | null>(null);
  const [apple, setApple] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve(appleDisponivel()).then((ok) => setApple(Boolean(ok)));
  }, []);

  async function executar(tipo: 'email' | 'google' | 'apple', fn: () => Promise<void>) {
    setErro(null);
    setCarregando(tipo);
    try {
      await fn();
    } catch (e) {
      // Usuário cancelou o login da Apple: não é erro.
      if (!(e && typeof e === 'object' && 'code' in e && e.code === 'ERR_REQUEST_CANCELED')) setErro(mensagemDeErro(e));
    } finally {
      setCarregando(null);
    }
  }

  async function esqueci() {
    if (!email.includes('@')) {
      setErro('Digite seu e-mail acima para receber o link de nova senha.');
      return;
    }
    try {
      await recuperarSenha(email);
      const msg = 'Se existir uma conta com esse e-mail, você vai receber um link para criar uma nova senha. Abra o link neste mesmo aparelho.';
      setErro(null);
      Alert.alert('Pronto', msg); // no navegador o Alert não aparece; o aviso abaixo sim
      setAviso(msg);
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  return (
    <Tela>
      <View className="mb-8 mt-10 items-center">
        <View className="mb-3 h-16 w-16 items-center justify-center rounded-3xl bg-brand-500">
          <Text className="text-3xl">🥗</Text>
        </View>
        <Text className="text-3xl font-bold text-ink">NutriLens</Text>
        <Text className="mt-1 text-center text-base text-ink-muted">Tire uma foto do prato e saiba o que está comendo.</Text>
      </View>

      <Campo
        rotulo="E-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="voce@email.com"
      />
      <Campo
        rotulo="Senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoComplete="password"
        placeholder="Sua senha"
        onSubmitEditing={() => executar('email', () => entrarComEmail(email, senha))}
      />
      {erro ? <Text className="mb-3 text-sm text-red-600">{erro}</Text> : null}
      {aviso ? <Text className="mb-3 text-sm text-brand-700">{aviso}</Text> : null}

      <Botao
        titulo="Entrar"
        carregando={carregando === 'email'}
        desabilitado={!email || senha.length < 6}
        onPress={() => executar('email', () => entrarComEmail(email, senha))}
      />
      <Pressable onPress={esqueci} className="mt-3 items-center p-2">
        <Text className="text-sm font-medium text-brand-600">Esqueci minha senha</Text>
      </Pressable>

      <View className="my-5 flex-row items-center">
        <View className="h-px flex-1 bg-slate-200" />
        <Text className="mx-3 text-sm text-ink-faint">ou</Text>
        <View className="h-px flex-1 bg-slate-200" />
      </View>

      <Botao
        titulo="Entrar com Google"
        variante="secundario"
        icone="logo-google"
        carregando={carregando === 'google'}
        onPress={() => executar('google', entrarComGoogle)}
      />
      {apple && Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={16}
          style={{ height: 52, marginTop: 10 }}
          onPress={() => executar('apple', entrarComApple)}
        />
      ) : null}

      <View className="mt-8 flex-row justify-center">
        <Text className="text-base text-ink-muted">Ainda não tem conta? </Text>
        <Link href="/cadastro" className="text-base font-semibold text-brand-600">
          Criar conta
        </Link>
      </View>
    </Tela>
  );
}
