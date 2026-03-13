import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatLatLngToAddress, getCurrentPosition, requestLocationPermission } from '../utils/locationHelpers';

export type AddressLabel = 'Home' | 'Work' | 'Other';

export type SavedAddress = {
  id: string;
  label: AddressLabel;
  title: string;
  fullAddress: string;
  latitude: number;
  longitude: number;
  receiverName: string;
  receiverPhone: string;
  distanceMeters?: number;
  additionalDetails?: string;
  imageUri?: string;
  createdAt: string;
};

type LoadingFlags = {
  isFetchingCurrentLocation: boolean;
  isReverseGeocoding: boolean;
};

export type CurrentLocationSnapshot = {
  title: string;
  fullAddress: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
};

type AddressStore = {
  addresses: SavedAddress[];
  selectedAddressId?: string;
  currentLocation?: CurrentLocationSnapshot;
  locationPermissionDenied: boolean;
  loading: LoadingFlags;
  error?: string;
  setError: (message?: string) => void;
  setLoading: (flags: Partial<LoadingFlags>) => void;
  addAddress: (payload: SavedAddress, setAsDefault?: boolean) => void;
  updateAddress: (id: string, payload: Partial<SavedAddress>) => void;
  removeAddress: (id: string) => void;
  setSelectedAddress: (id: string) => void;
  clearSelectedAddress: () => void;
  setCurrentLocation: (location: CurrentLocationSnapshot) => void;
  clearCurrentLocation: () => void;
  setLocationPermissionDenied: (value: boolean) => void;
  fetchCurrentLocation: () => Promise<void>;
  hydrateDistance: (id: string, distanceMeters: number) => void;
  clear: () => void;
  getAddressById: (id: string) => SavedAddress | undefined;
};

const initialLoading: LoadingFlags = {
  isFetchingCurrentLocation: false,
  isReverseGeocoding: false,
};

const generateId = () => `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

export const useAddressStore = create<AddressStore>()(
  persist(
    (set, get) => ({
      addresses: [],
      selectedAddressId: undefined,
      currentLocation: undefined,
      locationPermissionDenied: false,
      loading: { ...initialLoading },
      error: undefined,
      setError: (message) => set({ error: message }),
      setLoading: (flags) => set((state) => ({ loading: { ...state.loading, ...flags } })),
      addAddress: (payload, setAsDefault = true) => {
        const id = payload.id || generateId();
        set((state) => {
          const addresses = [...state.addresses.filter((addr) => addr.id !== id), { ...payload, id }];
          return {
            addresses,
            selectedAddressId: setAsDefault ? id : state.selectedAddressId ?? id,
          };
        });
      },
      updateAddress: (id, payload) => {
        set((state) => ({
          addresses: state.addresses.map((address) =>
            address.id === id ? { ...address, ...payload, id } : address
          ),
        }));
      },
      removeAddress: (id) => {
        set((state) => {
          const addresses = state.addresses.filter((address) => address.id !== id);
          const selectedAddressId =
            state.selectedAddressId === id ? addresses[0]?.id : state.selectedAddressId;
          return { addresses, selectedAddressId };
        });
      },
      setSelectedAddress: (id) => set({ selectedAddressId: id }),
      clearSelectedAddress: () => set({ selectedAddressId: undefined }),
      setCurrentLocation: (location) => set({ currentLocation: location }),
      clearCurrentLocation: () => set({ currentLocation: undefined }),
      setLocationPermissionDenied: (value) => set({ locationPermissionDenied: value }),
      fetchCurrentLocation: async () => {
        try {
          set((state) => ({ loading: { ...state.loading, isFetchingCurrentLocation: true }, error: undefined }));
          await requestLocationPermission();
          const coords = await getCurrentPosition();
          const formatted = await formatLatLngToAddress(coords.latitude, coords.longitude);
          set({
            currentLocation: {
              title: formatted.title,
              fullAddress: formatted.fullAddress || formatted.title,
              latitude: formatted.latitude,
              longitude: formatted.longitude,
              fetchedAt: new Date().toISOString(),
            },
            locationPermissionDenied: false,
          });
        } catch (err: any) {
          console.error('fetchCurrentLocation error', err);
          const message = err.message || 'Unable to fetch current location';
          set({ error: message });
          if (err.message?.toLowerCase().includes('denied')) {
            set({ locationPermissionDenied: true, currentLocation: undefined });
          }
        } finally {
          set((state) => ({ loading: { ...state.loading, isFetchingCurrentLocation: false, isReverseGeocoding: false } }));
        }
      },
      hydrateDistance: (id, distanceMeters) => {
        set((state) => ({
          addresses: state.addresses.map((address) =>
            address.id === id ? { ...address, distanceMeters } : address
          ),
        }));
      },
      getAddressById: (id) => get().addresses.find((address) => address.id === id),
      clear: () => set({
        addresses: [],
        selectedAddressId: undefined,
        currentLocation: undefined,
        locationPermissionDenied: false,
        loading: { ...initialLoading },
        error: undefined,
      }),
    }),
    {
      name: 'outfyt-address-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        addresses: state.addresses,
        selectedAddressId: state.selectedAddressId,
        currentLocation: state.currentLocation,
        locationPermissionDenied: state.locationPermissionDenied,
      }),
    }
  )
);

