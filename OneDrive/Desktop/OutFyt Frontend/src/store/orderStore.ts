import { create } from 'zustand';
import { supabase } from '../services/supabase';

interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
}

interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  deliveryAddress: string;
  createdAt: string;
  updatedAt: string;
}

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  loading: boolean;
  error: string | null;
  fetchOrders: (userId: string) => Promise<void>;
  createOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  setCurrentOrder: (order: Order | null) => void;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  currentOrder: null,
  loading: false,
  error: null,
  
  fetchOrders: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      set({ orders: data || [], loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      console.error('Error fetching orders:', error);
    }
  },
  
  createOrder: async (orderData) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('orders')
        .insert([{ 
          user_id: orderData.userId,
          items: orderData.items,
          total_amount: orderData.totalAmount,
          status: orderData.status,
          delivery_address: orderData.deliveryAddress
        }])
        .select()
        .single();
      
      if (error) throw error;
      
      set((state) => ({
        orders: [data, ...state.orders],
        currentOrder: data,
        loading: false
      }));
      
      return data;
    } catch (error: any) {
      set({ error: error.message, loading: false });
      console.error('Error creating order:', error);
      return null;
    }
  },
  
  updateOrderStatus: async (orderId: string, status: Order['status']) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', orderId)
        .select()
        .single();
      
      if (error) throw error;
      
      set((state) => ({
        orders: state.orders.map(order => 
          order.id === orderId ? { ...order, status, updatedAt: data.updated_at } : order
        ),
        currentOrder: state.currentOrder?.id === orderId 
          ? { ...state.currentOrder, status, updatedAt: data.updated_at } 
          : state.currentOrder,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      console.error('Error updating order status:', error);
    }
  },
  
  setCurrentOrder: (order) => {
    set({ currentOrder: order });
  }
}));