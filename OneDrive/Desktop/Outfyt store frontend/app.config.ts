import 'dotenv/config';
import type { ExpoConfig } from '@expo/config-types';

const config: ExpoConfig = {
  name: 'Outfyt Store Owner',
  slug: 'outfyt-store-owner',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  splash: {
    backgroundColor: '#ffffff'
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.outfyt.storeowner',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Allow Outfyt Store Owner to access your location for store onboarding and delivery radius calculations.'
    },
    config: {
      googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY
    }
  },
  android: {
    package: 'com.outfyt.storeowner',
    permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'],
    config: {
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY
      }
    }
  },
  scheme: 'outfytstoreowner',
  plugins: [
    'expo-router',
    'expo-font',
    'expo-secure-store',
    [
      'expo-location',
      {
        isAndroidBackgroundLocationEnabled: false,
        locationAlwaysAndWhenInUsePermission:
          'Allow Outfyt Store Owner to use your location for delivery radius calculations.'
      }
    ]
  ],
  extra: {
    eas: {
      projectId: '00000000-0000-0000-0000-000000000000'
    },
    supabaseUrl:
      process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://sqtkfyfwrbadfpfxkhzp.supabase.co',
    supabaseAnonKey:
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
      'sb_publishable_Cs4MLZsYeZF4I_b4sQ22YQ_hh11Grrk',
    googleMapsApiKey:
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? 'AIzaSyAoH56km6pXm8S1HDBGMXS2oy326mvrocI',
    productImageBucket: process.env.EXPO_PUBLIC_PRODUCT_IMAGE_BUCKET ?? 'product-images',
    razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? 'your-razorpay-key-id'
  }
};

export default config;
