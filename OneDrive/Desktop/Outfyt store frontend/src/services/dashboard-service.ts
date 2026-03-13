import { supabase } from '../lib/supabase';

export interface DashboardStats {
  todayOrders: number;
  totalOrders: number;
  totalRevenue: number;
  amountReceived: number;
  pendingAmount: number;
  inventoryCount: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
}

export async function fetchDashboardStats(storeId: string): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('store_dashboard_stats', { p_store_id: storeId });

  if (error) {
    throw error;
  }

  return {
    todayOrders: data?.today_orders ?? 0,
    totalOrders: data?.total_orders ?? 0,
    totalRevenue: data?.total_revenue ?? 0,
    amountReceived: data?.amount_received ?? 0,
    pendingAmount: data?.pending_amount ?? 0,
    inventoryCount: data?.inventory_count ?? 0
  };
}

export async function fetchRevenueTrend(storeId: string): Promise<RevenuePoint[]> {
  const { data, error } = await supabase
    .from('store_daily_revenue')
    .select('date, revenue')
    .eq('store_id', storeId)
    .order('date', { ascending: true })
    .limit(30);

  if (error) {
    throw error;
  }

  return (data as RevenuePoint[]) ?? [];
}
