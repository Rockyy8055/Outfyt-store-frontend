import { useQuery } from '@tanstack/react-query';

import { fetchWallet, fetchPayouts } from '../services/wallet-service';
import type { Payout, StoreWallet } from '../types';

export function useStoreWallet(storeId?: string) {
  return useQuery<StoreWallet | null>({
    queryKey: ['store-wallet', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) {
        return null;
      }
      return fetchWallet(storeId);
    }
  });
}

export function useStorePayouts(storeId?: string) {
  return useQuery<Payout[]>({
    queryKey: ['store-payouts', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) {
        return [];
      }
      return fetchPayouts(storeId);
    }
  });
}
