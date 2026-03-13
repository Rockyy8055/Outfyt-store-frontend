import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { StorePresenceProvider } from '../../src/providers/store-presence-provider';

const tabNames = ['dashboard', 'orders', 'inventory', 'wallet', 'profile'] as const;

type TabName = (typeof tabNames)[number];

const TAB_ICON: Record<TabName, keyof typeof Ionicons.glyphMap> = {
  dashboard: 'grid-outline',
  orders: 'reader-outline',
  inventory: 'cube-outline',
  wallet: 'wallet-outline',
  profile: 'person-circle-outline'
};

const FALLBACK_ICON: keyof typeof Ionicons.glyphMap = 'ellipse-outline';

function getTabIcon(routeName: string): keyof typeof Ionicons.glyphMap {
  return TAB_ICON[routeName as TabName] ?? FALLBACK_ICON;
}

export default function StoreLayout() {
  const colorScheme = useColorScheme();

  const tabBarActiveTint = useMemo(() => (colorScheme === 'dark' ? '#4dabf7' : '#1a73e8'), [colorScheme]);
  const tabBarInactiveTint = useMemo(() => (colorScheme === 'dark' ? '#9aa5b1' : '#94a3b8'), [colorScheme]);

  return (
    <StorePresenceProvider>
      <Tabs
        initialRouteName="dashboard"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: tabBarActiveTint,
          tabBarInactiveTintColor: tabBarInactiveTint,
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600'
          },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={getTabIcon(route.name)} size={size} color={color} />
          )
        })}
      >
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="dashboard" options={{ title: 'Dashboard' }} />
        <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
        <Tabs.Screen name="inventory" options={{ title: 'Inventory' }} />
        <Tabs.Screen name="wallet" options={{ title: 'Wallet' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </StorePresenceProvider>
  );
}
