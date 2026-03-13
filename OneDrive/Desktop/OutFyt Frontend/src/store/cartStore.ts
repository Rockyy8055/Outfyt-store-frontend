import { create } from 'zustand';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
  image?: string;
}

export type CouponSummary = {
  id: string;
  code: string;
  description: string;
  discountAmount: number;
  minimumOrderAmount?: number;
};

interface CartState {
  items: CartItem[];
  appliedCoupon?: CouponSummary;
  setAppliedCoupon: (coupon?: CouponSummary) => void;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  getSubtotal: () => number;
  getDiscountAmount: () => number;
  getTotalPrice: () => number;
  getTotalItems: () => number;
  clearCart: () => void;
  applyCoupon: (coupon: CouponSummary) => void;
  removeCoupon: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      appliedCoupon: undefined,

      setAppliedCoupon: (coupon) => set({ appliedCoupon: coupon }),

      addItem: (item) => {
        const existingItem = get().items.find(
          (i) => i.productId === item.productId && i.size === item.size
        );

        if (existingItem) {
          set((state) => ({
            items: state.items.map((i) =>
              i.productId === item.productId && i.size === item.size
                ? { ...i, quantity: i.quantity + 1 }
                : i
            ),
          }));
        } else {
          set((state) => ({
            items: [...state.items, { ...item, id: Date.now().toString() }],
          }));
        }
      },

      removeItem: (productId, size) => {
        set((state) => ({
          items: state.items.filter(
            (item) => !(item.productId === productId && item.size === size)
          ),
        }));
      },

      updateQuantity: (productId, size, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId, size);
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId && item.size === size
              ? { ...item, quantity }
              : item
          ),
        }));
      },

      getSubtotal: () => {
        return get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        );
      },

      getDiscountAmount: () => {
        const subtotal = get().getSubtotal();
        const coupon = get().appliedCoupon;
        if (!coupon) return 0;
        if (coupon.minimumOrderAmount && subtotal < coupon.minimumOrderAmount) {
          return 0;
        }
        return Math.min(coupon.discountAmount, subtotal);
      },

      getTotalPrice: () => {
        const subtotal = get().getSubtotal();
        const discount = get().getDiscountAmount();
        return Math.max(subtotal - discount, 0);
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      clearCart: () => {
        set({ items: [], appliedCoupon: undefined });
      },

      applyCoupon: (coupon) => {
        set({ appliedCoupon: coupon });
      },

      removeCoupon: () => {
        set({ appliedCoupon: undefined });
      },
    }),
    {
      name: 'cart-storage',
      storage: Platform.OS === 'web' ? undefined : createJSONStorage(() => AsyncStorage),
    }
  )
);