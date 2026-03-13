import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useLocalSearchParams } from 'expo-router';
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

const otpSchema = z.object({
  token: z.string().min(4, 'Enter the 6-digit OTP').max(6, 'Enter the 6-digit OTP')
});

type OtpForm = z.infer<typeof otpSchema>;

const RESEND_INTERVAL = 45; // seconds

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(RESEND_INTERVAL);
  const [resending, setResending] = useState(false);

  const formattedPhone = useMemo(() => phone ?? '', [phone]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev: number) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { token: '' }
  });

  const verifyOtp = handleSubmit(async ({ token }: OtpForm) => {
    if (!isSupabaseConfigured) {
      Alert.alert(
        'Connect to Supabase',
        'Configure SUPABASE_URL and SUPABASE_ANON_KEY to enable OTP verification.'
      );
      return;
    }

    if (!formattedPhone) {
      Alert.alert('Missing phone number', 'Please restart the login process.');
      router.replace('/(auth)/login');
      return;
    }

    setLoading(true);
    try {
      const { error, data } = await supabase.auth.verifyOtp({
        type: 'sms',
        phone: formattedPhone,
        token
      });

      if (error) {
        throw error;
      }

      if (!data?.session) {
        throw new Error('Unable to create session. Please try again.');
      }

      router.replace('/');
    } catch (err) {
      console.error(err);
      Alert.alert('Verification failed', err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setLoading(false);
    }
  });

  const resendOtp = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Connect to Supabase', 'Add Supabase credentials before resending OTPs.');
      return;
    }

    if (!formattedPhone) {
      Alert.alert('Missing phone number', 'Please restart the login process.');
      router.replace('/(auth)/login');
      return;
    }

    setResending(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: {
          shouldCreateUser: true
        }
      });
      if (error) {
        throw error;
      }
      setTimer(RESEND_INTERVAL);
    } catch (err) {
      console.error(err);
      Alert.alert('Failed to resend', err instanceof Error ? err.message : 'Unable to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.title}>Verify it’s you</Text>
              <Text style={styles.subtitle}>Enter the 6-digit code sent to {formattedPhone || 'your number'}.</Text>
            </View>

            <Controller
              control={control}
              name="token"
              render={({ field }) => (
                <View style={styles.fieldContainer}>
                  <Text style={styles.label}>One-Time Password</Text>
                  <TextInput
                    keyboardType="number-pad"
                    style={styles.input}
                    placeholder="••••••"
                    placeholderTextColor="#9ca3af"
                    maxLength={6}
                    onBlur={field.onBlur}
                    onChangeText={(text) => field.onChange(text.replace(/\D/g, ''))}
                    value={field.value}
                  />
                  {errors.token ? <Text style={styles.error}>{errors.token.message}</Text> : null}
                </View>
              )}
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              activeOpacity={0.85}
              onPress={loading ? undefined : verifyOtp}
              accessibilityLabel="Verify & Continue"
              accessibilityHint="Verify the OTP and continue to the next step"
            >
              <Text style={styles.buttonText}>
                {isSupabaseConfigured ? (loading ? 'Verifying…' : 'Verify & Continue') : 'Setup Required'}
              </Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.timerText}>
                Didn’t get the code?
              </Text>
              <TouchableOpacity
                disabled={timer > 0 || resending || !isSupabaseConfigured}
                onPress={resendOtp}
                accessibilityLabel="Resend OTP"
                accessibilityHint="Resend the OTP to your phone number"
              >
                <Text
                  style={[
                    styles.resendText,
                    (timer > 0 || resending || !isSupabaseConfigured) && styles.resendDisabled
                  ]}
                >
                  {isSupabaseConfigured
                    ? timer > 0
                      ? `Resend in ${timer}s`
                      : resending
                        ? 'Resending…'
                        : 'Resend OTP'
                    : 'Setup Required'}
                </Text>
              </TouchableOpacity>
            </View>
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
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 20,
    letterSpacing: 12,
    textAlign: 'center',
    backgroundColor: '#f9fafb',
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
    opacity: 0.6
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600'
  },
  footer: {
    marginTop: 22,
    alignItems: 'center'
  },
  timerText: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 6
  },
  resendText: {
    fontWeight: '600',
    color: '#2563eb',
    fontSize: 14
  },
  resendDisabled: {
    color: '#9aa5b1'
  }
});
