import { create } from 'zustand';

import type { CouponSummary } from './cartStore';
import { supabase } from '../services/supabase';

export type Coupon = CouponSummary & {
  expiresAt?: string;
  terms?: string;
};

interface CouponState {
  coupons: Coupon[];
  loading: boolean;
  error: string | null;
  setCoupons: (coupons: Coupon[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  fetchCoupons: () => Promise<void>;
  reset: () => void;
}

export const useCouponStore = create<CouponState>((set) => ({
  coupons: [],
  loading: false,
  error: null,
  setCoupons: (coupons) => set({ coupons }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  fetchCoupons: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.rpc('get_available_coupons');
      if (error) {
        throw error;
      }
      const normalized = Array.isArray(data) ? (data as Coupon[]) : [];
      set({ coupons: normalized, loading: false });
    } catch (err) {
      console.error('Error fetching coupons:', err);
      set({ error: 'Unable to load coupons right now.', loading: false });
    }
  },
  reset: () => set({ coupons: [], error: null, loading: false }),
}));
