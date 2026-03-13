import { supabase } from '../lib/supabase';

export async function updateStoreOnlineStatus(storeId: string, isOnline: boolean): Promise<void> {
  const { error } = await supabase
    .from('stores')
    .update({ is_online: isOnline })
    .eq('id', storeId);

  if (error) {
    throw new Error(error.message ?? 'Failed to update store online status.');
  }
}
