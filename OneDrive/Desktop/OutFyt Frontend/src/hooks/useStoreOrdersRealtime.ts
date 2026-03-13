import { useEffect, useState, useRef } from 'react';
import { supabase } from '../services/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface RealtimeOrder {
  id: string;
  order_number?: string;
  user_id: string;
  store_id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total_amount: number;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  handover_code?: string;
  created_at: string;
  items?: any[];
}

export function useStoreOrdersRealtime(storeId: string | null) {
  const [orders, setOrders] = useState<RealtimeOrder[]>([]);
  const [newOrderReceived, setNewOrderReceived] = useState(false);
  const [latestOrder, setLatestOrder] = useState<RealtimeOrder | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!storeId) {
      console.log('No storeId provided, skipping realtime subscription');
      return;
    }

    console.log('Setting up realtime subscription for store:', storeId);

    // Fetch initial orders
    const fetchInitialOrders = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('store_id', storeId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching initial orders:', error);
      } else {
        console.log('Fetched initial orders:', data?.length || 0);
        setOrders(data || []);
      }
    };

    fetchInitialOrders();

    // Subscribe to new orders for this store
    const channel = supabase
      .channel(`store-orders-${storeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('New order received via realtime:', payload);
          const newOrder = payload.new as RealtimeOrder;
          
          // Add to orders list
          setOrders(prev => {
            // Avoid duplicates
            if (prev.some(o => o.id === newOrder.id)) {
              return prev;
            }
            return [newOrder, ...prev];
          });
          
          // Mark new order received
          setNewOrderReceived(true);
          setLatestOrder(newOrder);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('Order updated via realtime:', payload);
          const updatedOrder = payload.new as RealtimeOrder;
          
          // Update order in list
          setOrders(prev =>
            prev.map(order =>
              order.id === updatedOrder.id ? { ...order, ...updatedOrder } : order
            )
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('Order deleted via realtime:', payload);
          const deletedOrder = payload.old as RealtimeOrder;
          
          // Remove from orders list
          setOrders(prev => prev.filter(order => order.id !== deletedOrder.id));
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    channelRef.current = channel;

    return () => {
      console.log('Cleaning up realtime subscription');
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [storeId]);

  const clearNewOrderNotification = () => {
    setNewOrderReceived(false);
  };

  const refreshOrders = async () => {
    if (!storeId) return;
    
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setOrders(data);
    }
  };

  return {
    orders,
    newOrderReceived,
    latestOrder,
    clearNewOrderNotification,
    isConnected,
    refreshOrders,
  };
}
