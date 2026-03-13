import { useQuery, UseQueryOptions } from '@tanstack/react-query';

import { supabase } from '../lib/supabase';
import { useAuth } from '../providers/auth-provider';
import { StoreProfile } from '../types';

type UseStoreProfileOptions = Pick<UseQueryOptions<StoreProfile | null>, 'enabled' | 'refetchOnMount'>;

export function useStoreProfile(options?: UseStoreProfileOptions) {
  const { user } = useAuth();

  return useQuery<StoreProfile | null>({
    queryKey: ['store-profile', user?.id],
    enabled: Boolean(user?.id) && (options?.enabled ?? true),
    refetchOnMount: options?.refetchOnMount ?? false,
    queryFn: async () => {
      if (!user?.id) {
        return null;
      }

      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data as StoreProfile | null;
    }
  });
}
