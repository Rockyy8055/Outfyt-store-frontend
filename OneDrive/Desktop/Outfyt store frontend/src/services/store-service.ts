import { PostgrestSingleResponse } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';
import { DeliveryOption, StoreProfile, StoreStatus } from '../types';

export type UpsertStorePayload = {
  id?: string;
  store_name?: string | null;
  category?: StoreProfile['category'];
  store_description?: string | null;
  delivery_options?: DeliveryOption[] | null;
  status?: StoreStatus;
  latitude?: number | null;
  longitude?: number | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
};

export async function upsertStoreProfile(
  ownerId: string,
  payload: UpsertStorePayload
): Promise<PostgrestSingleResponse<StoreProfile>> {
  const { id, ...rest } = payload;
  const sanitized = Object.fromEntries(
    Object.entries({
      owner_id: ownerId,
      ...rest
    }).filter(([, value]) => value !== undefined)
  );

  if (id) {
    return supabase
      .from('stores')
      .update(sanitized)
      .eq('id', id)
      .select()
      .single();
  }

  return supabase
    .from('stores')
    .upsert(sanitized, { onConflict: 'owner_id' })
    .select()
    .single();
}
