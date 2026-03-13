import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';

export type ProfileDetails = {
  fullName: string;
  phone: string;
  email: string;
  dob: string;
  anniversary: string;
  gender: string;
  address?: string;
};

type ProfileState = {
  profile: ProfileDetails;
  isLoading: boolean;
  error: string | null;
  updateProfile: (payload: Partial<ProfileDetails>) => void;
  resetProfile: () => void;
  fetchProfile: (userId: string) => Promise<void>;
  syncToSupabase: (userId: string) => Promise<void>;
};

const emptyProfile: ProfileDetails = {
  fullName: '',
  phone: '',
  email: '',
  dob: '',
  anniversary: '',
  gender: '',
  address: '',
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      profile: emptyProfile,
      isLoading: false,
      error: null,
      updateProfile: (payload) =>
        set((state) => ({ profile: { ...state.profile, ...payload } })),
      resetProfile: () => set({ profile: emptyProfile, error: null }),
      fetchProfile: async (userId: string) => {
        set({ isLoading: true, error: null });
        try {
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .maybeSingle();

          if (error) {
            console.error('Error fetching profile:', error);
            set({ error: error.message, isLoading: false });
            return;
          }

          if (data) {
            set({
              profile: {
                fullName: data.full_name || data.name || '',
                phone: data.phone || '',
                email: data.email || '',
                dob: data.dob || '',
                anniversary: data.anniversary || '',
                gender: data.gender || '',
                address: data.address || '',
              },
              isLoading: false,
            });
          } else {
            set({ isLoading: false });
          }
        } catch (err: any) {
          console.error('Profile fetch error:', err);
          set({ error: err?.message || 'Failed to fetch profile', isLoading: false });
        }
      },
      syncToSupabase: async (userId: string) => {
        const { profile } = get();
        try {
          const { error } = await supabase
            .from('users')
            .upsert({
              id: userId,
              full_name: profile.fullName,
              phone: profile.phone,
              email: profile.email,
              dob: profile.dob || null,
              anniversary: profile.anniversary || null,
              gender: profile.gender || null,
              address: profile.address || null,
              updated_at: new Date().toISOString(),
            });

          if (error) {
            console.error('Error syncing profile:', error);
          }
        } catch (err) {
          console.error('Profile sync error:', err);
        }
      },
    }),
    {
      name: 'outfyt/profile',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ profile: state.profile }),
    }
  )
);
