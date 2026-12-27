import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/lib/theme';

// Ícones simples em texto para não depender de pacotes extras; troque por @expo/vector-icons se quiser.
const icon = (glyph: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#15171B', borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Coleção', tabBarIcon: icon('▤') }} />
      <Tabs.Screen name="scan" options={{ title: 'Escanear', tabBarIcon: icon('◎') }} />
      <Tabs.Screen name="sets" options={{ title: 'Coleções', tabBarIcon: icon('▦') }} />
    </Tabs>
  );
}
