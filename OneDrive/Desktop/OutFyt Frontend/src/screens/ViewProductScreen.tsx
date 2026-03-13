import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/ui/Text';
import { useStoreProducts, StoreProduct } from '../hooks/useStoreProducts';
import { useCartStore } from '../store/cartStore';
import { InlineSpinner } from '../components/ui/InlineSpinner';
import { useShopStore } from '../store/shopStore';

const PRODUCT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_HEIGHT = SCREEN_WIDTH * 1.25;

const SUPPORT_FEATURES: { icon: keyof typeof Ionicons.glyphMap; label: string; description: string }[] = [
  { icon: 'shield-checkmark', label: 'Secure Payments', description: 'Encrypted checkout' },
  { icon: 'ribbon', label: 'Genuine Product', description: 'Authentic brands' },
  { icon: 'cube-outline', label: 'Try & Buy', description: 'Experience first' },
  { icon: 'refresh-circle', label: '7 days Return', description: 'No-questions returns' },
];

const resolveName = (item: StoreProduct) => item.name ?? item.product_name ?? 'Product';

const SHIRT_DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const PANT_DEFAULT_SIZES = ['26', '28', '30', '32', '34', '36'];

 type ViewProductRouteProp = RouteProp<RootStackParamList, 'ViewProduct'>;
 type ViewProductNavigationProp = StackNavigationProp<RootStackParamList, 'ViewProduct'>;

const ViewProductScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<ViewProductNavigationProp>();
  const route = useRoute<ViewProductRouteProp>();
  const selectedShop = useShopStore((s) => s.selectedShop);
  const setSelectedShop = useShopStore((s) => s.setSelectedShop);
  const { storeId, product } = route.params;
  const shopName = selectedShop?.name ?? 'Store';

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [detailsTab, setDetailsTab] = useState<'specs' | 'description'>('specs');
  const [cartToastVisible, setCartToastVisible] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const cartItems = useCartStore((state) => state.items);

  const { products: storeProducts, loading: relatedLoading } = useStoreProducts(storeId);

  const cartToastAnim = useRef(new Animated.Value(0)).current;
  const cartToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const productImages = useMemo(() => {
    const pool = [
      ...(Array.isArray(product.images) ? product.images : []),
      product.primary_image,
      product.primaryImage,
      product.image_url,
      product.thumbnail_url,
      product.thumbnail,
      product.resolvedImage,
    ].filter((uri): uri is string => Boolean(uri && typeof uri === 'string'));

    const unique = Array.from(new Set(pool));
    return unique.length ? unique : [PRODUCT_FALLBACK_IMAGE];
  }, [product]);

  const productName = useMemo(() => resolveName(product), [product]);

  const priceValue = useMemo(() => {
    const raw = product.price ?? (product as any).sale_price ?? (product as any).mrp;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [product]);

  const priceLabel = useMemo(() => `₹${priceValue.toLocaleString('en-IN')}`, [priceValue]);

  const offerLabel = useMemo(() => {
    const raw = product.offer ?? (product as any).discount_label ?? (product as any).discount;
    if (!raw) return null;
    return typeof raw === 'string' ? raw : String(raw);
  }, [product]);

  const colorLabel = useMemo(() => {
    const candidate =
      product.color ||
      (product as any).color_name ||
      (product as any).colorway ||
      (product as any).variant ||
      'Multi';
    return String(candidate).toUpperCase();
  }, [product]);

  const sizeOptions = useMemo(() => {
    const possible:
      | string
      | string[]
      | undefined
      | null
      | Record<string, unknown>[] =
      (product as any).size_options ??
      (product as any).available_sizes ??
      product.sizes ??
      (product as any).options?.sizes ??
      null;

    const extractValues = (value: unknown): string[] => {
      if (!value) return [];
      if (Array.isArray(value)) {
        return value
          .map((entry) =>
            typeof entry === 'string'
              ? entry
              : typeof entry === 'object' && entry && 'label' in entry
              ? String((entry as any).label)
              : ''
          )
          .filter(Boolean);
      }
      if (typeof value === 'string') {
        return value
          .split(/[|,]/)
          .map((token) => token.trim())
          .filter(Boolean);
      }
      return [];
    };

    const flattened = extractValues(possible);
    if (flattened.length) {
      return Array.from(new Set(flattened.filter(Boolean)));
    }

    const metaSource = [
      product.category,
      (product as any).sub_category,
      (product as any).subcategory,
      (product as any).product_type,
      (product as any).type,
      resolveName(product),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const isPantLike = /pant|jean|trouser|chino|bottom|denim|cargo|jogger/.test(metaSource);
    const isShirtLike = /shirt|top|tee|t[- ]?shirt|kurta|blouse/.test(metaSource);

    if (isPantLike) {
      return PANT_DEFAULT_SIZES;
    }
    if (isShirtLike) {
      return SHIRT_DEFAULT_SIZES;
    }

    return SHIRT_DEFAULT_SIZES;
  }, [product]);

  useEffect(() => {
    if (!sizeOptions.length || selectedSize) return;
    setSelectedSize(sizeOptions[0]);
  }, [sizeOptions, selectedSize]);

  const description = useMemo(() => {
    return (
      product.description ??
      (product as any).product_description ??
      (product as any).long_description ??
      'Detailed description will be available soon. Stay tuned!'
    );
  }, [product]);

  const specificationEntries = useMemo(() => {
    const entries: { label: string; value: string }[] = [];
    const addEntry = (label: string, value?: unknown) => {
      if (value === undefined || value === null) return;
      const text = String(value).trim();
      if (!text.length) return;
      entries.push({ label, value: text });
    };

    addEntry('Category', product.category);
    addEntry('Sub category', (product as any).sub_category ?? (product as any).subcategory);
    addEntry('Product type', (product as any).product_type ?? (product as any).type);
    addEntry('Fit', (product as any).fit);
    addEntry('Fabric', (product as any).fabric ?? (product as any).material);
    addEntry('Origin', (product as any).origin_country ?? (product as any).origin);
    addEntry('SKU', product.sku ?? (product as any).sku_code ?? product.id);

    if (!entries.length) {
      entries.push({ label: 'Status', value: 'Details coming soon' });
    }
    return entries;
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!storeProducts.length) return [] as StoreProduct[];
    return storeProducts.filter((item) => item.id !== product.id).slice(0, 10);
  }, [product.id, storeProducts]);

  const handleImageScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
      setActiveImageIndex(Math.max(0, Math.min(index, productImages.length - 1)));
    },
    [productImages.length]
  );

  const hideCartToast = useCallback(() => {
    if (cartToastTimer.current) {
      clearTimeout(cartToastTimer.current);
      cartToastTimer.current = null;
    }
    Animated.timing(cartToastAnim, {
      toValue: 0,
      duration: 200,
      easing: undefined,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setCartToastVisible(false);
      }
    });
  }, [cartToastAnim]);

  const showCartToast = useCallback(() => {
    setCartToastVisible(true);
    Animated.timing(cartToastAnim, {
      toValue: 1,
      duration: 220,
      easing: undefined,
      useNativeDriver: true,
    }).start();

    if (cartToastTimer.current) {
      clearTimeout(cartToastTimer.current);
    }
    cartToastTimer.current = setTimeout(() => {
      hideCartToast();
    }, 2600);
  }, [cartToastAnim, hideCartToast]);

  useEffect(() => {
    return () => {
      if (cartToastTimer.current) {
        clearTimeout(cartToastTimer.current);
      }
    };
  }, []);

  const handleAddToCart = useCallback(
    ({ silent = false, ensure = false }: { silent?: boolean; ensure?: boolean } = {}) => {
      const size = selectedSize ?? sizeOptions[0];
      if (!size) return;

      const existing = cartItems.find((item) => item.productId === product.id && item.size === size);

      if (!existing) {
        addItem({
          productId: product.id,
          name: productName,
          price: priceValue,
          size,
          quantity: 1,
          image: productImages[0] ?? PRODUCT_FALLBACK_IMAGE,
        });

        if (!silent) {
          showCartToast();
        }
        return;
      }

      if (!ensure) {
        updateQuantity(product.id, size, existing.quantity + 1);
        if (!silent) {
          showCartToast();
        }
      }
    },
    [addItem, cartItems, priceValue, product.id, productImages, productName, selectedSize, showCartToast, sizeOptions, updateQuantity]
  );

  const handleBuyNow = useCallback(() => {
    handleAddToCart({ silent: true, ensure: true });
    setSelectedShop({
      id: storeId,
      name: shopName,
    });
    navigation.navigate('Checkout');
  }, [handleAddToCart, navigation, setSelectedShop, shopName, storeId]);

  const currentQuantity = useMemo(() => {
    const size = selectedSize ?? sizeOptions[0];
    if (!size) return 0;
    const existing = cartItems.find((item) => item.productId === product.id && item.size === size);
    return existing?.quantity ?? 0;
  }, [cartItems, product.id, selectedSize, sizeOptions]);

  const handleIncrement = useCallback(() => {
    handleAddToCart({ silent: true });
  }, [handleAddToCart]);

  const handleDecrement = useCallback(() => {
    const size = selectedSize ?? sizeOptions[0];
    if (!size) return;
    const existing = cartItems.find((item) => item.productId === product.id && item.size === size);
    if (!existing) return;

    const nextQty = existing.quantity - 1;
    if (nextQty <= 0) {
      removeItem(product.id, size);
    } else {
      updateQuantity(product.id, size, nextQty);
    }
  }, [cartItems, product.id, removeItem, selectedSize, sizeOptions, updateQuantity]);

  const handleViewCartFromToast = useCallback(() => {
    hideCartToast();
    navigation.navigate('Checkout');
  }, [hideCartToast, navigation]);

  const handleRelatedPress = useCallback(
    (item: StoreProduct) => {
      navigation.push('ViewProduct', {
        storeId,
        product: item,
      });
    },
    [navigation, storeId]
  );

  const themeSpacingBottom = theme.spacing?.xxl ?? 32;

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaces.background }]}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: themeSpacingBottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.circleButton}
            activeOpacity={0.85}
            onPress={() => navigation.goBack()}
          >
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.circleButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.storeInfo}>
            <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
              {shopName}
            </Text>
            <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
              Curated looks, seamless fittings
            </Text>
          </View>

          <View style={styles.trailingIcons}>
            <TouchableOpacity style={styles.circleButton} activeOpacity={0.85}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.circleButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <Ionicons name="share-social-outline" size={16} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleButton} activeOpacity={0.85}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.circleButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <Ionicons name="heart-outline" size={18} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.carouselWrapper}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleImageScroll}
          >
            {productImages.map((uri, index) => (
              <View key={`${uri}-${index}`} style={{ width: SCREEN_WIDTH }}>
                <Image
                  source={{ uri }}
                  style={[styles.carouselImage, { height: IMAGE_HEIGHT }]}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>
          <View style={[styles.imageDots, { backgroundColor: 'rgba(0,0,0,0.15)' }]}>
            {productImages.map((_, index) => (
              <View
                key={`dot-${index}`}
                style={[
                  styles.imageDot,
                  {
                    backgroundColor:
                      index === activeImageIndex ? theme.surfaces.background : 'rgba(255,255,255,0.4)',
                  },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.sectionCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.productHeading}>
              <Text variant="headline" style={[styles.productName, { color: '#FFFFFF' }]}>
                {productName}
              </Text>
              {offerLabel ? (
                <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '700' }}>
                  {offerLabel}
                </Text>
              ) : null}
            </View>
            <Text variant="body" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
              {(product as any).short_description ??
                'Elevate your wardrobe with pieces designed for motion and versatility.'}
            </Text>

            <View style={styles.priceRow}>
              <Text variant="headline" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                {priceLabel}
              </Text>
              <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Inclusive of all taxes
              </Text>
            </View>

            <View style={styles.metaBlock}>
              <View style={styles.metaRow}>
                <Text variant="bodySm" style={[styles.metaLabel, { color: 'rgba(255, 255, 255, 0.5)' }]}>
                  COLOR
                </Text>
                <Text variant="body" style={{ fontWeight: '600', color: '#FFFFFF' }}>
                  {colorLabel}
                </Text>
              </View>
              <View style={styles.metaHeader}>
                <Text variant="bodySm" style={[styles.metaLabel, { color: 'rgba(255, 255, 255, 0.5)' }]}>
                  SIZE
                </Text>
                <TouchableOpacity activeOpacity={0.85}>
                  <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '600' }}>
                    Size Chart
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.sizeRow}>
                {sizeOptions.map((size) => {
                  const isSelected = size === selectedSize;
                  return (
                    <TouchableOpacity
                      key={size}
                      activeOpacity={0.85}
                      onPress={() => setSelectedSize(size)}
                      style={styles.sizeChip}
                    >
                      <BlurView intensity={isSelected ? 40 : 25} tint="dark" style={StyleSheet.absoluteFill} />
                      {isSelected && (
                        <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
                      )}
                      <View style={[styles.sizeChipContent, { borderColor: isSelected ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.1)' }]}>
                        <Text
                          variant="bodySm"
                          style={{
                            color: isSelected ? '#0F172A' : '#FFFFFF',
                            fontWeight: '600',
                          }}
                        >
                          {size}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.featuresRow}>
          {SUPPORT_FEATURES.map((feature) => (
            <View key={feature.label} style={styles.featureCard}>
              <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.featureCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
                <Ionicons name={feature.icon} size={18} color="#60A5FA" />
                <Text variant="bodySm" style={{ fontWeight: '600', color: '#FFFFFF' }}>
                  {feature.label}
                </Text>
                <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)', textAlign: 'center' }}>
                  {feature.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.detailsSwitcher}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.detailsSwitcherContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.tabRow}>
              {(['specs', 'description'] as const).map((tabKey) => {
                const isActive = tabKey === detailsTab;
                return (
                  <TouchableOpacity
                    key={tabKey}
                    style={styles.tabChip}
                    activeOpacity={0.85}
                    onPress={() => setDetailsTab(tabKey)}
                  >
                    <BlurView intensity={isActive ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
                    {isActive && (
                      <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
                    )}
                    <View style={[styles.tabChipContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.1)' }]}>
                      <Text
                        variant="bodySm"
                        style={{
                          color: isActive ? '#0F172A' : '#FFFFFF',
                          fontWeight: '600',
                        }}
                      >
                        {tabKey === 'specs' ? 'Specifications' : 'Description'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {detailsTab === 'specs' ? (
              <View style={styles.specGrid}>
                {specificationEntries.map((entry) => (
                  <View key={entry.label} style={styles.specItem}>
                    <Text variant="bodySm" style={{ textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255, 255, 255, 0.5)' }}>
                      {entry.label}
                    </Text>
                    <Text variant="body" style={{ fontWeight: '600', color: '#FFFFFF' }}>
                      {entry.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text variant="body" style={{ lineHeight: 22, color: 'rgba(255, 255, 255, 0.7)' }}>
                {description}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.relatedBlock}>
          <View style={styles.relatedHeader}>
            <Text variant="title" style={{ fontWeight: '700', color: '#FFFFFF' }}>
              You may also like
            </Text>
          </View>

          {relatedLoading ? (
            <View style={styles.relatedLoading}>
              <InlineSpinner size="small" />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.relatedList}
            >
              {relatedProducts.map((item) => {
                const relatedPrice = Number(item.price ?? 0);
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.88}
                    onPress={() => handleRelatedPress(item)}
                    style={styles.relatedCard}
                  >
                    <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                    <View style={[styles.relatedCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
                      <Image
                        source={{ uri: item.resolvedImage ?? PRODUCT_FALLBACK_IMAGE }}
                        style={styles.relatedImage}
                        resizeMode="cover"
                      />
                      <View style={styles.relatedInfo}>
                        <Text variant="body" numberOfLines={2} style={{ fontWeight: '600', color: '#FFFFFF' }}>
                          {resolveName(item)}
                        </Text>
                        <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                          ₹{relatedPrice.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.bottomActionsContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.9}
            onPress={handleBuyNow}
          >
            <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.secondaryButtonContent, { borderColor: 'rgba(255, 255, 255, 0.2)' }]}>
              <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                Buy Now
              </Text>
            </View>
          </TouchableOpacity>
          {currentQuantity === 0 ? (
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.9}
              onPress={() => handleAddToCart({ silent: false })}
            >
              <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']} style={StyleSheet.absoluteFill} />
              <Text variant="body" style={{ color: '#0F172A', fontWeight: '700' }}>
                Add to Cart
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.quantityStepper}>
              <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.quantityStepperContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <TouchableOpacity style={styles.stepperButton} activeOpacity={0.8} onPress={handleDecrement}>
                  <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                    -
                  </Text>
                </TouchableOpacity>
                <Text variant="body" style={[styles.stepperCount, { color: '#FFFFFF' }]}>
                  {currentQuantity}
                </Text>
                <TouchableOpacity style={styles.stepperButton} activeOpacity={0.8} onPress={handleIncrement}>
                  <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                    +
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      {cartToastVisible ? (
        <Animated.View
          pointerEvents="box-none"
          style={styles.cartToast}
        >
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.cartToastContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="checkmark-circle" size={22} color="#60A5FA" />
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }}>
                Added to cart
              </Text>
              {selectedSize ? (
                <Text variant="bodySm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                  Size {selectedSize} • {productName}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity activeOpacity={0.85} onPress={handleViewCartFromToast}>
              <Text variant="bodySm" style={{ color: '#60A5FA', fontWeight: '600' }}>
                View
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 160,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeInfo: {
    flex: 1,
    paddingHorizontal: 16,
  },
  trailingIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  carouselWrapper: {
    position: 'relative',
  },
  carouselImage: {
    width: SCREEN_WIDTH,
  },
  imageDots: {
    position: 'absolute',
    bottom: 18,
    left: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
  },
  imageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionCard: {
    marginHorizontal: 20,
    marginTop: -32,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sectionCardContent: {
    padding: 24,
    borderWidth: 1,
    borderRadius: 32,
    gap: 20,
  },
  productHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  productName: {
    fontWeight: '700',
    flex: 1,
  },
  priceRow: {
    gap: 4,
  },
  metaBlock: {
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    letterSpacing: 1,
  },
  sizeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sizeChip: {
    minWidth: 52,
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sizeChipContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  featuresRow: {
    marginTop: 28,
    marginHorizontal: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '47%',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  featureCardContent: {
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 18,
    gap: 8,
    alignItems: 'flex-start',
  },
  detailsSwitcher: {
    marginTop: 28,
    marginHorizontal: 20,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  detailsSwitcherContent: {
    padding: 20,
    borderWidth: 1,
    borderRadius: 24,
    gap: 16,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tabChip: {
    overflow: 'hidden',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tabChipContent: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  specItem: {
    width: '48%',
    gap: 6,
  },
  relatedBlock: {
    marginTop: 32,
    gap: 16,
  },
  relatedHeader: {
    paddingHorizontal: 24,
  },
  relatedLoading: {
    paddingVertical: 24,
  },
  relatedList: {
    paddingHorizontal: 20,
    gap: 16,
  },
  relatedCard: {
    width: 172,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  relatedCardContent: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  relatedImage: {
    width: '100%',
    height: 160,
  },
  relatedInfo: {
    padding: 14,
    gap: 6,
  },
  bottomActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  bottomActionsContent: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
    borderWidth: 1,
  },
  secondaryButton: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  secondaryButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  quantityStepper: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  quantityStepperContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCount: {
    fontWeight: '700',
  },
  primaryButton: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  cartToast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 108,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
  cartToastContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 20,
  },
});

export default ViewProductScreen;
