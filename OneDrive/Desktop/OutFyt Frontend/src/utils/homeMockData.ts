import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type HomeBanner = {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  image: string;
  accentColor: string;
  backgroundColor: string;
};

export type QuickFilterToggle = {
  id: string;
  label: string;
  icon: IoniconName;
  activeByDefault?: boolean;
};

export type QuickFilterIconButton = {
  id: string;
  icon: IoniconName;
  label: string;
};

export type FashionCategory = {
  id: string;
  label: string;
  icon: IoniconName;
};

export type FilterChip = {
  id: string;
  label: string;
  icon?: IoniconName;
};

export type FeaturedStore = {
  id: string;
  name: string;
  distance: string;
  rating: number;
  deliveryInfo: string;
  tryAtHome: boolean;
  expressDelivery: boolean;
  offerTag?: string;
  image: string;
};

export type RecommendedProduct = {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  discountLabel?: string;
  image: string;
};

export type QuickActionCard = {
  id: string;
  label: string;
  description: string;
  icon: IoniconName;
  backgroundColor: string;
};

export const homeLocation = {
  title: 'Home',
  address: 'Bannerghatta Road, Bangalore',
};

export const homeBanners: HomeBanner[] = [
  {
    id: 'banner-1',
    title: 'FLAT 50% OFF',
    subtitle: 'Premium winter layers to elevate every outing',
    badge: 'Winter Edit',
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1600&q=80',
    accentColor: '#F472B6',
    backgroundColor: '#1F1B2E',
  },
  {
    id: 'banner-2',
    title: 'NEW ARRIVALS',
    subtitle: 'Curated designer drops just landed',
    badge: 'Designer Lab',
    image:
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1600&q=80',
    accentColor: '#38BDF8',
    backgroundColor: '#13203B',
  },
  {
    id: 'banner-3',
    title: 'UNDER ₹999',
    subtitle: 'Streetwear staples with effortless flair',
    badge: 'Value Finds',
    image:
      'https://images.unsplash.com/photo-1542293787938-4d2226c2f3e3?auto=format&fit=crop&w=1600&q=80',
    accentColor: '#22D3EE',
    backgroundColor: '#102025',
  },
  {
    id: 'banner-4',
    title: 'WINTER COLLECTION',
    subtitle: 'Layer up with cashmere, wool and quilted fits',
    badge: 'Cozy Capsule',
    image:
      'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=1600&q=80',
    accentColor: '#FACC15',
    backgroundColor: '#2A2314',
  },
];

export const quickFilterToggles: QuickFilterToggle[] = [
  {
    id: 'try-at-home',
    label: 'Try at Home',
    icon: 'cube-outline',
    activeByDefault: true,
  },
  {
    id: 'express-delivery',
    label: 'Express Delivery',
    icon: 'flash-outline',
  },
];

export const quickFilterIconButtons: QuickFilterIconButton[] = [
  {
    id: 'virtual-stylist',
    icon: 'chatbubbles-outline',
    label: 'Stylist',
  },
  {
    id: 'wardrobe',
    icon: 'shirt-outline',
    label: 'Wardrobe',
  },
];

export const fashionCategories: FashionCategory[] = [
  { id: 'all', label: 'All', icon: 'grid-outline' },
  { id: 'men', label: 'Men', icon: 'male-outline' },
  { id: 'women', label: 'Women', icon: 'female-outline' },
  { id: 'kids', label: 'Kids', icon: 'happy-outline' },
  { id: 'footwear', label: 'Footwear', icon: 'walk-outline' },
  { id: 'accessories', label: 'Accessories', icon: 'diamond-outline' },
  { id: 'ethnic', label: 'Ethnic', icon: 'flower-outline' },
  { id: 'streetwear', label: 'Streetwear', icon: 'planet-outline' },
];

export const filterChips: FilterChip[] = [
  { id: 'filters', label: 'Filters', icon: 'options-outline' },
  { id: 'new-to-you', label: 'New to you' },
  { id: 'trending', label: 'Trending' },
  { id: 'loved-by-friends', label: 'Loved by friends' },
  { id: 'top-rated', label: 'Top rated' },
  { id: 'nearby', label: 'Nearby stores' },
];

export const featuredStores: FeaturedStore[] = [
  {
    id: 'store-1',
    name: 'ZARA',
    distance: '2.1 km',
    rating: 4.5,
    deliveryInfo: 'Express delivery · Try at home in 24h',
    tryAtHome: true,
    expressDelivery: true,
    offerTag: 'Up to 40% OFF',
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'store-2',
    name: 'Outfyt Studio',
    distance: '1.4 km',
    rating: 4.7,
    deliveryInfo: 'Premium styling · Free alterations',
    tryAtHome: true,
    expressDelivery: false,
    offerTag: 'Complimentary stylist',
    image:
      'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'store-3',
    name: 'H&M',
    distance: '3.2 km',
    rating: 4.3,
    deliveryInfo: 'Same day store pickup',
    tryAtHome: false,
    expressDelivery: true,
    offerTag: 'Buy 2 Get 1',
    image:
      'https://images.unsplash.com/photo-1521123847334-324e0b303faf?auto=format&fit=crop&w=1600&q=80',
  },
];

export const recommendedProducts: RecommendedProduct[] = [
  {
    id: 'product-1',
    name: 'Aurora Sequin Dress',
    price: 4590,
    originalPrice: 6990,
    rating: 4.8,
    discountLabel: '35% OFF',
    image:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'product-2',
    name: 'Midnight Puffer Jacket',
    price: 5299,
    originalPrice: 7499,
    rating: 4.6,
    discountLabel: '30% OFF',
    image:
      'https://images.unsplash.com/photo-1610908924735-4af1c1f0a889?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'product-3',
    name: 'Monochrome Sneakers',
    price: 3899,
    rating: 4.4,
    discountLabel: 'New Drop',
    image:
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'product-4',
    name: 'Velvet Tailored Blazer',
    price: 6499,
    originalPrice: 8999,
    rating: 4.9,
    discountLabel: '28% OFF',
    image:
      'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80',
  },
];

export const quickActionCards: QuickActionCard[] = [
  {
    id: 'offers',
    label: 'Offers',
    description: 'Curated deals across top designers',
    icon: 'pricetags-outline',
    backgroundColor: '#1C1B2A',
  },
  {
    id: 'new-drops',
    label: 'New Drops',
    description: 'Stay ahead of the trend curve',
    icon: 'sparkles-outline',
    backgroundColor: '#162530',
  },
  {
    id: 'outfit-builder',
    label: 'Outfit Builder',
    description: 'Mix, match and visualize instantly',
    icon: 'construct-outline',
    backgroundColor: '#1B202F',
  },
  {
    id: 'style-picks',
    label: 'Style Picks',
    description: 'Personal stylist recommendations',
    icon: 'color-palette-outline',
    backgroundColor: '#211B2D',
  },
  {
    id: 'sale-zone',
    label: 'Sale Zone',
    description: 'Season end markdowns under one roof',
    icon: 'flame-outline',
    backgroundColor: '#2A1F1F',
  },
];
