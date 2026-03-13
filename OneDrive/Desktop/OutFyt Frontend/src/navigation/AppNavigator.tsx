import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, StatusBar, View, TouchableOpacity, Text, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

// Screens
import SplashScreen from '../screens/SplashScreen';
import PhoneAuthScreen from '../screens/PhoneAuthScreen';
import EmailAuthScreen from '../screens/EmailAuthScreen';
import OTPVerificationScreen from '../screens/OTPVerificationScreen';
import ThemeSelectionScreen from '../screens/ThemeSelectionScreen';
import HomeScreen from '../screens/HomeScreen';
import StoreDetailScreen from '../screens/StoreDetailScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import ViewProductScreen from '../screens/ViewProductScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import SelectPaymentScreen from '../screens/SelectPaymentScreen';
import OrderTrackingScreen from '../screens/OrderTrackingScreen';
import CouponListScreen from '../screens/CouponListScreen';
import OrdersHistoryScreen from '../screens/OrdersHistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PersonalInfoScreen from '../screens/PersonalInfoScreen';
import LocationSelectScreen from '../screens/LocationSelectScreen';
import MapPickerScreen from '../screens/MapPickerScreen';
import SaveAddressScreen from '../screens/SaveAddressScreen';

// Icons
import { Ionicons } from '@expo/vector-icons';

// Stores
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/ThemeProvider';
import { supabase } from '../services/supabase';
import type { StoreProduct } from '../hooks/useStoreProducts';

const navigationRef = React.createRef<any>();

export type RootStackParamList = {
  Splash: undefined;
  PhoneAuth: undefined;
  EmailAuth: undefined;
  OTPVerification: { identifier: string; channel: 'phone' | 'email' };
  ThemeSelection: undefined;
  Main: undefined;
  PersonalInfo: undefined;
  LocationSelect: {
    highlightAddressId?: string;
    shouldClose?: boolean;
  } | undefined;
  MapPicker: {
    latitude?: number;
    longitude?: number;
    addressTitle?: string;
    addressId?: string;
  };
  SaveAddress: {
    latitude: number;
    longitude: number;
    formattedAddress?: string;
    addressId?: string;
  };
  StoreDetail: { storeId: string; distanceKm?: number | null };
  ProductDetail: { productId: string };
  ViewProduct: {
    storeId: string;
    product: StoreProduct;
  };
  Cart: undefined;
  Checkout: undefined;
  SelectPayment: undefined;
  OrderTracking: { orderId: string };
  PaymentSuccess: { orderId: string };
  Coupons: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Explore: undefined;
  Wishlist: undefined;
  Orders: undefined;
  Profile: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const PaymentSuccessRedirectScreen: React.FC<any> = ({ route, navigation }) => {
  useEffect(() => {
    const orderId = route?.params?.orderId;
    if (orderId) {
      navigation.replace('OrderTracking', { orderId });
    } else {
      navigation.replace('Main');
    }
  }, [navigation, route?.params?.orderId]);

  return <View style={{ flex: 1 }} />;
};

const linking = {
  prefixes: ['myapp://'],
  config: {
    screens: {
      PaymentSuccess: {
        path: 'payment-success',
        parse: {
          orderId: (orderId: string) => orderId,
        },
      },
    },
  },
};

const TAB_CONFIG: Record<keyof MainTabParamList, { label: string; focused: keyof typeof Ionicons.glyphMap; unfocused: keyof typeof Ionicons.glyphMap }> = {
  Home: { label: 'Home', focused: 'home', unfocused: 'home-outline' },
  Explore: { label: 'Explore', focused: 'compass', unfocused: 'compass-outline' },
  Wishlist: { label: 'Wishlist', focused: 'heart', unfocused: 'heart-outline' },
  Orders: { label: 'Orders', focused: 'receipt', unfocused: 'receipt-outline' },
  Profile: { label: 'Profile', focused: 'person', unfocused: 'person-outline' },
};

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { bottomNav } = theme.components;

  return (
    <View
      style={[
        tabBarStyles.wrapper,
        {
          paddingBottom: insets.bottom + theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
        },
      ]}
    >
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill}>
        <View
          style={[
            tabBarStyles.pill,
            {
              borderRadius: theme.radii.pill,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.1)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
            },
          ]}
        >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const { label, focused, unfocused } = TAB_CONFIG[route.name as keyof MainTabParamList];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          const iconName = isFocused ? focused : unfocused;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={descriptors[route.key].options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[tabBarStyles.tabItem, { paddingVertical: theme.spacing.xs / 2 }]}
              activeOpacity={0.8}
            >
              <View
                style={[
                  tabBarStyles.iconBadge,
                  {
                    backgroundColor: isFocused ? bottomNav.badgeActive : bottomNav.badgeInactive,
                  },
                ]}
              >
                <Ionicons
                  name={iconName as any}
                  size={20}
                  color={isFocused ? theme.surfaces.background : bottomNav.iconInactive}
                />
              </View>
              <Text
                style={[
                  tabBarStyles.tabLabel,
                  { color: isFocused ? bottomNav.labelActive : bottomNav.labelInactive },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      </BlurView>
    </View>
  );
};

