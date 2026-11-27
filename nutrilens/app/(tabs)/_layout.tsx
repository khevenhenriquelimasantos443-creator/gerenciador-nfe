import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { type ColorValue, Pressable, View } from 'react-native';

import { cores, type NomeIcone } from '@/components/ui';
import { useLembretesAgua } from '@/lib/useLembretesAgua';

function icone(nome: NomeIcone, ativo: NomeIcone) {
  // eslint-disable-next-line react/display-name
  return ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Ionicons name={focused ? ativo : nome} size={24} color={color as string} />
  );
}

export default function TabsLayout() {
  useLembretesAgua();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.brand,
        tabBarInactiveTintColor: cores.faint,
        tabBarStyle: { borderTopColor: cores.linha, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarIcon: icone('today-outline', 'today') }} />
      <Tabs.Screen name="diario" options={{ title: 'Diário', tabBarIcon: icone('calendar-outline', 'calendar') }} />
      <Tabs.Screen
        name="camera"
        options={{
          title: 'Registrar',
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: 'Abrir câmera para registrar refeição',
          // Botão central elevado que abre a câmera direto
          tabBarButton: ({ onPress, accessibilityState }) => (
            <Pressable
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={accessibilityState}
              accessibilityLabel="Abrir câmera para registrar refeição"
              className="flex-1 items-center"
            >
              <View
                className="-mt-6 h-16 w-16 items-center justify-center rounded-full bg-brand-500 active:bg-brand-600"
                style={{ shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
              >
                <Ionicons name="camera" size={30} color="#fff" />
              </View>
            </Pressable>
          ),
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tabs.Screen name="planos" options={{ title: 'Planos', tabBarIcon: icone('restaurant-outline', 'restaurant') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person-outline', 'person') }} />
    </Tabs>
  );
}
