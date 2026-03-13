import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View, useColorScheme } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { Text } from '../components/ui/Text';
import { useTheme } from '../theme/ThemeProvider';
import { useCheckoutStore } from '../store/checkoutStore';

type NavProp = StackNavigationProp<RootStackParamList>;

const PAYMENT_METHODS = [
  {
    code: 'razorpay',
    type: 'online',
    label: 'UPI / Card / Netbanking / Wallet',
    icon: 'card-outline' as const,
  },
  {
    code: 'cod',
    type: 'offline',
    label: 'Cash on Delivery',
    icon: 'cash-outline' as const,
  },
] as const;

const SelectPaymentScreen = () => {
  const navigation = useNavigation<NavProp>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const selectedPaymentCode = useCheckoutStore((s) => s.selectedPaymentCode);
  const setSelectedPaymentCode = useCheckoutStore((s) => s.setSelectedPaymentCode);

  const handleSelect = (code: string) => {
    setSelectedPaymentCode(code);
    navigation.goBack();
  };

  const handleBack = () => navigation.goBack();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <LinearGradient
          colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
          locations={[0, 0.3, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        {/* Header with back button */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.85}
            style={styles.backButton}
          >
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.backButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <Text variant="title" style={[styles.headerTitle, { color: '#FFFFFF' }]}>
            Select payment method
          </Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
        >

          {PAYMENT_METHODS.map((method) => {
            const isSelected = selectedPaymentCode === method.code;
            return (
              <TouchableOpacity
                key={method.code}
                activeOpacity={0.85}
                onPress={() => handleSelect(method.code)}
                style={styles.paymentItem}
              >
                <BlurView intensity={isSelected ? 30 : 20} tint="dark" style={StyleSheet.absoluteFill} />
                {isSelected && (
                  <LinearGradient colors={['rgba(96, 165, 250, 0.2)', 'rgba(59, 130, 246, 0.1)']} style={StyleSheet.absoluteFill} />
                )}
                <View style={[styles.paymentItemContent, { borderColor: isSelected ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.08)' }]}>
                  <View style={styles.paymentItemRow}>
                    <Ionicons name={method.icon} size={20} color="#FFFFFF" />
                    <View style={styles.paymentItemText}>
                      <Text variant="body" style={{ fontWeight: '700', color: '#FFFFFF' }} numberOfLines={1}>
                        {method.label}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={18} color="#60A5FA" />
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButtonContent: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontWeight: '700',
    fontSize: 16,
  },
  headerRight: {
    width: 38,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    paddingTop: 12,
  },
  title: {
    marginBottom: 16,
    fontWeight: '800',
  },
  paymentItem: {
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  paymentItemContent: {
    height: 64,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  paymentItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentItemText: {
    flex: 1,
    minWidth: 0,
  },
});

export default SelectPaymentScreen;
