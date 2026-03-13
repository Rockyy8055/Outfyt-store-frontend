import { create } from 'zustand';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

export type PaymentMethod = {
  code: string;
  label: string;
  icon?: string | null;
  enabled: boolean;
  reason?: string | null;
  balance?: number | null;
};

export type PaymentSection = {
  title: string;
  methods: PaymentMethod[];
};

interface CheckoutState {
  paymentSections: PaymentSection[];
  paymentsLoading: boolean;
  paymentsError: string | null;
  setPaymentSections: (sections: PaymentSection[]) => void;
  setPaymentsLoading: (loading: boolean) => void;
  setPaymentsError: (error: string | null) => void;

  selectedPaymentCode: string | null;
  setSelectedPaymentCode: (code: string | null) => void;
}

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set) => ({
      paymentSections: [],
      paymentsLoading: false,
      paymentsError: null,
      setPaymentSections: (sections) => set({ paymentSections: sections }),
      setPaymentsLoading: (loading) => set({ paymentsLoading: loading }),
      setPaymentsError: (error) => set({ paymentsError: error }),

      selectedPaymentCode: null,
      setSelectedPaymentCode: (code) => set({ selectedPaymentCode: code }),
    }),
    {
      name: 'checkout-storage',
      storage: Platform.OS === 'web' ? undefined : createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ selectedPaymentCode: state.selectedPaymentCode }),
    }
  )
);
