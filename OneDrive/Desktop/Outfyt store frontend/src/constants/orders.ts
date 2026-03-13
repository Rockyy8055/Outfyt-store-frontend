import type { OrderStatus } from '../types';

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'PENDING',
  'ACCEPTED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED'
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  REJECTED: 'Rejected'
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, { background: string; text: string }> = {
  PENDING: { background: '#FFF4E5', text: '#B25900' },
  ACCEPTED: { background: '#E6F4EA', text: '#1B8738' },
  PACKED: { background: '#E0ECFD', text: '#1A73E8' },
  OUT_FOR_DELIVERY: { background: '#E5F6FD', text: '#026AA7' },
  DELIVERED: { background: '#DCF9EC', text: '#047857' },
  REJECTED: { background: '#FEE2E2', text: '#B91C1C' }
};

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  const index = ORDER_STATUS_FLOW.indexOf(current);
  if (index === -1 || index === ORDER_STATUS_FLOW.length - 1) {
    return null;
  }
  return ORDER_STATUS_FLOW[index + 1];
}

export function isOrderTerminal(status: OrderStatus): boolean {
  return status === 'DELIVERED' || status === 'REJECTED';
}
