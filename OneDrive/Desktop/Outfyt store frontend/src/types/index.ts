export type DeliveryOption = 'TRY_AT_HOME' | 'EXPRESS' | 'STANDARD';

export type StoreStatus = 'ACTIVE' | 'INACTIVE';

export type StoreCategory = 'MEN' | 'WOMEN' | 'KIDS' | 'ALL';

export type ProductStatus = 'ACTIVE' | 'INACTIVE';

export type OrderStatus = 'PENDING' | 'ACCEPTED' | 'PACKED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'REJECTED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED';

export interface StoreProfile {
  id: string;
  owner_id: string;
  store_name: string | null;
  category: StoreCategory | null;
  store_description: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_options?: DeliveryOption[] | null;
  status?: StoreStatus | null;
  is_online?: boolean | null;
  banner_image_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  category: StoreCategory | null;
  price: number;
  offer_percentage: number | null;
  images: string[];
  stock_count: number;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  offer_percentage: number | null;
}

export interface Order {
  id: string;
  store_id: string;
  customer_id: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  amount_payable: number;
  amount_received: number;
  delivery_address: string;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface StoreWallet {
  id: string;
  store_id: string;
  total_earnings: number;
  pending_amount: number;
  amount_received: number;
  updated_at: string;
}

export interface Payout {
  id: string;
  store_id: string;
  amount: number;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED';
  scheduled_on: string | null;
  processed_on: string | null;
  created_at: string;
}
