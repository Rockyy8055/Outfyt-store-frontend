import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Image, Linking, Modal, ScrollView, StyleSheet, Text as RNText, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useCheckoutStore } from '../store/checkoutStore';

import { useAuthStore } from '../store/authStore';
import { supabase } from '../services/supabase';
import { useAddressStore } from '../store/addressStore';
import { formatIndianCurrency } from '../utils/currency';
import { useCheckoutContext } from '../hooks/useCheckoutContext';

import { RootStackParamList } from '../navigation/AppNavigator';

import { Text } from '../components/ui/Text';
import { useTheme } from '../theme/ThemeProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CheckoutCartItem from '../components/checkout/CheckoutCartItem';

const PAYMENT_METHODS = [
  {
    code: 'razorpay',
    type: 'online',
    label: 'UPI / Card / Netbanking / Wallet',
  },
  {
    code: 'cod',
    type: 'offline',
    label: 'Cash on Delivery',
  },
] as const;

type CheckoutScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Checkout'>;

const CheckoutScreen = () => {
  const navigation = useNavigation<CheckoutScreenNavigationProp>();
  const theme = useTheme();

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const disabledButtonColor = (theme as any)?.components?.button?.disabled ?? 'rgba(148, 163, 184, 0.5)';

  const insets = useSafeAreaInsets();
  const { cartItems, isCheckoutValid, selectedShop, selectedAddress } = useCheckoutContext();
  const shopName = selectedShop?.name ?? 'Select Shop';

  const locationPermissionDenied = useAddressStore((state) => state.locationPermissionDenied);
  const { user } = useAuthStore();
  const [placingOrder, setPlacingOrder] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successOrderId, setSuccessOrderId] = useState<string | null>(null);
  const checkScaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!selectedShop) {
      navigation.replace('Main');
    }
  }, [navigation, selectedShop]);

  useEffect(() => {
    if (successModalVisible) {
      Animated.spring(checkScaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }).start();
    } else {
      checkScaleAnim.setValue(0);
    }
  }, [successModalVisible]);

  const selectedPaymentCode = useCheckoutStore((s) => s.selectedPaymentCode);

  const totalItems = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);

  const destinationTitle = (selectedAddress as any)?.label ?? ((selectedAddress as any)?.fullAddress ? 'Current location' : undefined);
  const destinationAddress = (selectedAddress as any)?.fullAddress
    ?? (locationPermissionDenied ? 'Enable location services' : 'Select delivery location');

  const pincode = (selectedAddress as any)?.pincode;

  const deliveryFee = 0;
  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems]
  );
  const grandTotal = subtotal + deliveryFee;

  const selectedPaymentLabel = useMemo(() => {
    if (!selectedPaymentCode) {
      return undefined;
    }
    const match = PAYMENT_METHODS.find((m) => m.code === selectedPaymentCode);
    return match?.label;
  }, [selectedPaymentCode]);

  const etaDisplay = useMemo(() => {
    return destinationTitle ? `Delivering to ${destinationTitle}` : 'Delivery details coming soon';
  }, [destinationTitle]);

  const handleLocationPress = () => {
    navigation.navigate('LocationSelect');
  };

  // Test backend connection to verify Edge Function is reachable
  const testBackendConnection = async () => {
    try {
      console.log('Testing backend connection...');
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        console.log('No session found for test');
        Alert.alert('Error', 'No session found. Please login.');
        return;
      }

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
          },
          body: JSON.stringify({ testConnection: true }),
        }
      );

      const data = await response.json();
      
      console.log('Backend response:', data);
      
      if (data.success) {
        Alert.alert(
          'Backend Connected', 
          `Version: ${data.version}\nProject: ${data.project}\nTimestamp: ${data.timestamp}\nMessage: ${data.message}`
        );
      } else {
        Alert.alert('Backend Error', JSON.stringify(data));
      }
    } catch (error: any) {
      console.error('Test connection error:', error);
      Alert.alert('Connection Failed', error?.message || 'Unknown error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedShop) {
      Alert.alert('Error', 'Please select a store');
      return;
    }

    if (!selectedAddress) {
      Alert.alert('Error', 'Please select a delivery address');
      return;
    }

    if (cartItems.length === 0) {
      Alert.alert('Error', 'Cart is empty');
      return;
    }

    if (placingOrder) return;

    try {
      setPlacingOrder(true);

      // Step 1: Refresh session to get a fresh JWT
      const { data: { session: refreshedSession }, error: refreshError } = await supabase.auth.refreshSession();
      
      // Use refreshed session or fall back to current session
      let session = refreshedSession;
      
      if (!session?.access_token) {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        session = currentSession;
      }
      
      // Step 2: Log debugging info to confirm authentication
      console.log('Session check:', { 
        hasSession: !!session, 
        hasToken: !!session?.access_token,
        userId: session?.user?.id,
        tokenExpiry: session?.expires_at,
        refreshError: refreshError?.message 
      });

      if (!session?.access_token) {
        throw new Error('User not authenticated. Please login again.');
      }

      const paymentMethod = selectedPaymentCode === 'cod' ? 'COD' : 'ONLINE';

      // Ensure cartItems is an array before sending
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        throw new Error('Cart is empty');
      }

      const orderPayload = {
        storeId: selectedShop.id,
        items: cartItems,
        totalAmount: grandTotal,
        paymentMethod,
        deliveryAddress: selectedAddress ? {
          fullAddress: selectedAddress.fullAddress || selectedAddress.address,
          latitude: selectedAddress.latitude,
          longitude: selectedAddress.longitude,
          label: selectedAddress.label,
        } : null,
      };

      console.log('Creating order via Edge Function...');
      console.log('User ID:', session.user.id);
      console.log('Store ID being sent:', selectedShop.id);
      console.log('Store name:', selectedShop.name);
      console.log('Access token (first 30 chars):', session.access_token?.slice(0, 30) + '...');
      console.log('Order payload:', JSON.stringify(orderPayload, null, 2));

      // Use direct fetch for full control over Authorization header
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
          },
          body: JSON.stringify(orderPayload),
        }
      );

      const data = await response.json();
      const error = !response.ok ? { message: data.message || data.error || 'Request failed', context: { json: async () => data } } : null;

      console.log('Edge Function response:', { status: response.status, ok: response.ok, data, error });

      if (error) {
        console.log('Edge function error:', error);
        
        // Extract real backend error from error.context
        if ((error as any).context) {
          try {
            const backendError = await (error as any).context.json();
            console.log('Backend response:', backendError);
            
            const errorMsg = backendError.error || backendError.message || 'Order creation failed';
            throw new Error(errorMsg);
          } catch (parseError) {
            console.log('Failed to parse backend error:', parseError);
          }
        }
        
        throw new Error(error.message || 'Edge Function request failed');
      }

      const orderId = data?.orderId;
      if (!orderId) {
        throw new Error('No orderId returned from server');
      }

      console.log('Order created successfully:', orderId);

      // Show success modal then navigate to tracking
      setSuccessOrderId(orderId);
      setSuccessModalVisible(true);
      
      setTimeout(() => {
        setSuccessModalVisible(false);
        navigation.replace('OrderTracking', { orderId });
      }, 1500);

    } catch (error: any) {
      console.error('Order error:', error);
      Alert.alert('Order Failed', error?.message || 'Please try again');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleBack = () => navigation.goBack();

  const handleOpenPaymentSelector = () => {
    navigation.navigate('SelectPayment');
  };

  if (!selectedShop) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.surfaces.background, paddingTop: insets.top }]}>
        <Text variant="body" style={{ color: theme.colors.text.primary, fontWeight: '600' }}>
          Please select a store first
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Modal
        visible={successModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSuccessModalVisible(false)}
      >
        <View style={styles.successOverlay}>
          <View style={styles.successCard}>
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.successCardContent, { borderColor: 'rgba(96, 165, 250, 0.3)' }]}>
              <Animated.View style={[styles.successIcon, { transform: [{ scale: checkScaleAnim }] }]}>
                <Ionicons name="checkmark" size={34} color="#fff" />
              </Animated.View>
              <Text variant="title" style={styles.successTitle}>
                Thank you for ordering
              </Text>
              <Text variant="body" style={[styles.successSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]}>
                Delivering to {destinationTitle ?? 'your address'}
              </Text>
              <Text variant="bodySm" style={[styles.successAddress, { color: 'rgba(255, 255, 255, 0.5)' }]} numberOfLines={3}>
                {destinationAddress}
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      <View style={[styles.headerRow, { paddingTop: insets.top }]}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.85}
          style={styles.headerIconButton}
        >
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.headerIconButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <View style={styles.headerSummary}>
          <Text style={[styles.storeNameText, { color: '#FFFFFF' }]} numberOfLines={1}>
            {shopName}
          </Text>
          <Text style={[styles.etaText, { color: 'rgba(255, 255, 255, 0.6)' }]} numberOfLines={1}>
            {etaDisplay}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleLocationPress}
          style={styles.destinationChip}
        >
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.destinationChipContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="location-outline" size={14} color="#60A5FA" />
            <Text style={[styles.destinationText, { color: '#FFFFFF' }]} numberOfLines={1}>
              {destinationAddress}
            </Text>
            <Ionicons name="chevron-down" size={14} color="rgba(255, 255, 255, 0.6)" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.headerIconButton}
          onPress={testBackendConnection}
        >
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.headerIconButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="cloud-outline" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 140 + insets.bottom }]}
      >
        <View style={styles.card}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.sectionHeaderRow}>
              <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                Cart items
              </Text>
              <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                {cartItems.length} item{cartItems.length === 1 ? '' : 's'}
              </Text>
            </View>
            <View style={styles.itemsList}>
              {cartItems.map((item) => (
                <CheckoutCartItem key={item.id} item={item} />
              ))}
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <Text variant="title" style={{ fontWeight: '700', marginBottom: 12, color: '#FFFFFF' }}>
              Bill details
            </Text>
            <View style={styles.billRow}>
              <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Subtotal</Text>
              <Text variant="bodySm" style={{ color: '#FFFFFF' }}>{formatIndianCurrency(subtotal)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Delivery</Text>
              <Text variant="bodySm" style={{ color: '#FFFFFF' }}>{formatIndianCurrency(deliveryFee)}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: 'rgba(255, 255, 255, 0.1)' }]} />
            <View style={styles.billRow}>
              <Text variant="body" style={{ fontWeight: '800', color: '#FFFFFF' }}>Total</Text>
              <Text variant="body" style={{ fontWeight: '800', color: '#FFFFFF' }}>{formatIndianCurrency(grandTotal)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.bottomBarContent, { paddingBottom: Math.max(insets.bottom, 14), borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenPaymentSelector}
            style={styles.selectedPaymentBlock}
          >
            <RNText style={{ color: '#fff', fontSize: 11, fontWeight: '700', opacity: 0.9 }}>PAY USING</RNText>
            <RNText style={{ color: '#fff', fontSize: 14, fontWeight: '800' }} numberOfLines={1}>
              {selectedPaymentLabel ?? 'Select Payment Method'}
            </RNText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.placeOrderButton, (!isCheckoutValid || placingOrder) && { opacity: 0.6 }]}
            disabled={!isCheckoutValid || placingOrder}
            onPress={handlePlaceOrder}
            activeOpacity={0.9}
          >
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.placeOrderInner}>
              <View style={styles.placeOrderLeft}>
                <RNText style={styles.totalAmount}>{formatIndianCurrency(grandTotal)}</RNText>
                <RNText style={styles.totalLabel}>TOTAL</RNText>
              </View>
              <View style={styles.placeOrderRight}>
                <RNText style={styles.placeOrderText}>Place Order</RNText>
                <Ionicons name="chevron-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerIconButtonContent: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  headerSummary: {
    flex: 1,
    marginRight: 8,
  },
  storeNameText: {
    fontSize: 16,
    fontWeight: '700',
  },
  etaText: {
    fontSize: 13,
    marginTop: 2,
  },
  destinationChip: {
    borderRadius: 16,
    overflow: 'hidden',
    maxWidth: 140,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  destinationChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderRadius: 16,
  },
  destinationText: {
    fontSize: 12,
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  card: {
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardContent: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemsList: {
    gap: 10,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bottomBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 12,
  },
  selectedPaymentBlock: {
    flex: 1,
    paddingVertical: 8,
    minWidth: 0,
  },
  placeOrderButton: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeOrderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  placeOrderLeft: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  placeOrderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  totalAmount: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  totalLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    opacity: 0.9,
  },
  placeOrderText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  successCardContent: {
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successTitle: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 4,
  },
  successAddress: {
    fontSize: 12,
    textAlign: 'center',
  },
});

export default CheckoutScreen;