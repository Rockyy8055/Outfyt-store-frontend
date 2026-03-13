import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import { RootStackParamList } from '../navigation/AppNavigator';

type AuthScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Auth'>;

const AuthScreen = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const { signInWithPhone, signInWithEmail, loading } = useAuthStore();
  const [isPhoneAuth, setIsPhoneAuth] = useState(false); // Changed to email as default
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  
  const handlePhoneSignIn = async () => {
    // Add +91 prefix if not already present for Indian numbers
    let formattedPhone = phone.trim();
    if (!formattedPhone.startsWith('+')) {
      if (formattedPhone.startsWith('0')) {
        formattedPhone = formattedPhone.substring(1);
      }
      if (formattedPhone.length === 10) {
        formattedPhone = '+91' + formattedPhone;
      } else if (formattedPhone.length === 11 && formattedPhone.startsWith('91')) {
        formattedPhone = '+' + formattedPhone;
      } else if (!formattedPhone.startsWith('+91')) {
        formattedPhone = '+91' + formattedPhone;
      }
    }
    
    if (!isValidPhoneNumber(formattedPhone)) {
      Alert.alert('Error', 'Please enter a valid 10-digit Indian phone number');
      return;
    }
    
    try {
      await signInWithPhone(formattedPhone);
      navigation.navigate('OTPVerification', { phone: formattedPhone });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send OTP');
    }
  };
  
  const handleEmailSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    
    try {
      await signInWithEmail(email, password);
      navigation.navigate('Main');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to sign in');
    }
  };
  
  // Helper function to validate Indian phone numbers
  const isValidPhoneNumber = (number: string): boolean => {
    const phoneRegex = /^\+91[6-9]\d{9}$/; // Indian numbers start with +91 and then 6,7,8,9 followed by 9 digits
    return phoneRegex.test(number);
  };
  
  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Outfyt</Text>
        <Text style={styles.subtitle}>Discover the latest fashion near you</Text>
        
        {isPhoneAuth ? (
          <View style={styles.form}>
            <View style={styles.phoneInputContainer}>
              <Text style={styles.countryCode}>+91</Text>
              <TextInput
                style={styles.phoneInput}
                placeholder="Enter phone number (10 digits)"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                editable={!loading}
                maxLength={10}
              />
            </View>
            <TouchableOpacity 
              style={[styles.button, loading && styles.disabledButton]} 
              onPress={handlePhoneSignIn}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Sending OTP...' : 'Continue with Phone'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />
            <TouchableOpacity 
              style={[styles.button, loading && styles.disabledButton]} 
              onPress={handleEmailSignIn}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        
        <View style={styles.switchContainer}>
          <Text style={styles.switchText}>
            {isPhoneAuth ? 'Or' : 'Or'} 
          </Text>
          <TouchableOpacity onPress={() => setIsPhoneAuth(!isPhoneAuth)}>
            <Text style={styles.switchLink}>
              {isPhoneAuth ? 'Sign in with Email' : 'Sign in with Phone'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
    marginBottom: 40,
  },
  form: {
    width: '100%',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  phoneInputContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 15,
    overflow: 'hidden',
  },
  countryCode: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 15,
    paddingHorizontal: 15,
    fontSize: 16,
    borderRightWidth: 1,
    borderRightColor: '#ddd',
    textAlign: 'center',
    fontWeight: '600',
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#000',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  switchText: {
    marginHorizontal: 10,
    color: 'gray',
  },
  switchLink: {
    color: '#000',
    fontWeight: 'bold',
  },
});

export default AuthScreen;