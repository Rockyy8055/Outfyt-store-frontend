import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../src/providers/auth-provider';
import { useStoreProfile } from '../../src/hooks/use-store-profile';
import { useStoreOrders, useOrdersRealtime } from '../../src/hooks/use-store-orders';
import { formatCurrency, formatDateTime } from '../../src/utils/format';
import {
  getNextOrderStatus,
  isOrderTerminal,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS
} from '../../src/constants/orders';
import type { Order, OrderStatus } from '../../src/types';
import { updateOrderStatus, updatePaymentStatus } from '../../src/services/order-service';

const STATUS_FILTERS: (OrderStatus | 'ALL')[] = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'REJECTED'
];

export default function OrdersScreen() {
  const { user } = useAuth();
  const {
    data: store,
    isLoading: loadingStore
  } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });

  const {
    data: orders,
    isLoading,
    isRefetching,
    refetch
  } = useStoreOrders(store?.id);

  useOrdersRealtime(store?.id);

  const [selectedStatus, setSelectedStatus] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [mutatingOrderId, setMutatingOrderId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    if (selectedStatus === 'ALL') return orders;
    return orders.filter((order) => order.status === selectedStatus);
  }, [orders, selectedStatus]);

  const handleAdvanceStatus = async (order: Order) => {
    const nextStatus = getNextOrderStatus(order.status);
    if (!nextStatus) {
      Alert.alert('Status update', 'This order is already completed.');
      return;
    }

    try {
      setMutatingOrderId(order.id);
      await updateOrderStatus(order.id, nextStatus);
      await refetch();
      Alert.alert('Success', `Order moved to ${ORDER_STATUS_LABELS[nextStatus]}.`);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update order status.');
    } finally {
      setMutatingOrderId(null);
    }
  };

  const handleRejectSubmit = async () => {
    if (!detailOrder) return;
    if (!rejectReason.trim()) {
      Alert.alert('Missing reason', 'Please enter a rejection reason.');
      return;
    }

    try {
      setMutatingOrderId(detailOrder.id);
      await updateOrderStatus(detailOrder.id, 'REJECTED', { rejection_reason: rejectReason.trim() });
      await refetch();
      setRejectReason('');
      setRejectModalVisible(false);
      setDetailOrder(null);
      Alert.alert('Order rejected', 'Order has been rejected and the customer has been notified.');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to reject order.');
    } finally {
      setMutatingOrderId(null);
    }
  };

  const handleRejectPress = (order: Order) => {
    setDetailOrder(order);
    setRejectReason(order.rejection_reason ?? '');
    setRejectModalVisible(true);
  };

  const handleMarkPaid = async (order: Order) => {
    try {
      setMutatingOrderId(order.id);
      await updatePaymentStatus(order.id, 'PAID');
      await refetch();
      Alert.alert('Payment updated', 'Payment marked as received.');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update payment status.');
    } finally {
      setMutatingOrderId(null);
    }
  };

  const renderOrder = ({ item }: { item: Order }) => (
    <OrderCard
      order={item}
      onPress={() => setDetailOrder(item)}
      onAdvanceStatus={handleAdvanceStatus}
      onReject={handleRejectPress}
      onMarkPaid={handleMarkPaid}
      mutatingOrderId={mutatingOrderId}
    />
  );

  const isLoadingState = loadingStore || isLoading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.wrapper}>
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {STATUS_FILTERS.map((status) => {
            const isActive = selectedStatus === status;
            return (
              <TouchableOpacity
                key={status}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                  {status === 'ALL' ? 'All' : ORDER_STATUS_LABELS[status]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoadingState ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : filteredOrders.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySubtitle}>Your orders will appear here as customers place them.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrder}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        />
      )}

      <OrderDetailModal
        visible={Boolean(detailOrder)}
        order={detailOrder}
        onClose={() => setDetailOrder(null)}
      />

      <RejectModal
        visible={rejectModalVisible}
        reason={rejectReason}
        onChangeReason={setRejectReason}
        onCancel={() => {
          setRejectModalVisible(false);
          setRejectReason('');
        }}
        onSubmit={handleRejectSubmit}
        submitting={mutatingOrderId !== null}
      />
      </View>
    </SafeAreaView>
  );
}

