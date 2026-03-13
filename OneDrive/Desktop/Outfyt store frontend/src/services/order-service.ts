import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';
import type { Order, OrderItem, OrderStatus, PaymentStatus } from '../types';

type RawOrder = Omit<Order, 'items'> & { order_items: OrderItem[] | null };

function mapOrder(raw: RawOrder): Order {
  return {
    ...raw,
    items: (raw.order_items ?? []) as OrderItem[]
  };
}

const orderSelect = `
  id,
  store_id,
  customer_id,
  status,
  payment_status,
  amount_payable,
  amount_received,
  delivery_address,
  rejection_reason,
  created_at,
  updated_at,
  order_items (
    id,
    order_id,
    product_id,
    product_name,
    quantity,
    unit_price,
    offer_percentage
  )
`;

export async function fetchOrders(storeId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(orderSelect)
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as RawOrder[] | null)?.map(mapOrder) ?? [];
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  payload?: { rejection_reason?: string | null }
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status, ...payload, updated_at: new Date().toISOString() })
    .eq('id', orderId);

  if (error) {
    throw error;
  }
}

export async function updatePaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
    .eq('id', orderId);

  if (error) {
    throw error;
  }
}

export function listenToOrders(
  storeId: string,
  onChange: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; order: Order }) => void
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`orders:store:${storeId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'orders',
        filter: `store_id=eq.${storeId}`
      },
      async (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
        const order = await fetchOrderById((payload.new as { id?: string })?.id ?? (payload.old as { id?: string })?.id);
        if (order) {
          onChange({ eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE', order });
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

async function fetchOrderById(orderId?: string | null): Promise<Order | null> {
  if (!orderId) return null;

  const { data, error } = await supabase
    .from('orders')
    .select(orderSelect)
    .eq('id', orderId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return mapOrder(data as RawOrder);
}

// Edge Functions for store order management
export async function acceptOrder(orderId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('store-accept-order', {
    body: { orderId }
  });

  if (error) {
    throw error;
  }
}

export async function packOrder(orderId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('store-pack-order', {
    body: { orderId }
  });

  if (error) {
    throw error;
  }
}

export async function handoverOrder(orderId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('handover-order', {
    body: { orderId }
  });

  if (error) {
    throw error;
  }
}
