import { useState } from 'react';
import { Text, View } from 'react-native';

import { definirNovaSenha, useAuth } from '@/lib/auth';
import { mensagemDeErro } from '@/lib/supabase';

import { Botao, Campo, Tela } from './ui';

/** Mostrada quando o app abre pelo link de "esqueci minha senha". */
export function NovaSenha() {
  const { concluirRecuperacao, session } = useAuth();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [pronto, setPronto] = useState(false);

  const erroForm =
    senha && senha.length < 6
      ? 'A senha precisa ter pelo menos 6 caracteres.'
      : confirmacao && senha !== confirmacao
        ? 'As senhas não são iguais.'
        : null;

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      await definirNovaSenha(senha);
      setPronto(true);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  }

  if (pronto) {
    return (
      <Tela>
        <View className="mt-16 items-center">
          <Text className="text-5xl">✅</Text>
          <Text className="mt-4 text-center text-2xl font-bold text-ink">Senha alterada</Text>
          <Text className="mt-2 text-center text-base text-ink-muted">Você já está conectado com a nova senha.</Text>
          <Botao titulo="Continuar" className="mt-8 self-stretch" onPress={concluirRecuperacao} />
        </View>
      </Tela>
    );
  }

  return (
    <Tela>
      <View className="mb-6 mt-10">
        <Text className="text-2xl font-bold text-ink">Criar nova senha</Text>
        <Text className="mt-1 text-base text-ink-muted">
          {session?.user.email ? `Para ${session.user.email}` : 'Abrindo o link do e-mail…'}
        </Text>
      </View>
      <Campo
        rotulo="Nova senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoComplete="new-password"
        placeholder="Mínimo de 6 caracteres"
      />
      <Campo
        rotulo="Repita a nova senha"
        value={confirmacao}
        onChangeText={setConfirmacao}
        secureTextEntry
        autoComplete="new-password"
        erro={erroForm}
      />
      {erro ? <Text className="mb-3 text-sm text-red-600">{erro}</Text> : null}
      <Botao
        titulo="Salvar nova senha"
        carregando={salvando}
        desabilitado={!session || senha.length < 6 || senha !== confirmacao}
        onPress={salvar}
      />
      {!session ? (
        <Text className="mt-4 text-center text-sm text-ink-muted">
          Se esta tela não sair de “Abrindo o link…”, o link pode ter expirado. Peça um novo em “Esqueci minha senha”.
        </Text>
      ) : null}
    </Tela>
  );
}
