import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchOrders, listenToOrders } from '../services/order-service';
import type { Order } from '../types';

export function useStoreOrders(storeId?: string) {
  return useQuery<Order[]>({
    queryKey: ['store-orders', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) {
        return [];
      }
      return fetchOrders(storeId);
    }
  });
}

export type OrderRealtimeEvent = {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  order: Order;
};

export function useOrdersRealtime(
  storeId?: string,
  onNewOrder?: (order: Order) => void
) {
  const queryClient = useQueryClient();
  const onNewOrderRef = useRef(onNewOrder);

  useEffect(() => {
    onNewOrderRef.current = onNewOrder;
  }, [onNewOrder]);

  useEffect(() => {
    if (!storeId) {
      return undefined;
    }

    const unsubscribe = listenToOrders(storeId, (payload: OrderRealtimeEvent) => {
      queryClient.invalidateQueries({ queryKey: ['store-orders', storeId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats', storeId] });

      if (payload.eventType === 'INSERT' && payload.order.status === 'PENDING') {
        onNewOrderRef.current?.(payload.order);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [storeId, queryClient]);
}
