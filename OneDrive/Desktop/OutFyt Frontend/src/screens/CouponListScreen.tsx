import React, { useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Text } from '../components/ui/Text';
import { useTheme } from '../theme/ThemeProvider';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useCouponStore } from '../store/couponStore';
import { useCartStore } from '../store/cartStore';
import { formatIndianCurrency } from '../utils/currency';

type CouponsNavigationProp = StackNavigationProp<RootStackParamList, 'Coupons'>;

const formatCurrency = (value: number) => formatIndianCurrency(value ?? 0);

const CouponListScreen = () => {
  const navigation = useNavigation<CouponsNavigationProp>();
  const theme = useTheme();

  const coupons = useCouponStore((state) => state.coupons);
  const loading = useCouponStore((state) => state.loading);
  const error = useCouponStore((state) => state.error);
  const fetchCoupons = useCouponStore((state) => state.fetchCoupons);
  const applyCoupon = useCartStore((state) => state.applyCoupon);

  const handleRefresh = useCallback(async () => {
    try {
      await fetchCoupons();
    } catch (err) {
      console.error('Failed to fetch coupons', err);
    }
  }, [fetchCoupons]);

  useEffect(() => {
    if (!loading && coupons.length === 0 && !error) {
      handleRefresh();
    }
  }, [coupons.length, error, handleRefresh, loading]);

  const handleBack = () => navigation.goBack();

  const handleSelectCoupon = (couponId: string) => {
    const target = coupons.find((coupon) => coupon.id === couponId);
    if (!target) {
      return;
    }
    applyCoupon(target);
    navigation.goBack();
  };

  const renderCoupon = ({ item }: { item: typeof coupons[number] }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => handleSelectCoupon(item.id)}
      style={styles.couponCard}
    >
      <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.couponCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
        <View style={styles.couponHeader}>
          <View style={styles.couponTitleBlock}>
            <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }}>
              {item.code}
            </Text>
            {item.discountAmount ? (
              <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '600' }}>
                Save {formatCurrency(item.discountAmount)}
              </Text>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={16} color="rgba(255, 255, 255, 0.5)" />
        </View>
        {item.description ? (
          <Text variant="bodySm" style={{ marginTop: 4, color: 'rgba(255, 255, 255, 0.6)' }}>
            {item.description}
          </Text>
        ) : null}
        {item.minimumOrderAmount ? (
          <Text variant="bodySm" style={{ marginTop: 6, color: 'rgba(255, 255, 255, 0.5)' }}>
            Minimum order {formatCurrency(item.minimumOrderAmount)}
          </Text>
        ) : null}
        <View style={styles.applyPill}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.applyPillContent, { borderColor: 'rgba(96, 165, 250, 0.3)' }]}>
            <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '700' }}>
              Tap to apply
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const keyExtractor = (item: typeof coupons[number]) => item.id;

  const renderContent = () => {
    if (loading && coupons.length === 0) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#60A5FA" />
          <Text variant="bodySm" style={{ marginTop: 12, color: 'rgba(255, 255, 255, 0.5)' }}>
            Fetching the best offers for you…
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={48} color="rgba(255, 255, 255, 0.5)" />
          <Text variant="body" style={{ marginTop: 10, color: '#FFFFFF' }}>
            Unable to load coupons right now
          </Text>
          <Text variant="bodySm" style={{ marginTop: 6, color: 'rgba(255, 255, 255, 0.5)' }}>
            Pull to refresh or tap the button below to try again.
          </Text>
          <TouchableOpacity
            onPress={handleRefresh}
            style={styles.retryButton}
            activeOpacity={0.9}
          >
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']} style={StyleSheet.absoluteFill} />
            <Text variant="body" style={{ color: '#0F172A', fontWeight: '700' }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (coupons.length === 0) {
      return (
        <View style={styles.centerState}>
          <Ionicons name="pricetag-outline" size={56} color="rgba(255, 255, 255, 0.5)" />
          <Text variant="body" style={{ marginTop: 12, color: '#FFFFFF' }}>
            No coupons yet
          </Text>
          <Text variant="bodySm" style={{ marginTop: 6, color: 'rgba(255, 255, 255, 0.5)' }}>
            We will add offers as soon as they are available for you.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={coupons}
        keyExtractor={keyExtractor}
        renderItem={renderCoupon}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        showsVerticalScrollIndicator={false}
        refreshing={loading}
        onRefresh={handleRefresh}
      />
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.85}
          style={styles.headerIconButton}
        >
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.headerIconButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
          Available coupons
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      {renderContent()}
    </View>
  );
};

 const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerIconButtonContent: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  listContent: {
    paddingBottom: 40,
  },
  couponCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  couponCardContent: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 18,
  },
  couponHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  couponTitleBlock: {
    flex: 1,
    gap: 4,
  },
  applyPill: {
    alignSelf: 'flex-start',
    marginTop: 12,
    overflow: 'hidden',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  applyPillContent: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
  },
  retryButton: {
    marginTop: 16,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
 });

 export default CouponListScreen;
