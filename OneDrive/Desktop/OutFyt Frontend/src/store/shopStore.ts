import { create } from 'zustand';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useCartStore } from './cartStore';

interface Shop {
  id: string;
  name: string;
  [key: string]: any;
}

interface ShopStore {
  selectedShop: Shop | null;
  setSelectedShop: (shop: Shop) => void;
  clearSelectedShop: () => void;
}

export const useShopStore = create<ShopStore>()(
  persist(
    (set, get) => ({
      selectedShop: null,
      setSelectedShop: (shop) => {
        const current = get().selectedShop;

        if (current && current.id !== shop.id) {
          useCartStore.getState().clearCart();
        }

        set({ selectedShop: shop });
      },
      clearSelectedShop: () => set({ selectedShop: null }),
    }),
    {
      name: 'shop-storage',
      storage: Platform.OS === 'web' ? undefined : createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ selectedShop: state.selectedShop }),
    }
  )
);

export type { Shop };