type OrderCardProps = {
  order: Order;
  mutatingOrderId: string | null;
  onPress: () => void;
  onAdvanceStatus: (order: Order) => void;
  onReject: (order: Order) => void;
  onMarkPaid: (order: Order) => void;
};

function OrderCard({ order, mutatingOrderId, onPress, onAdvanceStatus, onReject, onMarkPaid }: OrderCardProps) {
  const statusColors = ORDER_STATUS_COLORS[order.status];
  const canAdvance = !isOrderTerminal(order.status) && order.status !== 'REJECTED';
  const canReject = order.status === 'PENDING';
  const canMarkPaid = order.payment_status !== 'PAID';
  const isMutating = mutatingOrderId === order.id;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.cardHeader}>
        <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColors.background }]}> 
          <Text style={[styles.statusLabel, { color: statusColors.text }]}>{ORDER_STATUS_LABELS[order.status]}</Text>
        </View>
      </View>

      <Text style={styles.orderMeta}>Placed {formatDateTime(order.created_at)}</Text>
      <Text style={styles.orderMeta}>Delivery: {order.delivery_address}</Text>

      <View style={styles.itemsContainer}>
        {order.items.slice(0, 3).map((item: Order['items'][number]) => (
          <View key={item.id} style={styles.itemRow}>
            <Text style={styles.itemName}>{item.product_name}</Text>
            <Text style={styles.itemQty}>×{item.quantity}</Text>
          </View>
        ))}
        {order.items.length > 3 ? (
          <Text style={styles.moreItems}>+{order.items.length - 3} more</Text>
        ) : null}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>{formatCurrency(order.amount_payable)}</Text>
      </View>

      <View style={styles.actionsRow}>
        {canReject ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.secondaryAction]}
            onPress={() => onReject(order)}
            disabled={isMutating}
          >
            <Text style={styles.secondaryActionText}>{isMutating ? 'Updating…' : 'Reject'}</Text>
          </TouchableOpacity>
        ) : null}

        {canAdvance ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryAction, isMutating && styles.disabledAction]}
            onPress={() => onAdvanceStatus(order)}
            disabled={isMutating}
          >
            <Text style={styles.primaryActionText}>
              {isMutating ? 'Updating…' : `Move to ${ORDER_STATUS_LABELS[getNextOrderStatus(order.status) ?? order.status]}`}
            </Text>
          </TouchableOpacity>
        ) : null}

        {!canAdvance && canMarkPaid ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryAction, isMutating && styles.disabledAction]}
            onPress={() => onMarkPaid(order)}
            disabled={isMutating}
          >
            <Text style={styles.primaryActionText}>{isMutating ? 'Updating…' : 'Mark as paid'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

type OrderDetailModalProps = {
  visible: boolean;
  order: Order | null;
  onClose: () => void;
};

function OrderDetailModal({ visible, order, onClose }: OrderDetailModalProps) {
  if (!order) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Order #{order.id.slice(0, 8).toUpperCase()}</Text>
            <Text style={styles.modalSubtitle}>Placed {formatDateTime(order.created_at)}</Text>
          </View>

          <ScrollView style={styles.modalScroll}>
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Items</Text>
              {order.items.map((item) => (
                <View key={item.id} style={styles.modalItemRow}>
                  <View>
                    <Text style={styles.modalItemName}>{item.product_name}</Text>
                    <Text style={styles.modalItemMeta}>
                      Qty {item.quantity} · {formatCurrency(item.unit_price)}
                    </Text>
                  </View>
                  <Text style={styles.modalItemTotal}>
                    {formatCurrency(item.unit_price * item.quantity)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Delivery</Text>
              <Text style={styles.modalItemName}>{order.delivery_address}</Text>
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Payment</Text>
              <Text style={styles.modalItemName}>
                Status: {order.payment_status === 'PAID' ? 'Paid' : 'Pending'}
              </Text>
              <Text style={styles.modalItemName}>Amount: {formatCurrency(order.amount_payable)}</Text>
            </View>

            {order.rejection_reason ? (
              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>Rejection reason</Text>
                <Text style={styles.modalItemName}>{order.rejection_reason}</Text>
              </View>
            ) : null}
          </ScrollView>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

type RejectModalProps = {
  visible: boolean;
  reason: string;
  submitting: boolean;
  onChangeReason: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
};

function RejectModal({ visible, reason, submitting, onChangeReason, onCancel, onSubmit }: RejectModalProps) {
  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.modalBackdrop}>
        <View style={styles.rejectModalContent}>
          <Text style={styles.modalTitle}>Reject order</Text>
          <Text style={styles.modalSubtitle}>Provide a reason so the customer understands why it was rejected.</Text>
          <TextInput
            multiline
            numberOfLines={4}
            value={reason}
            onChangeText={onChangeReason}
            style={styles.rejectInput}
            placeholder="Reason for rejection"
            textAlignVertical="top"
          />

          <View style={styles.rejectActions}>
            <TouchableOpacity style={[styles.rejectButton, styles.secondaryAction]} onPress={onCancel} disabled={submitting}>
              <Text style={styles.secondaryActionText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.rejectButton, styles.primaryAction, submitting && styles.disabledAction]}
              onPress={onSubmit}
              disabled={submitting}
            >
              <Text style={styles.primaryActionText}>{submitting ? 'Rejecting…' : 'Reject order'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  wrapper: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  filterRow: {
    paddingVertical: 12,
    paddingHorizontal: 16
  },
  filterScroll: {
    gap: 10
  },
  filterChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff'
  },
  filterChipActive: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8'
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569'
  },
  filterTextActive: {
    color: '#ffffff'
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
    textAlign: 'center',
    color: '#4c5c77'
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8f9fb',
    padding: 18
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1f36'
  },
  statusBadge: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700'
  },
  orderMeta: {
    fontSize: 13,
    color: '#4c5c77',
    marginTop: 4
  },
  itemsContainer: {
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  itemName: {
    fontSize: 14,
    color: '#1a1f36',
    flex: 1,
    marginRight: 8
  },
  itemQty: {
    fontSize: 14,
    color: '#4c5c77'
  },
  moreItems: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#64748b'
  },
  cardFooter: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  totalLabel: {
    fontSize: 14,
    color: '#4c5c77'
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36'
  },
  actionsRow: {
    marginTop: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  actionButton: {
    flexGrow: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center'
  },
  primaryAction: {
    backgroundColor: '#1a73e8'
  },
  primaryActionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600'
  },
  secondaryAction: {
    backgroundColor: '#e2e8f0'
  },
  secondaryActionText: {
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '600'
  },
  disabledAction: {
    opacity: 0.6
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    padding: 24
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    maxHeight: '80%',
    paddingBottom: 16
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingTop: 20
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1f36'
  },
  modalSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: '#4c5c77'
  },
  modalScroll: {
    paddingHorizontal: 20,
    marginTop: 16
  },
  modalSection: {
    marginBottom: 18
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1f36',
    marginBottom: 8
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  modalItemName: {
    fontSize: 14,
    color: '#1a1f36'
  },
  modalItemMeta: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4
  },
  modalItemTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1f36'
  },
  closeButton: {
    marginTop: 12,
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#1a73e8',
    alignItems: 'center'
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  rejectModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20
  },
  rejectInput: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    minHeight: 120,
    marginTop: 16
  },
  rejectActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 20
  },
  rejectButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12
  }
});
