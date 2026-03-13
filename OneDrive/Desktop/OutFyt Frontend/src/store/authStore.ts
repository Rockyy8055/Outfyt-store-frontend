import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { getOrCreateUserProfile } from '../services/profile';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';

export type Membership = {
  status: 'active' | 'inactive';
  tier: string;
  currentOrderSavings: number;
  savingsToDate: number;
  renewalPrice: number;
};

type StoreUser = Omit<SupabaseUser, 'phone' | 'created_at'> &
  Record<string, any> & {
    phone: string | null;
    created_at: string | null;
    membership?: Membership;
  };

const createFallbackMembership = (): Membership => ({
  status: 'inactive',
  tier: 'Basic',
  currentOrderSavings: 0,
  savingsToDate: 0,
  renewalPrice: 0,
});

const parseAmount = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const sanitizeMembership = (raw: unknown): Membership => {
  if (!raw || typeof raw !== 'object') {
    return createFallbackMembership();
  }

  const candidate = raw as Partial<Membership> & Record<string, unknown>;

  return {
    status: candidate.status === 'active' ? 'active' : 'inactive',
    tier:
      typeof candidate.tier === 'string' && candidate.tier.trim().length > 0
        ? candidate.tier
        : 'Basic',
    currentOrderSavings: parseAmount(candidate.currentOrderSavings),
    savingsToDate: parseAmount(candidate.savingsToDate),
    renewalPrice: parseAmount(candidate.renewalPrice),
  };
};

const fetchMembershipFromSupabase = async (): Promise<Membership> => {
  try {
    const { data, error } = await supabase.rpc('get_my_membership');
    if (error) {
      console.error('Error fetching membership from Supabase:', error);
      return createFallbackMembership();
    }
    return sanitizeMembership(data);
  } catch (error) {
    console.error('Unexpected membership fetch error:', error);
    return createFallbackMembership();
  }
};

const buildStoreUser = (
  base: SupabaseUser | null | undefined,
  overrides: Partial<StoreUser> = {}
): StoreUser | null => {
  if (!base) {
    return null;
  }

  return {
    ...base,
    phone: base.phone ?? null,
    created_at: base.created_at ?? null,
    ...overrides,
  } as StoreUser;
};

interface AuthState {
  session: Session | null;
  user: StoreUser | null;
  loading: boolean;
  phone: string;
  setPhone: (phone: string) => void;
  signInWithPhone: (phone: string) => Promise<any>;
  signInWithEmailOtp: (email: string) => Promise<any>;
  verifyOTP: (payload: { identifier: string; channel: 'phone' | 'email'; token: string }) => Promise<any>;
  signOut: () => Promise<void>;
  setSession: (session: Session | null) => void;
  fetchUserProfile: () => Promise<void>;
  refreshMembership: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  loading: false,
  phone: '',

  setPhone: (phone: string) => set({ phone }),

  signInWithPhone: async (phone: string) => {
    set({ loading: true, phone });
    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        phone,
      });

      if (error) {
        // If phone auth is not enabled, show a more user-friendly error
        if (error.message.includes('Unsupported phone provider')) {
          throw new Error('Phone authentication is not enabled. Please contact support or use email authentication.');
        }
        throw error;
      }

      return data;
    } catch (error: any) {
      console.error('Phone sign in error:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  signInWithEmailOtp: async (email: string) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Email OTP sign in error:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  verifyOTP: async ({ identifier, channel, token }) => {
    set({ loading: true });
    try {
      const payload =
        channel === 'phone'
          ? {
              phone: identifier,
              token,
              type: 'sms' as const,
            }
          : {
              email: identifier,
              token,
              type: 'email' as const,
            };

      const { data, error } = await supabase.auth.verifyOtp(payload);

      if (error) throw error;

      set((state) => {
        const baseUser = buildStoreUser(data.user);
        const membership = state.user?.membership ?? createFallbackMembership();
        return {
          session: data.session,
          user: baseUser
            ? ({
                ...baseUser,
                ...state.user,
                membership,
              } as StoreUser)
            : null,
        };
      });
      return data;
    } catch (error: any) {
      console.error('OTP verification error:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    try {
      await supabase.auth.signOut();
      set({ session: null, user: null, phone: '' });
    } catch (error: any) {
      console.error('Sign out error:', error);
      throw error;
    }
  },
  
  setSession: (session: Session | null) => {
    set((state) => {
      if (!session?.user) {
        return { session: null, user: null };
      }

      const baseUser = buildStoreUser(session.user);
      const membership = state.user?.membership ?? createFallbackMembership();

      return {
        session,
        user: baseUser
          ? ({
              ...baseUser,
              ...state.user,
              membership,
            } as StoreUser)
          : null,
      };
    });
  },
  
  fetchUserProfile: async () => {
    const { session } = get();
    if (!session?.user) return;
    
    try {
      const [profile, membership] = await Promise.all([
        getOrCreateUserProfile(session.user.id),
        fetchMembershipFromSupabase(),
      ]);

      set((state) => {
        const baseUser = buildStoreUser(session.user);
        if (!baseUser) {
          return {};
        }

        return {
          user: {
            ...baseUser,
            ...state.user,
            ...profile,
            membership,
          } as StoreUser,
        };
      });
    } catch (error: any) {
      console.error('Error fetching user profile:', error);
    }
  },

  refreshMembership: async () => {
    const { session } = get();
    if (!session?.user) return;

    const membership = await fetchMembershipFromSupabase();

    set((state) => {
      const baseUser = buildStoreUser(session.user);

      if (state.user) {
        return {
          user: {
            ...(baseUser ?? state.user),
            ...state.user,
            membership,
          } as StoreUser,
        };
      }

      if (baseUser) {
        return {
          user: {
            ...baseUser,
            membership,
          } as StoreUser,
        };
      }

      return {};
    });
  },
}));