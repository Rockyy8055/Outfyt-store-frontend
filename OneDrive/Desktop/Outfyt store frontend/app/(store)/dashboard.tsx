import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VictoryArea, VictoryChart, VictoryTheme } from 'victory-native';

import type { DashboardStats, RevenuePoint } from '../../src/services/dashboard-service';
import { fetchDashboardStats, fetchRevenueTrend } from '../../src/services/dashboard-service';
import { useAuth } from '../../src/providers/auth-provider';
import { useStoreProfile } from '../../src/hooks/use-store-profile';
import { useStorePresence } from '../../src/providers/store-presence-provider';

const STAT_CARDS: { key: keyof DashboardStats; title: string; isCurrency?: boolean }[] = [
  { key: 'todayOrders', title: "Today's Orders" },
  { key: 'totalOrders', title: 'Total Orders' },
  { key: 'totalRevenue', title: 'Total Revenue', isCurrency: true },
  { key: 'amountReceived', title: 'Amount Received', isCurrency: true },
  { key: 'pendingAmount', title: 'Pending Amount', isCurrency: true },
  { key: 'inventoryCount', title: 'Inventory Count' }
];

function useDashboardStats(storeId?: string) {
  return useQuery({
    queryKey: ['dashboard-stats', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) return null;
      return fetchDashboardStats(storeId);
    }
  });
}

function useRevenue(storeId?: string) {
  return useQuery({
    queryKey: ['dashboard-revenue', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) return [];
      return fetchRevenueTrend(storeId);
    }
  });
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const {
    data: store,
    isLoading: loadingStore
  } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });

  const { data: stats, isLoading: loadingStats } = useDashboardStats(store?.id);
  const { data: revenuePoints, isLoading: loadingRevenue } = useRevenue(store?.id);
  const {
    isToggleOn,
    isOnline: backendOnline,
    isUpdating: isPresenceUpdating,
    enableToggle,
    disableToggle
  } = useStorePresence();

  const statusLabel = isPresenceUpdating ? 'Updating…' : isToggleOn ? 'Online' : 'Offline';
  const statusCaption = (() => {
    if (isPresenceUpdating) {
      return 'Saving your availability…';
    }
    if (isToggleOn) {
      if (!backendOnline) {
        return 'Syncing availability…';
      }
      return 'Customers can discover your store.';
    }
    return 'Customers cannot see your store.';
  })();

  const chartData = useMemo(
    () =>
      (revenuePoints ?? []).map((point: RevenuePoint) => ({
        x: new Date(point.date),
        y: point.revenue
      })),
    [revenuePoints]
  );

  if (loadingStore || loadingStats) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!store) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.helperText}>Create your store profile to access the dashboard.</Text>
      </View>
    );
  }

  const handleToggleAvailability = async (nextToggleOn: boolean) => {
    try {
      if (nextToggleOn && (store.latitude == null || store.longitude == null)) {
        throw new Error('Add a store location before toggling availability.');
      }

      if (nextToggleOn) {
        await enableToggle();
      } else {
        await disableToggle();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update availability.';
      Alert.alert('Availability update failed', message);
    }
  };

  const confirmToggleAvailability = (nextToggleOn: boolean) => {
    const isGoingOnline = nextToggleOn;
    const title = isGoingOnline ? 'Go online?' : 'Go offline?';
    const message = isGoingOnline
      ? 'Customers will be able to discover your store even if the app is closed.'
      : 'Customers will no longer see your store while offline.';

    Alert.alert(title, message, [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', onPress: () => void handleToggleAvailability(nextToggleOn) }
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.heading}>Welcome back, {store.store_name ?? 'Your store'}</Text>
            <Text style={styles.subheading}>Track store performance in real time.</Text>
          </View>
          <View style={styles.statusToggleContainer}>
            <TouchableOpacity
              style={[
                styles.statusToggle,
                isToggleOn ? styles.statusOnline : styles.statusOffline,
                isPresenceUpdating && styles.statusDisabled
              ]}
              onPress={
                isPresenceUpdating
                  ? undefined
                  : () => {
                      const nextToggleOn = !isToggleOn;
                      confirmToggleAvailability(nextToggleOn);
                    }
              }
              activeOpacity={0.85}
            >
              {isPresenceUpdating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.statusToggleText}>{statusLabel}</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.statusCaption}>{statusCaption}</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          {STAT_CARDS.map((card) => {
            const value = stats ? stats[card.key] : 0;
            const formatted = card.isCurrency
              ? `₹${Number(value ?? 0).toLocaleString('en-IN')}`
              : Number(value ?? 0).toLocaleString('en-IN');
            return (
              <View key={card.key} style={styles.statCard}>
                <Text style={styles.statTitle}>{card.title}</Text>
                <Text style={styles.statValue}>{formatted}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Revenue trend (30 days)</Text>
          {loadingRevenue ? (
            <ActivityIndicator style={styles.chartLoader} />
          ) : chartData.length ? (
            <VictoryChart theme={VictoryTheme.material}>
              <VictoryArea
                interpolation="monotoneX"
                style={{ data: { fill: 'rgba(26, 115, 232, 0.35)', stroke: '#1a73e8', strokeWidth: 2 } }}
                data={chartData}
              />
            </VictoryChart>
          ) : (
            <Text style={styles.helperText}>No revenue data available yet.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  container: {
    padding: 24,
    paddingBottom: 48,
    backgroundColor: '#ffffff'
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1a1f36'
  },
  subheading: {
    marginTop: 6,
    fontSize: 15,
    color: '#4c5c77'
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12
  },
  headerTextGroup: {
    flex: 1,
    paddingRight: 12
  },
  statusToggleContainer: {
    alignItems: 'flex-end',
    gap: 8,
    maxWidth: 180
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 24
  },
  statCard: {
    width: '48%',
    backgroundColor: '#f8f9fb',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  statTitle: {
    fontSize: 13,
    color: '#4c5c77',
    marginBottom: 8
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1f36'
  },
  chartCard: {
    marginTop: 32,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8f9fb',
    padding: 20
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1f36'
  },
  chartLoader: {
    marginTop: 24
  },
  helperText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b'
  },
  statusToggle: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    minWidth: 110,
    alignItems: 'center'
  },
  statusOnline: {
    backgroundColor: '#22c55e'
  },
  statusOffline: {
    backgroundColor: '#ef4444'
  },
  statusDisabled: {
    opacity: 0.6
  },
  statusToggleText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600'
  },
  statusCaption: {
    fontSize: 12,
    textAlign: 'right',
    color: '#64748b'
  }
});
