import '../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NovaSenha } from '@/components/NovaSenha';
import { Carregando } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { envConfigurado } from '@/lib/env';
import { configurarHandlerNotificacoes, registrarServiceWorker } from '@/lib/lembretes';
import { configurarCompras } from '@/lib/purchases';
import { useProfile } from '@/lib/queries';

SplashScreen.preventAutoHideAsync().catch(() => {});
configurarHandlerNotificacoes();
registrarServiceWorker();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function Rotas() {
  const { session, carregando, recuperandoSenha } = useAuth();
  const perfil = useProfile();
  const logado = Boolean(session);
  const aguardando = carregando || (logado && perfil.isPending);

  useEffect(() => {
    if (!aguardando) SplashScreen.hideAsync().catch(() => {});
  }, [aguardando]);

  useEffect(() => {
    if (session) configurarCompras(session.user.id);
  }, [session]);

  // Link de "esqueci minha senha": a tela de nova senha vem antes de tudo.
  if (recuperandoSenha) return <NovaSenha />;
  if (aguardando) return <Carregando />;

  const onboarding = Boolean(perfil.data?.onboarding_completo);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8FAFC' } }}>
      <Stack.Protected guard={!logado}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={logado && !onboarding}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={logado && onboarding}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="refeicao/resultado" options={{ gestureEnabled: false }} />
        <Stack.Screen name="refeicao/[id]" />
        <Stack.Screen name="busca" />
        <Stack.Screen name="alimento/[id]" />
        <Stack.Screen name="barcode" />
        <Stack.Screen name="peso" />
        <Stack.Screen name="metas" />
        <Stack.Screen name="plano" />
        <Stack.Screen name="jejum" />
        <Stack.Screen name="licoes" />
        <Stack.Screen name="lembretes" />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}

function ConfiguracaoFaltando() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <View className="flex-1 items-center justify-center bg-surface p-8">
      <Text className="text-center text-xl font-bold text-ink">Falta configurar o Supabase</Text>
      <Text className="mt-3 text-center text-base text-ink-muted">
        Copie o arquivo .env.example para .env, preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY e
        reinicie o servidor com npx expo start -c.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {envConfigurado ? (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <Rotas />
          </AuthProvider>
        </QueryClientProvider>
      ) : (
        <ConfiguracaoFaltando />
      )}
    </SafeAreaProvider>
  );
}
