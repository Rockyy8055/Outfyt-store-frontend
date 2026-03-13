import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import * as SmsRetriever from 'expo-sms-retriever';
import type { Subscription } from 'expo-sms-retriever';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RootStackParamList } from '../navigation/AppNavigator';
import { OutFytLogo } from '../assets';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/ui/Text';
import { Button } from '../components/ui/Button';

type OTPRouteProp = RouteProp<RootStackParamList, 'OTPVerification'>;
type OTPNavProp = StackNavigationProp<RootStackParamList, 'OTPVerification'>;

const OTP_LENGTH = 6;
const RESEND_DURATION = 30;

const OTPVerificationScreen: React.FC = () => {
  const navigation = useNavigation<OTPNavProp>();
  const route = useRoute<OTPRouteProp>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { verifyOTP, loading, signInWithPhone, signInWithEmailOtp } = useAuthStore();

  const { identifier, channel } = route.params;

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState<string | undefined>();
  const [countdown, setCountdown] = useState(RESEND_DURATION);
  const [resending, setResending] = useState(false);

  const inputsRef = useRef<Array<TextInput | null>>([]);
  const autoSubmitLock = useRef(false);
  const smsListenerRef = useRef<Subscription | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const otpValue = useMemo(() => digits.join(''), [digits]);

  const handleVerify = useCallback(
    async (value?: string) => {
      const token = value ?? otpValue;
      if (token.length !== OTP_LENGTH || loading) return;

      try {
        setError(undefined);
        autoSubmitLock.current = true;
        await verifyOTP({ identifier, channel, token });
        navigation.replace('ThemeSelection');
      } catch (err: any) {
        setError(err.message || 'Invalid code • Try again');
        autoSubmitLock.current = false;
      }
    },
    [verifyOTP, identifier, channel, navigation, otpValue, loading]
  );

  useEffect(() => {
    if (otpValue.length === OTP_LENGTH && !autoSubmitLock.current && !loading) {
      handleVerify(otpValue);
    }
    if (otpValue.length < OTP_LENGTH) {
      autoSubmitLock.current = false;
    }
  }, [otpValue, handleVerify, loading]);

  const handleChangeDigit = (value: string, index: number) => {
    const numeric = value.replace(/\D/g, '').slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = numeric;
    setDigits(nextDigits);
    setError(undefined);

    if (numeric && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (event: any, index: number) => {
    if (event.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const nextDigits = [...digits];
      nextDigits[index - 1] = '';
      setDigits(nextDigits);
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    try {
      if (channel === 'phone') {
        await signInWithPhone(identifier);
      } else {
        await signInWithEmailOtp(identifier);
      }
      setCountdown(RESEND_DURATION);
    } catch (err: any) {
      setError(err.message || 'Unable to resend OTP');
    } finally {
      setResending(false);
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'android' || channel !== 'phone') {
      return;
    }

    const initializeSmsRetriever = async () => {
      try {
        await SmsRetriever.start();
        smsListenerRef.current?.remove();
        smsListenerRef.current = SmsRetriever.addListener(({ otp, message }) => {
          const code = otp && otp.length === OTP_LENGTH ? otp : message.match(/\b(\d{6})\b/)?.[1];
          if (!code) {
            return;
          }

          const nextDigits = Array.from({ length: OTP_LENGTH }, (_, index) => code[index] ?? '');
          setDigits(nextDigits);
          handleVerify(code);
        });
      } catch (smsError) {
        console.warn('SMS Retriever unavailable', smsError);
      }
    };

    initializeSmsRetriever();

    return () => {
      smsListenerRef.current?.remove();
      smsListenerRef.current = null;
      SmsRetriever.removeListener();
      SmsRetriever.stop().catch(() => undefined);
    };
  }, [channel, handleVerify]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.surfaces.background }]}> 
      <StatusBar
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <SafeAreaView style={[styles.safeArea, { paddingTop: insets.top + theme.spacing.xl, paddingBottom: theme.spacing.lg }]}> 
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <View style={{ paddingHorizontal: theme.spacing.xl }}>
            <View
              style={[
                styles.heroBanner,
                {
                  borderRadius: theme.radii.xl,
                  backgroundColor: theme.components.card.background,
                  borderColor: theme.components.card.border,
                },
              ]}
            >
              <Image source={OutFytLogo} style={styles.logo} resizeMode="contain" />
            </View>
            <View style={{ marginTop: theme.spacing.xl, alignItems: 'center' }}>
              <Text variant="headline">Enter the OTP</Text>
              <Text variant="body" muted style={{ marginTop: theme.spacing.sm, textAlign: 'center' }}>
                We sent a code to {channel === 'phone' ? 'your phone number' : 'your email'}
                {'\n'}
                <Text variant="body" style={{ fontWeight: '600' }}>{identifier}</Text>
              </Text>
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <View style={[styles.otpRow, { columnGap: theme.spacing.sm }]}>
                {digits.map((digit, index) => (
                  <View
                    key={index}
                    style={[
                      styles.otpBox,
                      {
                        borderRadius: theme.radii.lg,
                        borderColor: theme.components.input.border,
                        backgroundColor: theme.components.input.background,
                      },
                    ]}
                  >
                    <TextInput
                      ref={(ref) => {
                        inputsRef.current[index] = ref;
                      }}
                      style={[styles.otpDigit, { color: theme.components.input.text }]}
                      keyboardType="number-pad"
                      maxLength={1}
                      onChangeText={(value) => handleChangeDigit(value, index)}
                      onKeyPress={(event) => handleKeyPress(event, index)}
                      value={digit}
                      autoFocus={index === 0}
                      textContentType="oneTimeCode"
                      autoComplete="sms-otp"
                    />
                  </View>
                ))}
              </View>
              {error ? (
                <Text variant="bodySm" style={{ marginTop: theme.spacing.sm, textAlign: 'center', color: theme.colors.accent }}>
                  {error}
                </Text>
              ) : null}
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <Button
                label={loading ? 'Verifying…' : 'Verify'}
                onPress={() => handleVerify()}
                loading={loading}
                disabled={otpValue.length !== OTP_LENGTH}
              />
            </View>

            <View style={{ alignItems: 'center', marginTop: theme.spacing.lg }}>
              <Text variant="bodySm" muted>
                Didn’t receive the OTP?
              </Text>
              <Text
                variant="body"
                style={{
                  marginTop: theme.spacing.xs,
                  fontWeight: '600',
                  color:
                    countdown > 0 || resending ? theme.colors.text.muted : theme.colors.accent,
                }}
                onPress={handleResend}
              >
                {resending ? 'Sending…' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
              </Text>
            </View>
          </View>

          <View style={[styles.footer, { marginTop: theme.spacing.triple }]}> 
            <Text variant="bodySm" muted style={{ textAlign: 'center' }}>
              Having trouble? Contact support@outfyt.com
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
    justifyContent: 'space-between',
  },
  heroBanner: {
    width: '100%',
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 160,
    height: 120,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  otpBox: {
    width: 52,
    height: 60,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpDigit: {
    fontSize: 20,
    textAlign: 'center',
    width: '100%',
  },
  footer: {
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
});

export default OTPVerificationScreen;