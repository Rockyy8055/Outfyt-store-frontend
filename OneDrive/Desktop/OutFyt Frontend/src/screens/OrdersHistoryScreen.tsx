import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useOrderStore } from '../store/orderStore';
import { RootStackParamList } from '../navigation/AppNavigator';

type OrdersHistoryNavigationProp = StackNavigationProp<RootStackParamList, 'OrderTracking'>;

// Mock orders data
const mockOrders = [
  {
    id: '12345',
    status: 'delivered' as const,
    items: [
      { id: '1', name: 'Casual T-Shirt', quantity: 2, price: 29.99 },
      { id: '2', name: 'Summer Dress', quantity: 1, price: 49.99 },
    ],
    totalAmount: 109.97,
    createdAt: '2023-05-15T10:30:00Z',
  },
  {
    id: '12346',
    status: 'cancelled' as const,
    items: [
      { id: '3', name: 'Leather Wallet', quantity: 1, price: 39.99 },
    ],
    totalAmount: 39.99,
    createdAt: '2023-05-10T14:20:00Z',
  },
  {
    id: '12347',
    status: 'delivered' as const,
    items: [
      { id: '4', name: 'Running Shoes', quantity: 1, price: 89.99 },
      { id: '5', name: 'Denim Jacket', quantity: 1, price: 79.99 },
    ],
    totalAmount: 169.98,
    createdAt: '2023-05-05T09:15:00Z',
  },
];

const OrderItem = ({ order }: { order: any }) => {
  const navigation = useNavigation<OrdersHistoryNavigationProp>();
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return '#4CAF50';
      case 'cancelled': return '#F44336';
      case 'pending': return '#FF9800';
      default: return '#2196F3';
    }
  };
  
  const getStatusText = (status: string) => {
    switch (status) {
      case 'delivered': return 'Delivered';
      case 'cancelled': return 'Cancelled';
      case 'pending': return 'Pending';
      case 'confirmed': return 'Confirmed';
      case 'preparing': return 'Preparing';
      case 'out_for_delivery': return 'Out for Delivery';
      default: return status;
    }
  };
  
  return (
    <TouchableOpacity 
      style={styles.orderCard}
      onPress={() => navigation.navigate('OrderTracking', { orderId: order.id })}
    >
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{order.id}</Text>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(order.status)}20` }]}>
          <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
            {getStatusText(order.status)}
          </Text>
        </View>
      </View>
      
      <View style={styles.orderItems}>
        {order.items.slice(0, 2).map((item: any, index: number) => (
          <Text key={item.id} style={styles.itemText}>
            {item.name} {order.items.length > 2 && index === 1 ? `+${order.items.length - 2} more` : ''}
          </Text>
        ))}
      </View>
      
      <View style={styles.orderFooter}>
        <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
        <Text style={styles.orderTotal}>${order.totalAmount.toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );
};

const OrdersHistoryScreen = () => {
  const { orders, fetchOrders } = useOrderStore();
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    loadOrders();
  }, []);
  
  const loadOrders = async () => {
    setIsLoading(true);
    // In a real app, you would fetch orders for the logged-in user
    // await fetchOrders(userId);
    setIsLoading(false);
  };
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order History</Text>
      
      {mockOrders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={80} color="#ccc" />
          <Text style={styles.emptyText}>No orders yet</Text>
          <Text style={styles.emptySubtext}>Your orders will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={mockOrders}
          renderItem={({ item }) => <OrderItem order={item} />}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.ordersList}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={loadOrders}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 16,
    color: 'gray',
    marginTop: 10,
  },
  ordersList: {
    padding: 20,
    paddingTop: 0,
  },
  orderCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderItems: {
    marginBottom: 15,
  },
  itemText: {
    fontSize: 14,
    color: 'gray',
    marginBottom: 3,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderDate: {
    fontSize: 14,
    color: 'gray',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default OrdersHistoryScreen;