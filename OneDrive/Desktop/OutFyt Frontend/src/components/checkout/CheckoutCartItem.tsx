import React, { memo, useMemo } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { CartItem, useCartStore } from '../../store/cartStore';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeProvider';
import { formatIndianCurrency } from '../../utils/currency';

type Props = {
  item: CartItem;
};

const CheckoutCartItemComponent: React.FC<Props> = ({ item }) => {
  const theme = useTheme();

  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  const formattedPrice = useMemo(() => formatIndianCurrency(item.price), [item.price]);

  const handleRemove = () => {
    removeItem(item.productId, item.size);
  };

  const handleDecrement = () => {
    updateQuantity(item.productId, item.size, item.quantity - 1);
  };

  const handleIncrement = () => {
    updateQuantity(item.productId, item.size, item.quantity + 1);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.components.card.background,
          borderColor: theme.components.card.border,
        },
      ]}
    >
      <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />

      <View style={styles.right}>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <Text variant="body" style={{ fontWeight: '800' }} numberOfLines={1}>
              Your store
            </Text>
            <Text variant="bodySm" muted numberOfLines={2}>
              {item.name}
            </Text>
          </View>

          <View style={styles.iconRow}>
            <TouchableOpacity activeOpacity={0.85} style={styles.iconButton}>
              <Ionicons name="heart-outline" size={18} color={theme.colors.text.primary} />
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={styles.iconButton} onPress={handleRemove}>
              <Ionicons name="close" size={18} color={theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.pill,
              {
                backgroundColor: theme.surfaces.background,
                borderColor: theme.components.card.border,
              },
            ]}
          >
            <Text variant="bodySm" style={{ fontWeight: '700' }}>
              Size: {item.size}
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.colors.text.muted} />
          </View>

          <View
            style={[
              styles.pill,
              {
                backgroundColor: theme.surfaces.background,
                borderColor: theme.components.card.border,
              },
            ]}
          >
            <Text variant="bodySm" style={{ fontWeight: '700' }}>
              Qty: {item.quantity}
            </Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <Text variant="body" style={{ fontWeight: '900' }}>
            {formattedPrice}
          </Text>

          <View style={styles.stepper}>
            <TouchableOpacity activeOpacity={0.85} style={styles.stepperButton} onPress={handleDecrement}>
              <Ionicons name="remove" size={16} color={theme.colors.text.primary} />
            </TouchableOpacity>
            <Text variant="bodySm" style={styles.qtyText}>
              {item.quantity}
            </Text>
            <TouchableOpacity activeOpacity={0.85} style={styles.stepperButton} onPress={handleIncrement}>
              <Ionicons name="add" size={16} color={theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    flexDirection: 'row',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  image: {
    width: 92,
    height: 120,
    borderRadius: 14,
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
  },
  right: {
    flex: 1,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    height: 34,
  },
  stepperButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    width: 36,
    textAlign: 'center',
    fontWeight: '800',
  },
});

export const CheckoutCartItem = memo(CheckoutCartItemComponent);
export default CheckoutCartItem;
