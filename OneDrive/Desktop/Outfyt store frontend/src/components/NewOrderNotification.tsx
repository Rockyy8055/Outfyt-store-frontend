import { useEffect, useRef } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';

import type { Order } from '../types';
import { formatCurrency } from '../utils/format';

type NewOrderNotificationProps = {
  visible: boolean;
  order: Order | null;
  onAccept: () => void;
  onDismiss: () => void;
  accepting?: boolean;
};

export function NewOrderNotification({
  visible,
  order,
  onAccept,
  onDismiss,
  accepting = false
}: NewOrderNotificationProps) {
  const slideAnim = useRef(new Animated.Value(300)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true
        })
      ]).start();
    } else {
      slideAnim.setValue(300);
      opacityAnim.setValue(0);
    }
  }, [visible, slideAnim, opacityAnim]);

  if (!order) {
    return null;
  }

  const orderNumber = order.id.slice(0, 8).toUpperCase();
  const itemsSummary = order.items
    .slice(0, 3)
    .map((item) => `${item.product_name} ×${item.quantity}`)
    .join(', ');
  const moreItems = order.items.length > 3 ? ` +${order.items.length - 3} more` : '';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.container,
            {
              transform: [{ translateY: slideAnim }],
              opacity: opacityAnim
            }
          ]}
        >
          <View style={styles.header}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>NEW</Text>
            </View>
            <Text style={styles.title}>New Order Received</Text>
          </View>

          <View style={styles.content}>
            <View style={styles.row}>
              <Text style={styles.label}>Order</Text>
              <Text style={styles.value}>#{orderNumber}</Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Items</Text>
              <Text style={styles.value} numberOfLines={2}>
                {itemsSummary}
                {moreItems}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Total</Text>
              <Text style={styles.totalValue}>{formatCurrency(order.amount_payable)}</Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Customer</Text>
              <Text style={styles.value}>{order.customer_id.slice(0, 8).toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.dismissButton, accepting && styles.buttonDisabled]}
              onPress={onDismiss}
              disabled={accepting}
            >
              <Text style={styles.dismissText}>Dismiss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.acceptButton, accepting && styles.buttonDisabled]}
              onPress={onAccept}
              disabled={accepting}
            >
              <Text style={styles.acceptText}>{accepting ? 'Accepting…' : 'Accept Order'}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
    padding: 16
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden'
  },
  header: {
    backgroundColor: '#1a73e8',
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  badge: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  badgeText: {
    color: '#1a73e8',
    fontSize: 11,
    fontWeight: '700'
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700'
  },
  content: {
    padding: 20,
    gap: 12
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  label: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500'
  },
  value: {
    fontSize: 14,
    color: '#1a1f36',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
    marginLeft: 16
  },
  totalValue: {
    fontSize: 16,
    color: '#1a73e8',
    fontWeight: '700'
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingTop: 0
  },
  dismissButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center'
  },
  dismissText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600'
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#22c55e',
    alignItems: 'center'
  },
  acceptText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600'
  },
  buttonDisabled: {
    opacity: 0.6
  }
});