const tabBarStyles = StyleSheet.create({
  wrapper: {
    paddingTop: 0,
    backgroundColor: 'transparent',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
});

const MainTabs = () => {
  const theme = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={HomeScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Wishlist" component={HomeScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Orders" component={OrdersHistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { session, fetchUserProfile, setSession, refreshMembership } = useAuthStore();
  const theme = useTheme();
  const [authInitialized, setAuthInitialized] = useState(false);

  useEffect(() => {
    const handleDeepLink = (event: any) => {
      const url = event?.url as string | undefined;
      if (!url) return;

      if (url.includes('payment-success')) {
        const orderId = url.split('orderId=')[1];
        if (orderId && navigationRef.current) {
          navigationRef.current.replace('OrderTracking', { orderId });
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    const initializeSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Error fetching auth session', error);
        }
        if (!isActive) return;
        setSession(data?.session ?? null);
      } catch (err) {
        if (isActive) {
          console.error('Unexpected auth initialization error', err);
        }
      } finally {
        if (isActive) {
          setAuthInitialized(true);
        }
      }
    };

    initializeSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
    });

    return () => {
      isActive = false;
      authListener.subscription.unsubscribe();
    };
  }, [setSession]);

  useEffect(() => {
    if (session?.user) {
      fetchUserProfile();
      refreshMembership();
    }
  }, [session?.user, fetchUserProfile, refreshMembership]);

  if (!authInitialized) {
    return (
      <View style={[tabBarStyles.wrapper, { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surfaces.background }]}> 
        <StatusBar
          barStyle={theme.mode === 'light' ? 'dark-content' : 'light-content'}
          backgroundColor={theme.surfaces.background}
        />
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer linking={linking} ref={navigationRef}>
      <StatusBar
        barStyle={theme.mode === 'light' ? 'dark-content' : 'light-content'}
        backgroundColor={theme.surfaces.background}
      />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!session ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="PhoneAuth" component={PhoneAuthScreen} />
            <Stack.Screen name="EmailAuth" component={EmailAuthScreen} />
            <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
            <Stack.Screen name="ThemeSelection" component={ThemeSelectionScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
            <Stack.Screen name="ThemeSelection" component={ThemeSelectionScreen} />
            <Stack.Screen name="StoreDetail" component={StoreDetailScreen} />
            <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
            <Stack.Screen name="ViewProduct" component={ViewProductScreen} />
            <Stack.Screen name="Cart" component={CartScreen} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen name="SelectPayment" component={SelectPaymentScreen} />
            <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
            <Stack.Screen name="PaymentSuccess" component={PaymentSuccessRedirectScreen} />
            <Stack.Screen name="LocationSelect" component={LocationSelectScreen} />
            <Stack.Screen name="MapPicker" component={MapPickerScreen} />
            <Stack.Screen name="SaveAddress" component={SaveAddressScreen} />
            <Stack.Screen name="Coupons" component={CouponListScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;