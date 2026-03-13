import React, { memo, useCallback, useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useCartStore } from '../../store/cartStore';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme } from '../../theme/ThemeProvider';
import { Text } from '../ui/Text';
import { formatIndianCurrency } from '../../utils/currency';

const ViewCartBarComponent: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const cartSnapshot = useSyncExternalStore(useCartStore.subscribe, useCartStore.getState, useCartStore.getState);
  const totalItems = cartSnapshot.getTotalItems();
  const totalAmount = cartSnapshot.getTotalPrice();
  const clearCart = cartSnapshot.clearCart;

  const subtext = useMemo(() => {
    if (totalItems <= 0) return '';
    return `${totalItems} item${totalItems > 1 ? 's' : ''} · ${formatIndianCurrency(totalAmount)}`;
  }, [totalAmount, totalItems]);

  const handlePress = () => {
    navigation.navigate('Checkout');
  };

  const handleDiscard = useCallback(() => {
    clearCart();
  }, [clearCart]);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.root,
        { opacity: totalItems > 0 ? 1 : 0, transform: [{ translateY: totalItems > 0 ? 0 : 40 }] },
        {
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <TouchableOpacity
        disabled={totalItems <= 0}
        activeOpacity={0.9}
        onPress={handlePress}
        style={styles.container}
      >
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.copyBlock}>
          <Text variant="body" style={[styles.titleText, { color: theme.surfaces.background }]}>
            View cart
          </Text>
          <Text variant="bodySm" style={{ color: theme.surfaces.background, opacity: 0.88 }}>
            {subtext}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
      </TouchableOpacity>
      <TouchableOpacity
        disabled={totalItems <= 0}
        activeOpacity={0.85}
        onPress={handleDiscard}
        style={styles.dismissButton}
      >
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <Ionicons name="close" size={16} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
  },
  container: {
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
    overflow: 'hidden',
  },
  copyBlock: {
    flex: 1,
    gap: 4,
  },
  titleText: {
    fontWeight: '700',
  },
  dismissButton: {
    position: 'absolute',
    top: -10,
    right: 18,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

export const ViewCartBar = memo(ViewCartBarComponent);
export default ViewCartBar;
