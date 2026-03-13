import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStoreOrdersRealtime, RealtimeOrder } from '../hooks/useStoreOrdersRealtime';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../services/supabase';
import { formatIndianCurrency } from '../utils/currency';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#FEF3C7', text: '#92400E' },
  confirmed: { bg: '#DBEAFE', text: '#1E40AF' },
  preparing: { bg: '#EDE9FE', text: '#5B21B6' },
  ready: { bg: '#D1FAE5', text: '#065F46' },
  delivered: { bg: '#D1FAE5', text: '#065F46' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B' },
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready for Pickup',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const NEXT_STATUS: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'delivered',
};

export default function StoreOrdersScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { user } = useAuthStore();
  
  // Get storeId from user profile (store owner)
  const storeId = (user as any)?.storeId || (user as any)?.store_id;
  
  const {
    orders,
    newOrderReceived,
    latestOrder,
    clearNewOrderNotification,
    isConnected,
    refreshOrders,
  } = useStoreOrdersRealtime(storeId);

  const [refreshing, setRefreshing] = React.useState(false);
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  // Show alert when new order arrives
  useEffect(() => {
    if (newOrderReceived && latestOrder) {
      // Pulse animation
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 150,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ]).start();

      Alert.alert(
        '🔔 New Order Received!',
        `Order #${latestOrder.id.slice(0, 8).toUpperCase()}\nTotal: ${formatIndianCurrency(latestOrder.total_amount)}`,
        [
          { text: 'View', onPress: () => clearNewOrderNotification() },
          { text: 'Dismiss', style: 'cancel', onPress: () => clearNewOrderNotification() },
        ]
      );
    }
  }, [newOrderReceived, latestOrder]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshOrders();
    setRefreshing(false);
  }, [refreshOrders]);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      Alert.alert('Error', `Failed to update order: ${error.message}`);
    }
  };

  const handleStatusUpdate = (order: RealtimeOrder) => {
    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) {
      Alert.alert('Info', 'Order cannot be updated further');
      return;
    }

    Alert.alert(
      'Update Order Status',
      `Mark order as "${STATUS_LABELS[nextStatus]}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: () => updateOrderStatus(order.id, nextStatus),
        },
      ]
    );
  };

  const renderOrder = ({ item }: { item: RealtimeOrder }) => {
    const statusColor = STATUS_COLORS[item.status] || STATUS_COLORS.pending;
    const statusLabel = STATUS_LABELS[item.status] || item.status;
    const nextStatus = NEXT_STATUS[item.status];

    return (
      <Animated.View style={[styles.orderCard, { transform: [{ scale: scaleAnim }] }]}>
        <View style={[styles.orderHeader, { backgroundColor: theme.components.card.background }]}>
          <View style={styles.orderInfo}>
            <Text style={[styles.orderId, { color: theme.colors.text.primary }]}>
              #{item.id.slice(0, 8).toUpperCase()}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
              <Text style={[styles.statusText, { color: statusColor.text }]}>
                {statusLabel}
              </Text>
            </View>
          </View>
          <Text style={[styles.orderTime, { color: theme.colors.text.muted }]}>
            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>

        <View style={[styles.orderBody, { backgroundColor: theme.components.card.background }]}>
          <View style={styles.orderRow}>
            <Ionicons name="card-outline" size={16} color={theme.colors.text.muted} />
            <Text style={[styles.orderLabel, { color: theme.colors.text.muted }]}>Payment:</Text>
            <Text style={[styles.orderValue, { color: theme.colors.text.primary }]}>
              {item.payment_method} ({item.payment_status})
            </Text>
          </View>

          <View style={styles.orderRow}>
            <Ionicons name="cash-outline" size={16} color={theme.colors.accent} />
            <Text style={[styles.orderLabel, { color: theme.colors.text.muted }]}>Total:</Text>
            <Text style={[styles.orderTotal, { color: theme.colors.accent }]}>
              {formatIndianCurrency(item.total_amount)}
            </Text>
          </View>

          {item.items && Array.isArray(item.items) && (
            <View style={styles.itemsSection}>
              <Text style={[styles.itemsTitle, { color: theme.colors.text.muted }]}>
                Items ({item.items.length})
              </Text>
              {item.items.slice(0, 3).map((it: any, idx: number) => (
                <Text key={idx} style={[styles.itemText, { color: theme.colors.text.primary }]}>
                  {it.quantity}x {it.name || it.productName || 'Item'}
                </Text>
              ))}
              {item.items.length > 3 && (
                <Text style={[styles.moreItems, { color: theme.colors.text.muted }]}>
                  +{item.items.length - 3} more
                </Text>
              )}
            </View>
          )}
        </View>

        {nextStatus && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.accent }]}
            onPress={() => handleStatusUpdate(item)}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>
              Mark as {STATUS_LABELS[nextStatus]}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#fff" />
          </TouchableOpacity>
        )}
      </Animated.View>
    );
  };

  if (!storeId) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.surfaces.background, paddingTop: insets.top }]}>
        <Ionicons name="storefront-outline" size={64} color={theme.colors.text.muted} />
        <Text style={[styles.noStoreText, { color: theme.colors.text.muted }]}>
          No store associated with your account
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaces.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: theme.colors.text.primary }]}>Orders</Text>
          <View style={[styles.connectionBadge, { backgroundColor: isConnected ? '#10B981' : '#EF4444' }]}>
            <Text style={styles.connectionText}>
              {isConnected ? 'Live' : 'Offline'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.refreshButton, { borderColor: theme.components.card.border }]}
          onPress={refreshOrders}
        >
          <Ionicons name="refresh" size={20} color={theme.colors.text.primary} />
        </TouchableOpacity>
      </View>

      {/* New Order Banner */}
      {newOrderReceived && latestOrder && (
        <TouchableOpacity
          style={[styles.newOrderBanner, { backgroundColor: theme.colors.accent }]}
          onPress={clearNewOrderNotification}
          activeOpacity={0.9}
        >
          <Ionicons name="notifications" size={20} color="#fff" />
          <View style={styles.bannerText}>
            <Text style={styles.bannerTitle}>New Order!</Text>
            <Text style={styles.bannerSubtitle}>
              #{latestOrder.id.slice(0, 8).toUpperCase()} • {formatIndianCurrency(latestOrder.total_amount)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      )}

      {/* Orders List */}
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.accent}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color={theme.colors.text.muted} />
            <Text style={[styles.emptyText, { color: theme.colors.text.muted }]}>
              No orders yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.text.muted }]}>
              Orders will appear here in real-time
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  connectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  connectionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    gap: 12,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: '#fff',
    fontSize: 13,
    opacity: 0.9,
    marginTop: 2,
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  orderCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  orderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderTime: {
    fontSize: 13,
  },
  orderBody: {
    padding: 14,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  orderLabel: {
    fontSize: 14,
  },
  orderValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: '700',
  },
  itemsSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  itemsTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemText: {
    fontSize: 13,
    marginBottom: 2,
  },
  moreItems: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    gap: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 4,
  },
  noStoreText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
});
