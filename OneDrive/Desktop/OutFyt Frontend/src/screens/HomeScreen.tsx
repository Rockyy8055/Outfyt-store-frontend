import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, AppStateStatus, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { MainTabParamList, RootStackParamList } from '../navigation/AppNavigator';
import { useAddressStore } from '../store/addressStore';
import { useTheme } from '../theme/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  LocationBar,
  MainSearchBar,
  TogglePill,
  QuickIconButton,
  BannerCard,
  CategoryPill,
  FilterChipPill,
  FeaturedStoreCard,
  RecommendedProductCard,
  QuickActionTile,
  SectionHeader,
} from '../components/home/HomeComponents';
import {
  homeLocation,
  quickFilterToggles,
  quickFilterIconButtons,
  homeBanners,
  fashionCategories,
  filterChips,
  recommendedProducts,
  quickActionCards,
} from '../utils/homeMockData';
import type { FeaturedStore } from '../utils/homeMockData';
import { useNearbyStores } from '../hooks/useNearbyStores';
import { Text } from '../components/ui/Text';
import { InlineSpinner } from '../components/ui/InlineSpinner';
import { ViewCartBar } from '../components/cart/ViewCartBar';
import { useShopStore } from '../store/shopStore';

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  StackNavigationProp<RootStackParamList>
>;

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const setSelectedShop = useShopStore((s) => s.setSelectedShop);
  const addresses = useAddressStore((state) => state.addresses);
  const selectedAddressId = useAddressStore((state) => state.selectedAddressId);
  const currentLocation = useAddressStore((state) => state.currentLocation);
  const locationPermissionDenied = useAddressStore((state) => state.locationPermissionDenied);
  const setSelectedAddress = useAddressStore((state) => state.setSelectedAddress);
  const clearCurrentLocation = useAddressStore((state) => state.clearCurrentLocation);
  const fetchCurrentLocation = useAddressStore((state) => state.fetchCurrentLocation);
  const selectedAddress = useMemo(
    () => addresses.find((address) => address.id === selectedAddressId),
    [addresses, selectedAddressId]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeToggleIds, setActiveToggleIds] = useState<string[]>(
    quickFilterToggles.filter((toggle) => toggle.activeByDefault).map((toggle) => toggle.id)
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(fashionCategories[0]?.id ?? 'all');
  const [activeFilterId, setActiveFilterId] = useState<string>(filterChips[0]?.id ?? 'filters');
  const [bookmarkedStoreIds, setBookmarkedStoreIds] = useState<string[]>([]);
  const {
    stores: nearbyStores,
    loading: loadingNearbyStores,
    refreshing: refreshingNearbyStores,
    error: nearbyStoresError,
    permissionDenied: nearbyPermissionDenied,
    refetch: refetchNearbyStores,
    refresh: refreshNearbyStores,
  } = useNearbyStores(30);

  const recommendedProductRows = useMemo(() => {
    const rows: Array<typeof recommendedProducts> = [];
    for (let index = 0; index < recommendedProducts.length; index += 2) {
      rows.push(recommendedProducts.slice(index, index + 2));
    }
    return rows;
  }, []);

  const nearbyStoreCards = useMemo(() => {
    const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1600&q=80';

    const formatDistance = (raw?: number | null) => {
      if (raw === null || raw === undefined) return 'Nearby';
      const distance = typeof raw === 'number' ? raw : Number(raw);
      if (Number.isNaN(distance)) return 'Nearby';
      const precision = distance < 1 ? 2 : 1;
      return `${distance.toFixed(precision)} km`;
    };

    const pickImage = (store: typeof nearbyStores[number]) =>
      store.image_url ||
      store.imageUrl ||
      store.logo_url ||
      store.logoUrl ||
      store.cover_image ||
      store.coverImage ||
      store.banner_url ||
      store.bannerUrl ||
      FALLBACK_IMAGE;

    return nearbyStores.map((store) => {
      const distanceRaw =
        store.distance_km ?? store.distanceKm ?? (typeof store.distance === 'number' ? store.distance : undefined);
      const ratingValue = typeof store.rating === 'number' ? store.rating : 4.6;
      const candidateId =
        store.id ??
        store.store_id ??
        store.storeId ??
        store.storeID ??
        (typeof store.slug === 'string' ? store.slug : undefined);

      return {
        id: candidateId ? String(candidateId) : undefined,
        name: store.store_name ?? store.name ?? 'Store',
        distance: formatDistance(distanceRaw),
        rating: ratingValue,
        deliveryInfo: store.delivery_info ?? 'Express delivery · Try at home in 24h',
        tryAtHome: Boolean(store.try_at_home ?? true),
        expressDelivery: Boolean(store.express_delivery ?? true),
        offerTag: store.offer_tag ?? undefined,
        image: pickImage(store),
        rawStore: store,
      };
    });
  }, [nearbyStores]);

  const nearbyFeaturedCards = useMemo(
    () =>
      nearbyStoreCards
        .filter((card): card is typeof card & { id: string } => Boolean(card.id))
        .map((card) => ({
          data: {
            id: card.id,
            name: card.name,
            distance: card.distance,
            rating: card.rating,
            deliveryInfo: card.deliveryInfo,
            tryAtHome: card.tryAtHome,
            expressDelivery: card.expressDelivery,
            offerTag: card.offerTag,
            image: card.image,
          } satisfies FeaturedStore,
          rawStore: card.rawStore,
        })),
    [nearbyStoreCards]
  );

  useEffect(() => {
    if (addresses.length > 0) {
      if (!selectedAddressId) {
        setSelectedAddress(addresses[0].id);
      }
      if (currentLocation) {
        clearCurrentLocation();
      }
      return;
    }
    if (!currentLocation && !locationPermissionDenied) {
      fetchCurrentLocation();
    }
  }, [addresses, clearCurrentLocation, currentLocation, fetchCurrentLocation, locationPermissionDenied, selectedAddressId, setSelectedAddress]);

  useFocusEffect(
    useCallback(() => {
      const handleAppStateChange = (nextState: AppStateStatus) => {
        if (nextState === 'active' && !selectedAddressId && !currentLocation && !locationPermissionDenied) {
          fetchCurrentLocation();
        }
      };

      const subscription = AppState.addEventListener('change', handleAppStateChange);
      return () => subscription.remove();
    }, [currentLocation, fetchCurrentLocation, locationPermissionDenied, selectedAddressId])
  );

  useFocusEffect(
    useCallback(() => {
      refetchNearbyStores();
    }, [refetchNearbyStores])
  );

  const locationTitle = selectedAddress
    ? selectedAddress.label
    : currentLocation
    ? 'Current location'
    : 'Select location';
  const locationAddress = selectedAddress?.fullAddress
    ? selectedAddress.fullAddress
    : currentLocation?.fullAddress ?? (locationPermissionDenied ? 'Select location' : homeLocation.address);

  const isToggleActive = (id: string) => activeToggleIds.includes(id);

  const handleTogglePress = (id: string) => {
    setActiveToggleIds((prev) =>
      prev.includes(id) ? prev.filter((toggleId) => toggleId !== id) : [...prev, id]
    );
  };

  const handleQuickIconPress = (id: string) => {
    // Placeholder for future quick actions integration
    console.log('Quick icon pressed:', id);
  };

  const handleBookmarkPress = (id: string) => {
    setBookmarkedStoreIds((prev) =>
      prev.includes(id) ? prev.filter((storeId) => storeId !== id) : [...prev, id]
    );
  };

  const handleNearbyRefresh = useCallback(() => {
    if (!loadingNearbyStores) {
      refetchNearbyStores();
    }
  }, [loadingNearbyStores, refetchNearbyStores]);

  const handleNearbyRetry = useCallback(() => {
    refetchNearbyStores();
  }, [refetchNearbyStores]);

  const handleStorePress = useCallback(
    (store: typeof nearbyStores[number], providedId?: string) => {
      const candidateId =
        providedId ??
        store.id ??
        store.store_id ??
        store.storeId ??
        store.storeID ??
        (typeof store.slug === 'string' ? store.slug : undefined);

      if (!candidateId) {
        console.warn('Unable to navigate to store detail: missing store id', store);
        return;
      }

      const rawDistance =
        store.distance_km ??
        store.distanceKm ??
        (typeof store.distance === 'number' ? store.distance : Number(store.distance ?? Number.NaN));

      const numericDistance =
        typeof rawDistance === 'number' && !Number.isNaN(rawDistance)
          ? rawDistance
          : Number.isFinite(rawDistance)
          ? (rawDistance as number)
          : undefined;

      setSelectedShop({
        ...store,
        id: String(candidateId),
        name: store.store_name ?? store.name ?? 'Store',
      });

      navigation.navigate('StoreDetail', {
        storeId: String(candidateId),
        distanceKm: typeof numericDistance === 'number' ? numericDistance : undefined,
      });
    },
    [navigation, setSelectedShop]
  );

  const renderNearbyContent = () => {
    if (loadingNearbyStores && !refreshingNearbyStores) {
      return (
        <View style={styles.nearbyState}>
          <InlineSpinner size="large" />
          <Text variant="body" muted style={styles.nearbyStateText}>
            Finding online stores around you…
          </Text>
        </View>
      );
    }

    if (nearbyPermissionDenied) {
      return (
        <View style={styles.nearbyState}>
          <Text variant="body" muted style={styles.nearbyStateText}>
            Enable location access to discover live stores near you.
          </Text>
          <TouchableOpacity onPress={handleNearbyRetry} style={[styles.nearbyCta, { borderColor: theme.colors.accent }]}> 
            <Text variant="body" style={{ color: theme.colors.accent }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (nearbyStoresError) {
      return (
        <View style={styles.nearbyState}>
          <Text variant="body" muted style={styles.nearbyStateText}>
            {nearbyStoresError}
          </Text>
          <TouchableOpacity onPress={handleNearbyRetry} style={[styles.nearbyCta, { borderColor: theme.colors.accent }]}> 
            <Text variant="body" style={{ color: theme.colors.accent }}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (!nearbyFeaturedCards.length) {
      return (
        <View style={styles.nearbyState}>
          <Text variant="body" muted style={styles.nearbyStateText}>
            No online stores around you right now. Check back soon!
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.nearbyList}>
        {nearbyFeaturedCards.map(({ data, rawStore }) => (
          <FeaturedStoreCard
            key={data.id}
            data={data}
            bookmarked={bookmarkedStoreIds.includes(data.id)}
            onBookmarkPress={handleBookmarkPress}
            onPress={() => handleStorePress(rawStore, data.id)}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 12,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshingNearbyStores}
            onRefresh={refreshNearbyStores}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <LocationBar
          title={locationTitle}
          address={locationAddress}
          onPressLocation={() => navigation.navigate('LocationSelect')}
          onPressProfile={() => navigation.navigate('Profile')}
        />

        <MainSearchBar
          placeholder="Search for clothes, brands or stores"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onVoicePress={() => console.log('Voice search')}
          onCameraPress={() => console.log('Visual search')}
        />

        <View
          style={[styles.quickFiltersRow, { borderBottomColor: theme.colors.divider }]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickFiltersScroll}
            style={styles.quickFiltersScrollView}
          >
            {quickFilterToggles.map((toggle) => (
              <TogglePill
                key={toggle.id}
                data={toggle}
                active={isToggleActive(toggle.id)}
                onToggle={handleTogglePress}
              />
            ))}
          </ScrollView>
          <View style={styles.quickFilterIcons}>
            {quickFilterIconButtons.map((iconButton) => (
              <QuickIconButton key={iconButton.id} data={iconButton} onPress={handleQuickIconPress} />
            ))}
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bannerCarousel}>
          {homeBanners.map((banner, index) => (
            <BannerCard key={banner.id} data={banner} index={index} />
          ))}
        </ScrollView>

        <View style={styles.sectionSpacing}>
          <SectionHeader title="Categories" actionLabel="See all" onPressAction={() => console.log('See all categories')} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {fashionCategories.map((category) => (
              <CategoryPill
                key={category.id}
                data={category}
                selected={selectedCategoryId === category.id}
                onPress={setSelectedCategoryId}
              />
            ))}
          </ScrollView>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {filterChips.map((chip) => (
            <FilterChipPill
              key={chip.id}
              data={chip}
              active={activeFilterId === chip.id}
              onPress={setActiveFilterId}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionSpacing}>
          <SectionHeader
            title="Nearby stores"
            actionLabel="Refresh"
            onPressAction={handleNearbyRefresh}
          />
          <View style={[styles.nearbyContainer, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            {renderNearbyContent()}
          </View>
        </View>

        <View style={styles.sectionSpacing}>
          <SectionHeader
            title="Recommended for you"
            actionLabel="Personalize"
            onPressAction={() => console.log('Personalize recommendations')}
          />
          <View style={styles.productGrid}>
            {recommendedProductRows.map((row, rowIndex) => (
              <View key={`product-row-${rowIndex}`} style={styles.productRow}>
                {row.map((product) => (
                  <RecommendedProductCard key={product.id} data={product} />
                ))}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionSpacing}>
          <SectionHeader
            title="Quick actions"
            actionLabel="See more"
            onPressAction={() => console.log('See more quick actions')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsScroll}
          >
            {quickActionCards.map((actionCard) => (
              <QuickActionTile key={actionCard.id} data={actionCard} onPress={(id) => console.log('Quick action', id)} />
            ))}
          </ScrollView>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
      <ViewCartBar />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  quickFiltersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 16,
  },
  quickFiltersScrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  quickFiltersScroll: {
    paddingRight: 12,
  },
  quickFilterIcons: {
    flexDirection: 'row',
    marginLeft: 12,
  },
  bannerCarousel: { paddingVertical: 24, paddingRight: 32 },
  sectionSpacing: {
    marginTop: 32,
  },
  categoryScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingRight: 32,
  },
  filterScroll: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingRight: 32,
  },
  nearbyContainer: {
    marginTop: 16,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  nearbyState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  nearbyStateText: {
    textAlign: 'center',
  },
  nearbyCta: {
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth + 0.5,
  },
  nearbyList: {
    gap: 12,
  },
  nearbyCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  nearbyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  storeStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  nearbyCardTitle: {
    flex: 1,
  },
  nearbyCardSubtitle: {
    lineHeight: 18,
  },
  nearbyCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nearbyDistanceBadge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  productGrid: {
    paddingHorizontal: 14,
  },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  quickActionsScroll: {
    paddingHorizontal: 20,
    paddingRight: 36,
    paddingBottom: 12,
  },
  bottomSpacing: { height: 40 },
  bottomNavIconActive: {
    backgroundColor: 'rgba(96, 165, 250, 0.12)',
  },
  bottomNavLabel: {
    marginTop: 6,
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  bottomNavLabelActive: {
    color: '#60A5FA',
    fontWeight: '600',
  },
});

export default HomeScreen;