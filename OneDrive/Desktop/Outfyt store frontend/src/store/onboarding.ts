import { create } from 'zustand';

export type OnboardingLocation = {
  latitude: number;
  longitude: number;
  addressLine1: string;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
};

type StoreOnboardingState = {
  location: OnboardingLocation | null;
  pendingLocationUpdate: boolean;
  setLocation: (location: OnboardingLocation | null) => void;
  setPendingLocationUpdate: (pending: boolean) => void;
  reset: () => void;
};

export const useStoreOnboarding = create<StoreOnboardingState>()((set) => ({
  location: null,
  pendingLocationUpdate: false,
  setLocation: (location) => set({ location }),
  setPendingLocationUpdate: (pending) => set({ pendingLocationUpdate: pending }),
  reset: () => set({ location: null, pendingLocationUpdate: false })
}));
