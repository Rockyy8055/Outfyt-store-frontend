import { View, Text, StyleSheet, ActivityIndicator, FlatList, ListRenderItem } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../src/providers/auth-provider';
import { useStoreProfile } from '../../src/hooks/use-store-profile';
import { useStoreWallet, useStorePayouts } from '../../src/hooks/use-wallet';
import { formatCurrency, formatDateTime } from '../../src/utils/format';
import { PAYOUT_STATUS_LABELS } from '../../src/constants/wallet';
import type { Payout } from '../../src/types';

export default function WalletScreen() {
  const { user } = useAuth();
  const { data: store, isLoading: loadingStore } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });
  const { data: wallet, isLoading: loadingWallet } = useStoreWallet(store?.id);
  const { data: payouts, isLoading: loadingPayouts } = useStorePayouts(store?.id);

  const isLoading = loadingStore || loadingWallet;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!wallet) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Wallet unavailable</Text>
          <Text style={styles.emptySubtitle}>
            Your wallet will appear here once you start receiving orders and payouts.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.wrapper}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Revenue</Text>
              <Text style={styles.summaryValue}>{formatCurrency(wallet.total_earnings)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Amount Received</Text>
              <Text style={styles.summaryValue}>{formatCurrency(wallet.amount_received)}</Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItemFull}>
              <Text style={styles.summaryLabel}>Pending Amount</Text>
              <Text style={[styles.summaryValue, styles.pendingValue]}>{formatCurrency(wallet.pending_amount)}</Text>
            </View>
          </View>
          <Text style={styles.summaryFooter}>Updated {formatDateTime(wallet.updated_at)}</Text>
        </View>

        <Text style={styles.sectionTitle}>Recent payouts</Text>
        {loadingPayouts ? (
          <ActivityIndicator style={styles.loader} />
        ) : payouts?.length ? (
          <FlatList
            data={payouts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.payoutList}
            renderItem={renderPayout}
          />
        ) : (
          <View style={styles.emptyStateCard}>
            <Text style={styles.emptyTitle}>No payouts yet</Text>
            <Text style={styles.emptySubtitle}>Completed orders will appear as payouts once processed.</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const renderPayout: ListRenderItem<Payout> = ({ item }) => {
  const statusMeta = PAYOUT_STATUS_LABELS[item.status] ?? PAYOUT_STATUS_LABELS.PENDING;
  return (
    <View style={styles.payoutCard}>
      <View style={styles.payoutHeader}>
        <Text style={styles.payoutAmount}>{formatCurrency(item.amount)}</Text>
        <Text style={[styles.payoutStatus, { color: statusMeta.color }]}>{statusMeta.label}</Text>
      </View>
      <Text style={styles.payoutMeta}>Requested {formatDateTime(item.created_at)}</Text>
      {item.processed_on ? <Text style={styles.payoutMeta}>Processed {formatDateTime(item.processed_on)}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  wrapper: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 24
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1f36'
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 15,
    color: '#4c5c77',
    textAlign: 'center'
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8f9fb',
    padding: 20,
    marginBottom: 24
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 16
  },
  summaryItem: {
    flex: 1
  },
  summaryItemFull: {
    flex: 1
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4c5c77'
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1f36'
  },
  pendingValue: {
    color: '#b45309'
  },
  summaryFooter: {
    marginTop: 20,
    fontSize: 13,
    color: '#64748b'
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36'
  },
  loader: {
    marginTop: 16
  },
  payoutList: {
    paddingVertical: 16,
    gap: 16
  },
  payoutCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    backgroundColor: '#f8f9fb'
  },
  payoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  payoutAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36'
  },
  payoutStatus: {
    fontSize: 14,
    fontWeight: '600'
  },
  payoutMeta: {
    marginTop: 6,
    fontSize: 13,
    color: '#4c5c77'
  },
  emptyStateCard: {
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    backgroundColor: '#f8f9fb'
  }
});
