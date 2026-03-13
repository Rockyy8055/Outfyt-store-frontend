import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TouchableOpacity,
  View,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import Polyline from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/ui/Text';
import { formatIndianCurrency } from '../utils/currency';
import { supabase } from '../services/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Calculate distance between two points in km (Haversine formula)
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

type OrderTrackingRouteProp = RouteProp<RootStackParamList, 'OrderTracking'>;
type OrderTrackingNavProp = StackNavigationProp<RootStackParamList>;

type TrackingStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PACKING'
  | 'READY'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

type OrderData = {
  id: string;
  status: TrackingStatus;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    name: string;
    price: number;
    quantity: number;
    size?: string;
    image?: string;
  }>;
  store?: {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    address?: string;
    phone?: string;
  } | null;
  deliveryAddress?: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  handoverCode?: string;
  otpCode?: string;
  orderNumber?: string;
  rider?: {
    id: string;
    name: string;
    phone: string;
    rating: number;
    latitude: number | null;
    longitude: number | null;
    vehicleNumber?: string;
  } | null;
  estimatedDeliveryMinutes?: number;
};

const STATUS_CONFIG: Record<TrackingStatus, { label: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  PENDING: { label: 'Order Placed', subtitle: 'Waiting for store confirmation', icon: 'time-outline', color: '#60A5FA' },
  ACCEPTED: { label: 'Order Accepted', subtitle: 'Store is preparing your order', icon: 'checkmark-circle-outline', color: '#10B981' },
  PACKING: { label: 'Packing', subtitle: 'Your items are being packed', icon: 'cube-outline', color: '#3B82F6' },
  READY: { label: 'Ready for Pickup', subtitle: 'Waiting for delivery partner', icon: 'bag-check-outline', color: '#60A5FA' },
  PICKED_UP: { label: 'Picked Up', subtitle: 'Delivery partner has your order', icon: 'bicycle-outline', color: '#93C5FD' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', subtitle: 'Your order is on the way', icon: 'navigate-outline', color: '#60A5FA' },
  DELIVERED: { label: 'Delivered', subtitle: 'Enjoy your order!', icon: 'checkmark-done-outline', color: '#22C55E' },
  CANCELLED: { label: 'Cancelled', subtitle: 'Order was cancelled', icon: 'close-circle-outline', color: '#EF4444' },
};

const STATUS_ORDER: TrackingStatus[] = ['PENDING', 'ACCEPTED', 'PACKING', 'READY', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const OrderTrackingScreen = () => {
  const route = useRoute<OrderTrackingRouteProp>();
  const navigation = useNavigation<OrderTrackingNavProp>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const mapRef = useRef<MapView>(null);

  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrderDetails = useCallback(async () => {
    try {
      console.log('Fetching order:', orderId);

      // Call Edge Function to fetch order (bypasses RLS with service_role)
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (!accessToken) {
        throw new Error('Not authenticated');
      }

      const response = await fetch('https://sqtkfyfwrbadfpfxkhzp.supabase.co/functions/v1/get-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ orderId }),
      });

      const result = await response.json();
      console.log('get-order response:', JSON.stringify(result, null, 2));
      console.log('Items received:', JSON.stringify(result.order?.items, null, 2));

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to fetch order');
      }

      const order = result.order;

      // Map items to expected format
      const orderItems = Array.isArray(order.items)
        ? order.items.map((item: any, idx: number) => ({
            id: item.productId || item.id || `item-${idx}`,
            productId: item.productId || '',
            name: item.name || 'Item',
            price: item.price || 0,
            quantity: item.quantity || 1,
            size: item.size,
            image: item.image,
          }))
        : [];

      console.log('Mapped orderItems:', JSON.stringify(orderItems, null, 2));

      setOrderData({
        id: order.id,
        status: (order.status || 'PENDING') as TrackingStatus,
        totalAmount: order.totalAmount || 0,
        paymentMethod: order.paymentMethod || 'COD',
        paymentStatus: order.paymentStatus || 'PENDING',
        createdAt: order.createdAt,
        items: orderItems,
        store: order.store ? {
          id: order.store.id,
          name: order.store.name || 'Store',
          latitude: order.store.latitude,
          longitude: order.store.longitude,
          address: order.store.address,
          phone: order.store.phone,
        } : null,
        deliveryAddress: order.deliveryAddress,
        deliveryLatitude: order.deliveryLatitude,
        deliveryLongitude: order.deliveryLongitude,
        handoverCode: order.handoverCode,
        otpCode: order.otpCode,
        orderNumber: order.orderNumber,
        rider: order.rider ? {
          id: order.rider.id,
          name: order.rider.name || 'Delivery Partner',
          phone: order.rider.phone || '',
          rating: 4.5,
          latitude: order.rider.latitude,
          longitude: order.rider.longitude,
          vehicleNumber: order.rider.vehicleNumber,
        } : null,
        estimatedDeliveryMinutes: order.estimatedDeliveryMinutes || 30,
      });
      setError(null);
    } catch (err: any) {
      console.error('Error fetching order:', err);
      setError(err.message || 'Failed to load order');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrderDetails();

    const channel = supabase
      .channel(`order-tracking:${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          console.log('Order updated via realtime:', payload.new);
          const newOrder = payload.new as any;
          setOrderData((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              status: newOrder.status || prev.status,
              estimatedDeliveryMinutes: newOrder.estimated_delivery_minutes ?? prev.estimatedDeliveryMinutes,
              rider: newOrder.rider_id ? {
                id: newOrder.rider_id,
                name: newOrder.rider_name || 'Delivery Partner',
                phone: newOrder.rider_phone || '',
                rating: 4.5,
                latitude: newOrder.rider_latitude,
                longitude: newOrder.rider_longitude,
                vehicleNumber: newOrder.rider_vehicle,
              } : prev.rider,
            };
          });
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    const interval = setInterval(fetchOrderDetails, 10000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [orderId, fetchOrderDetails]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  const currentStatusIndex = useMemo(() => {
    if (!orderData) return 0;
    const idx = STATUS_ORDER.indexOf(orderData.status);
    return idx >= 0 ? idx : 0;
  }, [orderData?.status]);

  const statusConfig = useMemo(() => {
    if (!orderData) return STATUS_CONFIG.PENDING;
    return STATUS_CONFIG[orderData.status] || STATUS_CONFIG.PENDING;
  }, [orderData?.status]);

  const etaDisplay = useMemo(() => {
    if (!orderData?.estimatedDeliveryMinutes) return 'Calculating...';
    if (orderData.estimatedDeliveryMinutes <= 0) return 'Arriving now';
    return `${orderData.estimatedDeliveryMinutes} min`;
  }, [orderData?.estimatedDeliveryMinutes]);

  const distance = useMemo(() => {
    if (orderData?.store && orderData?.deliveryLatitude && orderData?.deliveryLongitude &&
        isFiniteNumber(orderData.store.latitude) && isFiniteNumber(orderData.deliveryLatitude)) {
      const dist = calculateDistance(
        orderData.store.latitude,
        orderData.store.longitude,
        orderData.deliveryLatitude,
        orderData.deliveryLongitude
      );
      return dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`;
    }
    return null;
  }, [orderData?.store, orderData?.deliveryLatitude, orderData?.deliveryLongitude]);

  const mapRegion = useMemo((): Region | undefined => {
    const points: Array<{ latitude: number; longitude: number }> = [];

    if (orderData?.store && isFiniteNumber(orderData.store.latitude) && isFiniteNumber(orderData.store.longitude)) {
      points.push({ latitude: orderData.store.latitude, longitude: orderData.store.longitude });
    }
    if (orderData?.deliveryLatitude && orderData?.deliveryLongitude && isFiniteNumber(orderData.deliveryLatitude)) {
      points.push({ latitude: orderData.deliveryLatitude, longitude: orderData.deliveryLongitude });
    }
    if (orderData?.rider?.latitude && orderData?.rider?.longitude && isFiniteNumber(orderData.rider.latitude)) {
      points.push({ latitude: orderData.rider.latitude, longitude: orderData.rider.longitude });
    }

    // If no points, return a default region (India)
    if (points.length === 0) {
      return {
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 10,
        longitudeDelta: 10,
      };
    }

    let minLat = points[0].latitude;
    let maxLat = points[0].latitude;
    let minLng = points[0].longitude;
    let maxLng = points[0].longitude;

    points.forEach((p) => {
      minLat = Math.min(minLat, p.latitude);
      maxLat = Math.max(maxLat, p.latitude);
      minLng = Math.min(minLng, p.longitude);
      maxLng = Math.max(maxLng, p.longitude);
    });

    // Add padding and ensure good zoom level
    const padding = 0.008; // ~1km padding
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(0.01, (maxLat - minLat) + padding * 2),
      longitudeDelta: Math.max(0.01, (maxLng - minLng) + padding * 2),
    };
  }, [orderData]);

  const handleCallRider = () => {
    if (orderData?.rider?.phone) {
      Linking.openURL(`tel:${orderData.rider.phone}`);
    } else {
      Alert.alert('No Contact', 'Delivery partner contact not available yet');
    }
  };

  const handleMessageRider = () => {
    if (orderData?.rider?.phone) {
      Linking.openURL(`sms:${orderData.rider.phone}`);
    } else {
      Alert.alert('No Contact', 'Delivery partner contact not available yet');
    }
  };

  const handleCallSupport = () => {
    Linking.openURL('tel:18001234567');
  };

  const handleCallStore = () => {
    if (orderData?.store?.phone) {
      Linking.openURL(`tel:${orderData.store.phone}`);
    } else {
      Alert.alert('No Contact', 'Store contact not available');
    }
  };

  const handleBack = () => navigation.goBack();

  if (loading) {
    return (
      <View style={styles.centered}>
        <LinearGradient
          colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
          locations={[0, 0.3, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <ActivityIndicator size="large" color="#60A5FA" />
        <Text variant="body" style={{ marginTop: 12, color: '#FFFFFF' }}>Loading order details...</Text>
      </View>
    );
  }

  if (error || !orderData) {
    return (
      <View style={styles.centered}>
        <LinearGradient
          colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
          locations={[0, 0.3, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <Ionicons name="alert-circle-outline" size={64} color="rgba(255, 255, 255, 0.5)" />
        <Text variant="body" style={{ marginTop: 16, textAlign: 'center', paddingHorizontal: 24, fontWeight: '700', fontSize: 18, color: '#FFFFFF' }}>
          {error || 'Unable to load order'}
        </Text>
        <Text variant="body" style={{ marginTop: 8, textAlign: 'center', color: 'rgba(255, 255, 255, 0.6)', paddingHorizontal: 24 }}>
          Please check your login or try again
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchOrderDetails}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.retryButtonContent, { borderColor: 'rgba(96, 165, 250, 0.3)' }]}>
            <Text variant="body" style={{ color: '#60A5FA', fontWeight: '600' }}>Retry</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 12 }} onPress={handleBack}>
          <Text variant="body" style={{ color: '#60A5FA' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const subtotal = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = 30;
  const taxes = Math.round(subtotal * 0.05);
  const grandTotal = subtotal + deliveryFee + taxes;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.backButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <RNText style={[styles.headerTitle, { color: '#FFFFFF' }]}>Order Tracking</RNText>
          <RNText style={[styles.headerSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]}>
            #{orderData.orderNumber || orderData.id.slice(0, 8).toUpperCase()}
          </RNText>
        </View>
        <TouchableOpacity onPress={handleCallSupport} style={styles.supportButton}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.supportButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="headset-outline" size={22} color="#60A5FA" />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      >
        {/* Status Banner */}
        <View style={styles.statusBanner}>
          <LinearGradient
            colors={[statusConfig.color, statusConfig.color + 'CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.statusBannerContent}>
            <Ionicons name={statusConfig.icon} size={28} color="#fff" />
            <View style={styles.statusBannerText}>
              <RNText style={styles.statusBannerLabel}>{statusConfig.label}</RNText>
              <RNText style={styles.statusBannerSubtitle}>{statusConfig.subtitle}</RNText>
            </View>
          </View>
          {orderData.status !== 'DELIVERED' && orderData.status !== 'CANCELLED' && (
            <View style={styles.etaContainer}>
              <RNText style={styles.etaLabel}>ETA</RNText>
              <RNText style={styles.etaValue}>{etaDisplay}</RNText>
            </View>
          )}
        </View>

        {/* Status Timeline */}
        <View style={styles.card}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <RNText style={[styles.cardTitle, { color: '#FFFFFF' }]}>Order Progress</RNText>
          <View style={styles.timeline}>
            {STATUS_ORDER.map((status, index) => {
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;
              const config = STATUS_CONFIG[status];

              return (
                <View key={status} style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.timelineDot,
                        {
                          backgroundColor: isCompleted ? config.color : 'transparent',
                          borderColor: isCompleted ? config.color : 'rgba(255, 255, 255, 0.3)',
                          borderWidth: 2,
                        },
                        isCurrent && styles.timelineDotActive,
                      ]}
                    >
                      {isCompleted && <Ionicons name={config.icon} size={12} color="#fff" />}
                    </View>
                    {index < STATUS_ORDER.length - 1 && (
                      <View
                        style={[
                          styles.timelineLine,
                          {
                            backgroundColor: index < currentStatusIndex ? config.color : 'rgba(255, 255, 255, 0.1)',
                          },
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.timelineContent}>
                    <RNText
                      style={[
                        styles.timelineLabel,
                        { color: isCompleted ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)' },
                        isCurrent && { fontWeight: '700' },
                      ]}
                    >
                      {config.label}
                    </RNText>
                    {isCurrent && (
                      <RNText style={[styles.timelineSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]}>
                        {config.subtitle}
                      </RNText>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Map Section */}
        <View style={styles.mapContainer}>
          {distance && (
            <View style={styles.distanceBadge}>
              <Ionicons name="navigate-outline" size={14} color="#fff" />
              <RNText style={styles.distanceText}>{distance}</RNText>
            </View>
          )}
          {mapRegion ? (
            <MapView
              ref={mapRef}
              style={styles.map}
              region={mapRegion}
              showsUserLocation
              showsMyLocationButton={false}
              provider={PROVIDER_GOOGLE}
            >
              {orderData.store && isFiniteNumber(orderData.store.latitude) && (
                <Marker
                  coordinate={{ latitude: orderData.store.latitude, longitude: orderData.store.longitude }}
                  title={orderData.store.name}
                  description="Store Location"
                >
                  <View style={styles.storeMarker}>
                    <Ionicons name="storefront" size={18} color="#fff" />
                  </View>
                </Marker>
              )}

              {orderData.deliveryLatitude && orderData.deliveryLongitude && isFiniteNumber(orderData.deliveryLatitude) && (
                <Marker
                  coordinate={{ latitude: orderData.deliveryLatitude, longitude: orderData.deliveryLongitude }}
                  title="Delivery Location"
                  description={orderData.deliveryAddress}
                >
                  <View style={styles.deliveryMarker}>
                    <Ionicons name="location" size={20} color="#fff" />
                  </View>
                </Marker>
              )}

              {orderData.rider?.latitude && orderData.rider?.longitude && isFiniteNumber(orderData.rider.latitude) && (
                <Marker
                  coordinate={{ latitude: orderData.rider.latitude, longitude: orderData.rider.longitude }}
                  title={orderData.rider.name}
                  description="Delivery Partner"
                >
                  <View style={styles.riderMarker}>
                    <Ionicons name="bicycle" size={18} color="#fff" />
                  </View>
                </Marker>
              )}

              {orderData.store && orderData.deliveryLatitude && isFiniteNumber(orderData.store.latitude) && isFiniteNumber(orderData.deliveryLatitude) && (
                <Polyline
                  coordinates={[
                    { latitude: orderData.store.latitude, longitude: orderData.store.longitude },
                    { latitude: orderData.deliveryLatitude, longitude: orderData.deliveryLongitude },
                  ]}
                  strokeColor={theme.colors.accent}
                  strokeWidth={3}
                  lineDashPattern={[8, 4]}
                />
              )}
            </MapView>
          ) : (
            <View style={[styles.mapPlaceholder, { backgroundColor: theme.components.card.background }]}>
              <Ionicons name="map-outline" size={48} color={theme.colors.text.muted} />
              <RNText style={{ color: theme.colors.text.muted, marginTop: 8 }}>Location data unavailable</RNText>
            </View>
          )}
        </View>

        {/* Delivery Partner Section */}
        {orderData.rider && (
          <View style={styles.card}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <RNText style={[styles.cardTitle, { color: '#FFFFFF' }]}>Delivery Partner</RNText>
              <View style={styles.riderRow}>
                <View style={styles.riderAvatar}>
                  <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                  <Ionicons name="person" size={24} color="#60A5FA" />
                </View>
                <View style={styles.riderInfo}>
                  <RNText style={[styles.riderName, { color: '#FFFFFF' }]}>{orderData.rider.name}</RNText>
                  <View style={styles.riderMeta}>
                    <Ionicons name="star" size={14} color="#FFD700" />
                    <RNText style={[styles.riderRating, { color: 'rgba(255, 255, 255, 0.6)' }]}>
                      {orderData.rider.rating.toFixed(1)}
                    </RNText>
                    {orderData.rider.vehicleNumber && (
                      <RNText style={[styles.riderVehicle, { color: 'rgba(255, 255, 255, 0.6)' }]}>
                        {' '}• {orderData.rider.vehicleNumber}
                      </RNText>
                    )}
                  </View>
                </View>
                <View style={styles.riderActions}>
                  <TouchableOpacity onPress={handleCallRider} style={styles.iconButton}>
                    <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                    <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
                    <Ionicons name="call" size={18} color="#fff" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleMessageRider} style={styles.iconButtonOutline}>
                    <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                    <Ionicons name="chatbubble-outline" size={18} color="#60A5FA" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Waiting for Rider */}
        {!orderData.rider && orderData.status !== 'DELIVERED' && orderData.status !== 'CANCELLED' && (
          <View style={styles.card}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <View style={styles.waitingRow}>
                <ActivityIndicator size="small" color="#60A5FA" />
                <RNText style={[styles.waitingText, { color: 'rgba(255, 255, 255, 0.6)' }]}>Finding delivery partner...</RNText>
              </View>
            </View>
          </View>
        )}

        {/* Store Info */}
        {orderData.store && (
          <View style={styles.card}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <RNText style={[styles.cardTitle, { color: '#FFFFFF' }]}>Store Details</RNText>
              <View style={styles.storeRow}>
                <View style={styles.storeIcon}>
                  <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                  <Ionicons name="storefront-outline" size={20} color="#60A5FA" />
                </View>
                <View style={styles.storeInfo}>
                  <RNText style={[styles.storeName, { color: '#FFFFFF' }]}>{orderData.store.name}</RNText>
                  {orderData.store.address && (
                    <RNText style={[styles.storeAddress, { color: 'rgba(255, 255, 255, 0.6)' }]} numberOfLines={2}>
                      {orderData.store.address}
                    </RNText>
                  )}
                </View>
                {orderData.store.phone && (
                  <TouchableOpacity onPress={handleCallStore} style={styles.callStoreButton}>
                    <Ionicons name="call-outline" size={20} color="#60A5FA" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Order Items / Invoice */}
        <View style={styles.card}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.invoiceHeader}>
              <RNText style={[styles.cardTitle, { color: '#FFFFFF' }]}>Order Details</RNText>
              <View style={[styles.paymentBadge, { backgroundColor: orderData.paymentStatus === 'PAID' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(96, 165, 250, 0.2)' }]}>
                <RNText style={{ color: orderData.paymentStatus === 'PAID' ? '#22C55E' : '#60A5FA', fontSize: 12, fontWeight: '600' }}>
                  {orderData.paymentStatus === 'PAID' ? 'PAID' : 'COD'}
                </RNText>
              </View>
            </View>

            {orderData.items.length === 0 ? (
              <RNText style={[styles.noItems, { color: 'rgba(255, 255, 255, 0.5)' }]}>No items in this order</RNText>
            ) : (
              orderData.items.map((item, idx) => (
                <View key={item.id || idx} style={[styles.orderItemCard, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
                  {item.image && (
                    <Image source={{ uri: item.image }} style={styles.orderItemImage} />
                  )}
                  <View style={styles.orderItemRight}>
                    <RNText style={[styles.orderItemName, { color: '#FFFFFF' }]}>{item.name}</RNText>
                    <View style={styles.orderItemMetaRow}>
                      {item.size && (
                        <View style={[styles.orderItemPill, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                          <RNText style={[styles.orderItemPillText, { color: 'rgba(255, 255, 255, 0.7)' }]}>Size: {item.size}</RNText>
                        </View>
                      )}
                      <View style={[styles.orderItemPill, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                        <RNText style={[styles.orderItemPillText, { color: 'rgba(255, 255, 255, 0.7)' }]}>Qty: {item.quantity}</RNText>
                      </View>
                    </View>
                    <View style={styles.orderItemPriceRow}>
                      <RNText style={[styles.orderItemPrice, { color: '#FFFFFF' }]}>
                        {formatIndianCurrency(item.price * item.quantity)}
                      </RNText>
                    </View>
                  </View>
                </View>
              ))
            )}

            <View style={[styles.divider, { backgroundColor: 'rgba(255, 255, 255, 0.1)' }]} />

            <View style={styles.billRow}>
              <RNText style={[styles.billLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Subtotal</RNText>
              <RNText style={[styles.billValue, { color: '#FFFFFF' }]}>{formatIndianCurrency(subtotal)}</RNText>
            </View>
            <View style={styles.billRow}>
              <RNText style={[styles.billLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Delivery</RNText>
              <RNText style={[styles.billValue, { color: '#FFFFFF' }]}>{formatIndianCurrency(deliveryFee)}</RNText>
            </View>
            <View style={styles.billRow}>
              <RNText style={[styles.billLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Taxes</RNText>
              <RNText style={[styles.billValue, { color: '#FFFFFF' }]}>{formatIndianCurrency(taxes)}</RNText>
            </View>

            <View style={[styles.divider, { backgroundColor: 'rgba(255, 255, 255, 0.1)' }]} />

            <View style={styles.billRow}>
              <RNText style={[styles.grandTotalLabel, { color: '#FFFFFF' }]}>Total</RNText>
              <RNText style={[styles.grandTotalValue, { color: '#60A5FA', fontWeight: '800' }]}>{formatIndianCurrency(grandTotal)}</RNText>
            </View>

            <View style={[styles.paymentRow, { borderTopColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <RNText style={[styles.paymentLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Payment Method</RNText>
              <RNText style={[styles.paymentValue, { color: '#FFFFFF' }]}>
                {orderData.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment'}
              </RNText>
            </View>
          </View>
        </View>

        {/* Customer Support */}
        <View style={styles.card}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <RNText style={[styles.cardTitle, { color: '#FFFFFF' }]}>Need Help?</RNText>
            <TouchableOpacity style={styles.supportRow} onPress={handleCallSupport}>
              <Ionicons name="headset-outline" size={22} color="#60A5FA" />
              <View style={styles.supportInfo}>
                <RNText style={[styles.supportTitle, { color: '#FFFFFF' }]}>Customer Support</RNText>
                <RNText style={[styles.supportSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]}>Call 1800-123-4567</RNText>
              </View>
              <Ionicons name="chevron-forward" size={20} color="rgba(255, 255, 255, 0.5)" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  retryButton: { marginTop: 20, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(96, 165, 250, 0.3)' },
  retryButtonContent: { paddingVertical: 12, paddingHorizontal: 32, borderWidth: 1, borderRadius: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backButton: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  backButtonContent: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  headerContent: { flex: 1, marginLeft: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSubtitle: { fontSize: 13, marginTop: 2 },
  supportButton: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  supportButtonContent: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  statusBanner: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBannerContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  statusBannerText: { marginLeft: 12 },
  statusBannerLabel: { fontSize: 18, fontWeight: '700', color: '#fff' },
  statusBannerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  etaContainer: { alignItems: 'flex-end' },
  etaLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
  etaValue: { fontSize: 20, fontWeight: '800', color: '#fff' },
  card: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', marginBottom: 12 },
  cardContent: { padding: 16, borderWidth: 1, borderRadius: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  timeline: { paddingLeft: 4 },
  timelineItem: { flexDirection: 'row', marginBottom: 12 },
  timelineLeft: { alignItems: 'center', marginRight: 12 },
  timelineDot: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  timelineDotActive: { transform: [{ scale: 1.15 }] },
  timelineLine: { width: 2, height: 20, marginTop: 4 },
  timelineContent: { flex: 1, paddingTop: 2 },
  timelineLabel: { fontSize: 14 },
  timelineSubtitle: { fontSize: 12, marginTop: 2 },
  mapContainer: { height: 200, marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  distanceBadge: { position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, flexDirection: 'row', alignItems: 'center', zIndex: 1 },
  distanceText: { color: '#fff', fontSize: 13, fontWeight: '600', marginLeft: 4 },
  map: { flex: 1 },
  mapPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  storeMarker: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#3B82F6', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  deliveryMarker: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#22C55E', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  riderMarker: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#60A5FA', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  riderRow: { flexDirection: 'row', alignItems: 'center' },
  riderAvatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  riderInfo: { flex: 1, marginLeft: 12 },
  riderName: { fontSize: 16, fontWeight: '600' },
  riderMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  riderRating: { fontSize: 13, marginLeft: 4 },
  riderVehicle: { fontSize: 13 },
  riderActions: { flexDirection: 'row', gap: 8 },
  iconButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(96, 165, 250, 0.3)' },
  iconButtonOutline: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  waitingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  waitingText: { fontSize: 14 },
  storeRow: { flexDirection: 'row', alignItems: 'center' },
  storeIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  storeInfo: { flex: 1, marginLeft: 12 },
  storeName: { fontSize: 15, fontWeight: '600' },
  storeAddress: { fontSize: 13, marginTop: 2 },
  callStoreButton: { padding: 8 },
  invoiceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  paymentBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  noItems: { textAlign: 'center', paddingVertical: 20 },
  orderItemCard: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 12, gap: 12 },
  orderItemImage: { width: 80, height: 100, borderRadius: 12, backgroundColor: 'rgba(148, 163, 184, 0.18)' },
  orderItemRight: { flex: 1, gap: 8 },
  orderItemName: { fontSize: 14, fontWeight: '700' },
  orderItemMetaRow: { flexDirection: 'row', gap: 8 },
  orderItemPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  orderItemPillText: { fontSize: 12, fontWeight: '600' },
  orderItemPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  orderItemPrice: { fontSize: 15, fontWeight: '800' },
  divider: { height: 1, marginVertical: 12 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  billLabel: { fontSize: 14 },
  billValue: { fontSize: 14 },
  grandTotalLabel: { fontSize: 16, fontWeight: '700' },
  grandTotalValue: { fontSize: 18, fontWeight: '800' },
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  paymentLabel: { fontSize: 13 },
  paymentValue: { fontSize: 13, fontWeight: '600' },
  codesRow: { flexDirection: 'row', gap: 16 },
  codeItem: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.03)' },
  codeLabel: { fontSize: 12 },
  codeValue: { fontSize: 20, fontWeight: '700', marginTop: 4 },
  supportRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  supportInfo: { flex: 1, marginLeft: 12 },
  supportTitle: { fontSize: 15, fontWeight: '600' },
  supportSubtitle: { fontSize: 13, marginTop: 2 },
});

export default OrderTrackingScreen;
