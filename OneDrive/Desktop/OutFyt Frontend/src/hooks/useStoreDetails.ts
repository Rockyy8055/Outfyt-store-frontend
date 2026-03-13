import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../services/supabase';

export type StoreDetails = {
  id: string;
  store_name: string;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  address_line?: string | null;
  is_online?: boolean | null;
  [key: string]: any;
};

const formatErrorMessage = (error: unknown) => {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: string }).message);
  }
  return 'Unable to load store details. Please try again.';
};

export const useStoreDetails = (storeId?: string) => {
  const [store, setStore] = useState<StoreDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStore = useCallback(async () => {
    if (!storeId) {
      setStore(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('stores')
        .select('*')
        .eq('id', storeId)
        .maybeSingle();

      if (fetchError) {
        throw fetchError;
      }

      if (!data) {
        setStore(null);
        setError('Store not found.');
        return;
      }

      setStore(data as StoreDetails);
    } catch (err) {
      console.error('useStoreDetails.fetchStore', err);
      setError(formatErrorMessage(err));
      setStore(null);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchStore();
  }, [fetchStore]);

  return {
    store,
    loading,
    error,
    refetch: fetchStore,
  };
};
