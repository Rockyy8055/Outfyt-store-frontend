import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { supabase, isSupabaseConfigured } from '../../src/lib/supabase';

const COUNTRY_CODE = '+91';

const phoneSchema = z.object({
  phone: z
    .string()
    .regex(/^\d{10}$/, 'Enter a valid 10-digit phone number')
});

type PhoneForm = z.infer<typeof phoneSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<PhoneForm>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' }
  });

  const onSubmit = handleSubmit(async ({ phone }) => {
    if (!isSupabaseConfigured) {
      Alert.alert(
        'Connect to Supabase',
        'Set SUPABASE_URL and SUPABASE_ANON_KEY in app.config.ts (or env vars) before sending OTPs.'
      );
      return;
    }
    setLoading(true);
    try {
      const formattedPhone = `${COUNTRY_CODE}${phone}`;
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: {
          shouldCreateUser: true,
          data: {
            role: 'store_owner'
          }
        }
      });

      if (error) {
        throw error;
      }

      router.push({ pathname: '/(auth)/verify-otp', params: { phone: formattedPhone } });
    } catch (err) {
      console.error(err);
      Alert.alert('Login failed', err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.title}>Sign in to Outfyt</Text>
              <Text style={styles.subtitle}>We’ll text you a one-time password to verify your number.</Text>
            </View>

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.fieldContainer}>
                  <Text style={styles.label}>Mobile number</Text>
                  <View style={styles.phoneRow}>
                    <Text style={styles.countryCode}>{COUNTRY_CODE}</Text>
                    <TextInput
                      keyboardType="number-pad"
                      autoCapitalize="none"
                      style={styles.phoneInput}
                      placeholder="9876543210"
                      maxLength={10}
                      onBlur={onBlur}
                      onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
                      value={value}
                    />
                  </View>
                  {errors.phone ? <Text style={styles.error}>{errors.phone.message}</Text> : null}
                </View>
              )}
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              activeOpacity={0.85}
              onPress={loading ? undefined : onSubmit}
            >
              <Text style={styles.buttonText}>
                {isSupabaseConfigured ? (loading ? 'Sending OTP…' : 'Send OTP') : 'Setup Required'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.disclaimer}>
              By continuing, you may receive an SMS for verification. Message rates may apply.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f4f6fb'
  },
  keyboardContainer: {
    flex: 1
  },
  container: {
    flexGrow: 1,
    backgroundColor: '#f4f6fb',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 28,
    shadowColor: 'rgba(17, 24, 39, 0.12)',
    shadowOpacity: 0.8,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8
  },
  header: {
    marginBottom: 28
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827'
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4b5563'
  },
  fieldContainer: {
    marginBottom: 26
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#f9fafb'
  },
  countryCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 12
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827'
  },
  error: {
    marginTop: 6,
    color: '#d9534f',
    fontSize: 13
  },
  button: {
    marginTop: 12,
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center'
  },
  buttonDisabled: {
    opacity: 0.7
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600'
  },
  disclaimer: {
    marginTop: 18,
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center'
  }
});
