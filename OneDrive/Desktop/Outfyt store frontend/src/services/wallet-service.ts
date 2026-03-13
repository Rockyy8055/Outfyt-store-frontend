import { supabase } from '../lib/supabase';
import type { Payout, StoreWallet } from '../types';

export async function fetchWallet(storeId: string): Promise<StoreWallet | null> {
  const { data, error } = await supabase
    .from('store_wallets')
    .select('*')
    .eq('store_id', storeId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as StoreWallet) ?? null;
}

export async function fetchPayouts(storeId: string): Promise<Payout[]> {
  const { data, error } = await supabase
    .from('payouts')
    .select('*')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  return (data as Payout[]) ?? [];
}
