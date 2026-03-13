import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  RefreshControl,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import {
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  RootStackParamList,
} from '../navigation/AppNavigator';
import { supabase } from '../services/supabase';
import { useTheme } from '../theme/ThemeProvider';
import { useShopStore } from '../store/shopStore';
import { Text } from '../components/ui/Text';
import { InlineSpinner } from '../components/ui/InlineSpinner';
import { PillLabel } from '../components/ui/PillLabel';
import { useStoreDetails } from '../hooks/useStoreDetails';
import { StoreProduct, useStoreProducts } from '../hooks/useStoreProducts';
import { useCartStore } from '../store/cartStore';
import { ViewCartBar } from '../components/cart/ViewCartBar';

type StoreDetailRouteProp = RouteProp<RootStackParamList, 'StoreDetail'>;
type StoreDetailNavigationProp = StackNavigationProp<RootStackParamList, 'StoreDetail'>;

const PRODUCT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80';

type FilterChip = {
  id: string;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionable?: boolean;
};

const FILTER_CHIPS: FilterChip[] = [
  { id: 'filters', label: 'Filters', icon: 'options-outline', actionable: true },
  { id: 'reordered', label: 'Highly reordered' },
  { id: 'offers', label: 'Offers' },
];

const formatDistanceLabel = (value?: number | null) => {
  if (value === null || value === undefined) return 'Nearby';
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return 'Nearby';
  const precision = numeric < 1 ? 2 : 1;
  return `${numeric.toFixed(precision)} km`;
};

const resolveProductName = (product: StoreProduct) => product.name ?? product.product_name ?? 'Product';

const FALLBACK_CATEGORY = 'All items';
const PRODUCT_ROW_HEIGHT = 196;

