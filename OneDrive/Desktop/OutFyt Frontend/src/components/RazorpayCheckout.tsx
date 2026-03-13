import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { RAZORPAY_KEY_ID } from '../utils/config';

interface RazorpayCheckoutProps {
  amount: number;
  currency: string;
  name: string;
  description: string;
  orderId: string;
  onSuccess: (paymentId: string) => void;
  onFailure: (error: any) => void;
}

const RazorpayCheckoutComponent: React.FC<RazorpayCheckoutProps> = ({
  amount,
  currency,
  name,
  description,
  orderId,
  onSuccess,
  onFailure,
}) => {
  const handlePayment = () => {
    const options = {
      description: description,
      image: 'https://cdn.razorpay.com/logos/7KXBGWS8J2AhdX_medium.png',
      currency: currency,
      key: RAZORPAY_KEY_ID,
      amount: amount * 100, // Razorpay expects amount in paise
      name: name,
      order_id: orderId,
      prefill: {
        email: 'user@example.com',
        contact: '919876543210',
        name: 'John Doe',
      },
      theme: { color: '#000000' },
    };

    RazorpayCheckout.open(options)
      .then((data: any) => {
        // Payment successful
        onSuccess(data.razorpay_payment_id);
      })
      .catch((error: any) => {
        // Payment failed
        onFailure(error);
      });
  };

  return (
    <View>
      <TouchableOpacity onPress={handlePayment}>
        <Text>Pay with Razorpay</Text>
      </TouchableOpacity>
    </View>
  );
};

export default RazorpayCheckoutComponent;