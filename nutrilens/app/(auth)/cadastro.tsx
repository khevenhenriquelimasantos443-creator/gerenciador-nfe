import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Botao, Cabecalho, Campo, Tela } from '@/components/ui';
import { cadastrar } from '@/lib/auth';
import { mensagemDeErro } from '@/lib/supabase';

export default function Cadastro() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  const valido = nome.trim().length >= 2 && /\S+@\S+\.\S+/.test(email) && senha.length >= 6;

  async function enviar() {
    setErro(null);
    setCarregando(true);
    try {
      const logou = await cadastrar(nome, email, senha);
      if (!logou) setConfirmar(true); // projeto exige confirmação por e-mail
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setCarregando(false);
    }
  }

  if (confirmar) {
    return (
      <Tela>
        <View className="mt-16 items-center">
          <Text className="text-5xl">📬</Text>
          <Text className="mt-4 text-center text-2xl font-bold text-ink">Confira seu e-mail</Text>
          <Text className="mt-2 text-center text-base text-ink-muted">
            Enviamos um link de confirmação para {email}. Depois de confirmar, volte e entre com sua senha.
          </Text>
          <Botao titulo="Voltar para o login" className="mt-8 self-stretch" onPress={() => router.back()} />
        </View>
      </Tela>
    );
  }

  return (
    <Tela>
      <Cabecalho titulo="Criar conta" onVoltar={() => router.back()} />
      <Campo rotulo="Como quer ser chamado(a)?" value={nome} onChangeText={setNome} autoComplete="name" placeholder="Seu nome" />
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
        autoComplete="new-password"
        placeholder="Mínimo de 6 caracteres"
      />
      {erro ? <Text className="mb-3 text-sm text-red-600">{erro}</Text> : null}
      <Botao titulo="Criar conta" carregando={carregando} desabilitado={!valido} onPress={enviar} />
      <Text className="mt-4 text-center text-xs text-ink-faint">
        Ao criar a conta você concorda com o tratamento dos seus dados conforme a LGPD. Você pode apagar a conta a
        qualquer momento no Perfil.
      </Text>
    </Tela>
  );
}
