import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type LocationPermissionScreenNavigationProp = StackNavigationProp<RootStackParamList, 'LocationPermission'>;

const LocationPermissionScreen = () => {
  const navigation = useNavigation<LocationPermissionScreenNavigationProp>();
  
  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        // Navigate to the main tab navigator by going back to the stack root
        // This will show the Main tabs since the user is now authenticated
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      } else {
        // Handle denied permission
        console.log('Location permission denied');
        // Still navigate to main as fallback
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      // Navigate to main as fallback
      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });
    }
  };
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enable Location Services</Text>
      <Text style={styles.description}>
        We need your location to show nearby fashion stores and provide accurate delivery estimates.
      </Text>
      
      <TouchableOpacity style={styles.button} onPress={requestLocationPermission}>
        <Text style={styles.buttonText}>Enable Location</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.skipButton} 
        onPress={() => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        }}
      >
        <Text style={styles.skipButtonText}>Skip for now</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  button: {
    backgroundColor: '#000',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  skipButton: {
    padding: 15,
  },
  skipButtonText: {
    color: 'gray',
    fontSize: 16,
  },
});

export default LocationPermissionScreen;