import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore } from '../store/cartStore';
import { RootStackParamList } from '../navigation/AppNavigator';

type ProductDetailRouteProp = RouteProp<RootStackParamList, 'ProductDetail'>;

// Mock product data
const mockProduct = {
  id: '1',
  name: 'Premium Cotton T-Shirt',
  price: 29.99,
  description: 'Made from 100% premium cotton, this comfortable t-shirt is perfect for everyday wear. Features a classic fit and soft fabric that feels great against the skin.',
  images: [
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
  ],
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
};

const ProductDetailScreen = () => {
  const route = useRoute<ProductDetailRouteProp>();
  const { addItem } = useCartStore();
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  const handleAddToCart = () => {
    addItem({
      productId: mockProduct.id,
      name: mockProduct.name,
      price: mockProduct.price,
      size: selectedSize,
      quantity: 1,
      image: mockProduct.images[0],
    });
  };
  
  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Product Images */}
        <View style={styles.imageContainer}>
          <View style={styles.imagePlaceholder} />
          <View style={styles.imageIndicatorContainer}>
            {mockProduct.images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.imageIndicator,
                  selectedImageIndex === index && styles.activeImageIndicator,
                ]}
              />
            ))}
          </View>
        </View>
        
        {/* Product Info */}
        <View style={styles.contentContainer}>
          <Text style={styles.productName}>{mockProduct.name}</Text>
          <Text style={styles.productPrice}>${mockProduct.price.toFixed(2)}</Text>
          
          {/* Size Selection */}
          <Text style={styles.sectionTitle}>Size</Text>
          <View style={styles.sizesContainer}>
            {mockProduct.sizes.map(size => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.sizeButton,
                  selectedSize === size && styles.selectedSizeButton,
                ]}
                onPress={() => setSelectedSize(size)}
              >
                <Text
                  style={[
                    styles.sizeText,
                    selectedSize === size && styles.selectedSizeText,
                  ]}
                >
                  {size}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {/* Description */}
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{mockProduct.description}</Text>
        </View>
      </ScrollView>
      
      {/* Add to Cart Button */}
      <TouchableOpacity style={styles.addToCartButton} onPress={handleAddToCart}>
        <Text style={styles.addToCartText}>Add to Cart - ${mockProduct.price.toFixed(2)}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  imageContainer: {
    height: 350,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    width: '90%',
    height: '80%',
    backgroundColor: '#ddd',
    borderRadius: 12,
  },
  imageIndicatorContainer: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 20,
  },
  imageIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
    marginHorizontal: 4,
  },
  activeImageIndicator: {
    backgroundColor: '#000',
  },
  contentContainer: {
    padding: 20,
  },
  productName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 15,
  },
  sizesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sizeButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedSizeButton: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  sizeText: {
    fontSize: 16,
    color: '#333',
  },
  selectedSizeText: {
    color: '#fff',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: 'gray',
  },
  addToCartButton: {
    backgroundColor: '#000',
    padding: 20,
    alignItems: 'center',
    margin: 20,
    borderRadius: 12,
  },
  addToCartText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ProductDetailScreen;