const StoreDetailScreen: React.FC = () => {
  const route = useRoute<StoreDetailRouteProp>();
  const navigation = useNavigation<StoreDetailNavigationProp>();
  const theme = useTheme();
  const setSelectedShop = useShopStore((s) => s.setSelectedShop);

  const insets = useSafeAreaInsets();
  const searchRef = useRef<TextInput>(null);
  const listRef = useRef<FlatList<StoreProduct>>(null);

  const { storeId, distanceKm: initialDistanceKm } = route.params;

  const {
    store,
    loading: storeLoading,
    error: storeError,
    refetch: refetchStore,
  } = useStoreDetails(storeId);

  const {
    products,
    loading: productsLoading,
    refreshing: productsRefreshing,
    error: productsError,
    refresh: refreshProducts,
  } = useStoreProducts(storeId);

  const cartItems = useCartStore((state) => state.items);

  const totalItems = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);
  const totalPrice = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems]
  );
  const unlockThreshold = 100;
  const amountToUnlock = Math.max(unlockThreshold - totalPrice, 0);

  const [searchQuery, setSearchQuery] = useState('');

  const [activeChip, setActiveChip] = useState<string>('reordered');
  const [collectionsVisible, setCollectionsVisible] = useState(false);

  const displayName = store?.store_name ?? 'Store';
  const cityLabel = store?.city ?? 'Location available soon';
  const addressLine = store?.address_line ?? '';
  const isOnline = Boolean(store?.is_online);
  const distanceLabel = formatDistanceLabel(
    store?.distance_km ?? (typeof initialDistanceKm === 'number' ? initialDistanceKm : undefined)
  );
  const ratingValue = store?.rating ? Number(store.rating).toFixed(1) : '4.2';
  const ratingSupportText = store?.rating_count ? `By ${store.rating_count}+` : 'By 40+';
  const serviceTimeLabel = store?.service_eta ?? '35-40 mins · Schedule for later';
  const packagingLabel = store?.packaging_note ?? 'No packaging charges';
  const deliveryOfferLabel = store?.offers_summary ?? 'Free delivery above ₹99';
  const offersCountLabel = store?.offers_count ? `${store.offers_count} offers` : '2 offers';

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) {
      return products;
    }
    const lowered = searchQuery.trim().toLowerCase();
    return products.filter((product) => resolveProductName(product).toLowerCase().includes(lowered));
  }, [products, searchQuery]);

  const visibleProducts = useMemo(() => {
    if (activeChip === 'offers') {
      return filteredProducts.filter((product) => Boolean(product.offer));
    }
    return filteredProducts;
  }, [activeChip, filteredProducts]);

  const categorySummary = useMemo(() => {
    if (!visibleProducts.length) {
      return [] as { name: string; count: number; firstIndex: number }[];
    }

    const summaryMap = new Map<string, { name: string; count: number; firstIndex: number }>();
    visibleProducts.forEach((product, index) => {
      const rawName = typeof product.category === 'string' && product.category.trim().length
        ? product.category.trim()
        : FALLBACK_CATEGORY;

      if (!summaryMap.has(rawName)) {
        summaryMap.set(rawName, { name: rawName, count: 0, firstIndex: index });
      }
      const group = summaryMap.get(rawName);
      if (group) {
        group.count += 1;
      }
    });
    return Array.from(summaryMap.values());
  }, [visibleProducts]);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  useEffect(() => {
    if (!storeId) return;
    setSelectedShop({
      id: storeId,
      name: displayName,
    });
  }, [displayName, setSelectedShop, storeId]);

  const handleChipPress = useCallback((chip: FilterChip) => {
    if (chip.actionable) {
      console.log('Filter sheet coming soon');
      return;
    }
    setActiveChip(chip.id);
  }, []);

  const handleCollectionsPress = useCallback(() => {
    setCollectionsVisible(true);
  }, []);

  const handleCollectionSelect = useCallback(
    (targetIndex: number) => {
      setCollectionsVisible(false);
      const clampedIndex = Math.max(0, Math.min(targetIndex, visibleProducts.length - 1));

      requestAnimationFrame(() => {
        try {
          listRef.current?.scrollToIndex({ index: clampedIndex, animated: true, viewPosition: 0 });
        } catch (error) {
          listRef.current?.scrollToOffset({ offset: PRODUCT_ROW_HEIGHT * clampedIndex, animated: true });
        }
      });
    },
    [visibleProducts.length]
  );

  const handleViewCartPress = useCallback(() => {
    setSelectedShop({
      id: storeId,
      name: displayName,
    });
    navigation.navigate('Checkout');
  }, [displayName, navigation, setSelectedShop, storeId]);

  const renderListEmpty = useCallback(() => {
    if (productsLoading) {
      return (
        <View style={styles.emptyState}>
          <InlineSpinner size="large" />
          <Text variant="body" muted style={styles.emptyText}>
            Loading products…
          </Text>
        </View>
      );
    }

    if (productsError) {
      return (
        <View style={styles.emptyState}>
          <Text variant="body" muted style={styles.emptyText}>
            {productsError}
          </Text>
          <TouchableOpacity
            onPress={refreshProducts}
            style={[styles.retryButton, { borderColor: theme.colors.accent }]}
          >
            <Text variant="body" style={{ color: theme.colors.accent }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Text variant="body" muted style={styles.emptyText}>
          Products will appear here soon.
        </Text>
      </View>
    );
  }, [productsError, productsLoading, refreshProducts, theme.colors.accent]);

  const renderProductCard = useCallback(
    ({ item }: { item: StoreProduct }) => {
      const productName = resolveProductName(item);
      const price = Number(item.price ?? 0);
      const offer = item.offer ? String(item.offer) : undefined;
      const imageUri = item.resolvedImage ?? PRODUCT_FALLBACK_IMAGE;

      return (
        <View style={styles.productRow}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.productRowContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.productDetails}>
              <View style={styles.reorderRow}>
                <View style={styles.vegDot} />
                <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                  Highly reordered
                </Text>
              </View>
              <Text variant="title" style={[styles.productName, { color: '#FFFFFF' }]} numberOfLines={2}>
                {productName}
              </Text>
              <Text variant="body" style={[styles.productPrice, { color: '#FFFFFF' }]}>
                ₹{price.toLocaleString('en-IN')}
              </Text>
              <View style={styles.productMeta}>
                {offer ? <PillLabel label={offer} tone="warning" compact /> : null}
                {item.category ? (
                  <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                    {item.category}
                  </Text>
                ) : null}
              </View>
              <View style={styles.productActions}>
                <TouchableOpacity style={styles.iconBadge} activeOpacity={0.8}>
                  <Ionicons name="bookmark-outline" size={16} color="rgba(255, 255, 255, 0.5)" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconBadge} activeOpacity={0.8}>
                  <Ionicons name="share-outline" size={16} color="rgba(255, 255, 255, 0.5)" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.productImageWrapper}>
              <Image source={{ uri: imageUri }} style={styles.productImage} resizeMode="cover" />
              <TouchableOpacity
                onPress={() => {
                  setSelectedShop({
                    id: storeId,
                    name: displayName,
                  });
                  navigation.navigate('ViewProduct', { storeId, product: item });
                }}
                activeOpacity={0.9}
                style={styles.viewPill}
              >
                <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                <Text variant="body" style={{ color: '#FFFFFF', fontWeight: '700' }}>
                  View
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    },
    [displayName, navigation, storeId, setSelectedShop]
  );

  const aboutCard = useMemo(() => (
    <View style={styles.aboutCard}>
      <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.aboutCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
        <Text variant="title" style={{ marginBottom: theme.spacing.sm, color: '#FFFFFF' }}>
          About this store
        </Text>
        <View style={styles.aboutRow}>
          <Ionicons name="business" size={16} color="rgba(255, 255, 255, 0.6)" />
          <Text variant="body" style={{ marginLeft: theme.spacing.sm, color: '#FFFFFF' }}>
            {displayName}
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Ionicons name="location" size={16} color="rgba(255, 255, 255, 0.6)" />
          <Text variant="body" style={{ marginLeft: theme.spacing.sm, color: '#FFFFFF' }}>
            {cityLabel}
          </Text>
        </View>
        {addressLine ? (
          <View style={styles.aboutRow}>
            <Ionicons name="map" size={16} color="rgba(255, 255, 255, 0.6)" />
            <Text variant="body" style={{ marginLeft: theme.spacing.sm, color: '#FFFFFF' }}>
              {addressLine}
            </Text>
          </View>
        ) : null}
        <View style={[styles.aboutRow, { marginTop: theme.spacing.lg }]}>
          <Ionicons name="flash" size={16} color="#60A5FA" />
          <Text variant="bodySm" style={{ marginLeft: theme.spacing.sm, color: 'rgba(255, 255, 255, 0.6)' }}>
            Seamless fittings, curated looks, priority support.
          </Text>
        </View>
      </View>
    </View>
  ), [addressLine, cityLabel, displayName, theme.spacing.lg, theme.spacing.sm]);

  const renderHeader = useMemo(() => (
    <View style={[styles.headerWrapper, { paddingTop: insets.top + 12 }]} >
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.8}
          style={styles.circleButton}
        >
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.circleButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.searchContainerContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="search" size={16} color="rgba(255, 255, 255, 0.5)" />
            <TextInput
              ref={searchRef}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search products"
              placeholderTextColor="rgba(255, 255, 255, 0.4)"
              style={[styles.searchInput, { color: '#FFFFFF' }]}
              returnKeyType="search"
            />
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.8} style={styles.circleButton}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.circleButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="ellipsis-horizontal" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.storeSummaryBlock}>
        <Text variant="headline" style={[styles.storeName, { color: '#FFFFFF' }]}>
          {displayName}
        </Text>
        <View style={styles.ratingRow}>
          <View style={styles.ratingChip}>
            <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.ratingChipContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <Ionicons name="star" size={14} color="#60A5FA" />
              <Text variant="bodySm" style={[styles.ratingValue, { color: '#FFFFFF' }]}>{ratingValue}</Text>
              <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>{ratingSupportText}</Text>
            </View>
          </View>
          <PillLabel label={isOnline ? 'Live now' : 'Offline'} tone={isOnline ? 'success' : 'warning'} compact />
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="navigate" size={16} color="rgba(255, 255, 255, 0.5)" />
          <Text variant="bodySm" style={[styles.infoText, { color: 'rgba(255, 255, 255, 0.6)' }]}>
            {distanceLabel} • {cityLabel}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={16} color="rgba(255, 255, 255, 0.5)" />
          <Text variant="bodySm" style={[styles.infoText, { color: 'rgba(255, 255, 255, 0.6)' }]}>
            {serviceTimeLabel}
          </Text>
        </View>

        <View style={styles.packagingBadge}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.packagingBadgeContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="checkbox-outline" size={14} color="#60A5FA" />
            <Text variant="bodySm" style={[styles.packagingText, { color: '#FFFFFF' }]}>{packagingLabel}</Text>
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.85} style={styles.offerRow}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.offerRowContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.offerInfo}>
              <Ionicons name="gift-outline" size={16} color="#60A5FA" />
              <Text variant="body" style={[styles.offerText, { color: '#FFFFFF' }]}>{deliveryOfferLabel}</Text>
            </View>
            <View style={styles.offerCount}>
              <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '600' }}>{offersCountLabel}</Text>
              <Ionicons name="chevron-down" size={14} color="#60A5FA" />
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.filterRow}>
          {FILTER_CHIPS.map((chip) => {
            const isActive = !chip.actionable && activeChip === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                activeOpacity={0.85}
                onPress={() => handleChipPress(chip)}
                style={styles.filterChip}
              >
                <BlurView intensity={isActive ? 40 : 25} tint="dark" style={StyleSheet.absoluteFill} />
                {isActive && (
                  <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
                )}
                <View style={[styles.filterChipContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.1)' }]}>
                  {chip.icon ? (
                    <Ionicons name={chip.icon} size={14} color={isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.7)'} style={{ marginRight: 6 }} />
                  ) : null}
                  <Text variant="bodySm" style={{ color: '#FFFFFF', fontWeight: '600' }}>{chip.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
            Recommended for you
          </Text>
          <TouchableOpacity activeOpacity={0.8} onPress={handleCollectionsPress}>
            <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '600' }}>
              Collections
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  ), [activeChip, addressLine, cityLabel, deliveryOfferLabel, displayName, handleBack, handleChipPress, handleCollectionsPress, insets.top, isOnline, offersCountLabel, packagingLabel, ratingSupportText, ratingValue, searchQuery, serviceTimeLabel, distanceLabel]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <FlatList
        ref={listRef}
        data={visibleProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderProductCard}

        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={aboutCard}
        ListEmptyComponent={renderListEmpty}
        refreshControl={
          <RefreshControl
            refreshing={productsRefreshing}
            onRefresh={refreshProducts}
            tintColor="#60A5FA"
            colors={['#60A5FA']}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      <TouchableOpacity
        activeOpacity={0.9}
        style={[styles.menuFab, { bottom: 40 + insets.bottom, zIndex: 50, elevation: 12 }]}
        onPress={handleCollectionsPress}
      >
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
        <Ionicons name="menu-outline" size={18} color="#FFFFFF" />
        <Text variant="body" style={{ color: '#FFFFFF', fontWeight: '700' }}>
          Collections
        </Text>
      </TouchableOpacity>

      <ViewCartBar />

      <Modal
        transparent
        animationType="fade"
        visible={collectionsVisible}
        onRequestClose={() => setCollectionsVisible(false)}
      >
        <TouchableOpacity
          style={styles.collectionsBackdrop}
          activeOpacity={1}
          onPress={() => setCollectionsVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.collectionsSheet} onPress={() => {}}>
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.collectionsSheetContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <View style={styles.collectionsHeader}>
                <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                  Collections
                </Text>
                <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                  {categorySummary.reduce((sum, item) => sum + item.count, 0)} items
                </Text>
              </View>

              <View style={styles.collectionsList}>
                {categorySummary.map((category) => (
                  <TouchableOpacity
                    key={category.name}
                    activeOpacity={0.85}
                    style={styles.collectionRow}
                    onPress={() => handleCollectionSelect(category.firstIndex)}
                  >
                    <View style={styles.collectionNameCell}>
                      <Text variant="body" style={{ fontWeight: '600', color: '#FFFFFF' }}>
                        {category.name}
                      </Text>
                    </View>
                    <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                      {category.count}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity activeOpacity={0.85} style={styles.collectionsClose} onPress={() => setCollectionsVisible(false)}>
                <Ionicons name="close" size={16} color="#FFFFFF" />
                <Text variant="body" style={{ fontWeight: '600', color: '#FFFFFF' }}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 240,
  },
  headerWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  circleButtonContent: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  searchContainer: {
    flex: 1,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchContainerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 40,
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: 14,
  },
  storeSummaryBlock: {
    gap: 16,
  },
  storeName: {
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingChip: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
  },
  ratingChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
  },
  ratingValue: {
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    flex: 1,
  },
  packagingBadge: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
  },
  packagingBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
  },
  packagingText: {
    fontWeight: '600',
  },
  offerRow: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
  },
  offerRowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 16,
  },
  offerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterChip: {
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productRow: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
  },
  productRowContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderRadius: 16,
  },
  productDetails: {
    flex: 1,
    gap: 12,
  },
  reorderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#60A5FA',
  },
  productName: {
    fontWeight: '700',
  },
  productPrice: {
    fontWeight: '700',
  },
  productMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  productActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  productImageWrapper: {
    width: 120,
    height: 140,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  productImage: {
    flex: 1,
  },
  viewPill: {
    position: 'absolute',
    bottom: 12,
    left: 18,
    right: 18,
    height: 36,
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth + 0.5,
  },
  aboutCard: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 120,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
  },
  aboutCardContent: {
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuFab: {
    position: 'absolute',
    right: 24,
    zIndex: 50,
    elevation: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  cartTray: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  unlockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  unlockText: {
    flex: 1,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
  },
  cartSummaryCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 4,
  },
  viewCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14,
    gap: 8,
  },
  viewCartButtonText: {
    fontWeight: '700',
  },
  collectionsBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 11, 20, 0.55)',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  collectionsSheet: {
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    gap: 20,
  },
  collectionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collectionsList: {
    gap: 14,
  },
  collectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  collectionNameCell: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  collectionsClose: {
    marginTop: 8,
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
});

export default StoreDetailScreen;