import { useCallback, useState } from 'react';
import {
  Accuracy,
  getCurrentPositionAsync,
  PermissionStatus,
  requestForegroundPermissionsAsync,
} from 'expo-location';

import { supabase } from '../services/supabase';

type Coordinates = {
  latitude: number;
  longitude: number;
};

export type NearbyStore = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  is_online?: boolean;
  distance_km?: number | null;
  distanceKm?: number | null;
  distance?: number | null;
  [key: string]: any;
};

type FetchInternalOptions = {
  asRefresh?: boolean;
};

const formatErrorMessage = (error: unknown) => {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: string }).message);
  }
  return 'Unable to load nearby stores. Please try again.';
};

export const useNearbyStores = (radiusKm: number = 30) => {
  const [stores, setStores] = useState<NearbyStore[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [lastCoordinates, setLastCoordinates] = useState<Coordinates | null>(null);

  const fetchStoresInternal = useCallback(
    async ({ asRefresh = false }: FetchInternalOptions = {}) => {
      if (asRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        setError(null);

        const { status } = await requestForegroundPermissionsAsync();
        if (status !== PermissionStatus.GRANTED) {
          setPermissionDenied(true);
          setStores([]);
          setError('Location access is required to discover nearby stores.');
          return;
        }

        setPermissionDenied(false);

        const position = await getCurrentPositionAsync({ accuracy: Accuracy.Balanced });
        const { latitude, longitude } = position.coords;
        setLastCoordinates({ latitude, longitude });

        const { data, error: rpcError } = await supabase.rpc('get_nearby_online_stores', {
          user_lat: latitude,
          user_lng: longitude,
          radius_km: radiusKm,
        });

        if (rpcError) {
          throw rpcError;
        }

        if (Array.isArray(data)) {
          setStores(data as NearbyStore[]);
        } else {
          setStores([]);
        }
      } catch (err) {
        console.error('get_nearby_online_stores failed', err);
        setStores([]);
        setError(formatErrorMessage(err));
      } finally {
        if (asRefresh) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [radiusKm]
  );

  const refetch = useCallback(() => fetchStoresInternal({ asRefresh: false }), [fetchStoresInternal]);
  const refresh = useCallback(() => fetchStoresInternal({ asRefresh: true }), [fetchStoresInternal]);

  return {
    stores,
    loading,
    refreshing,
    error,
    permissionDenied,
    lastCoordinates,
    refetch,
    refresh,
  };
};
