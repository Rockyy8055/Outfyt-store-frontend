import React, { useRef, useState } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RootStackParamList } from '../navigation/AppNavigator';
import { OutFytLogo } from '../assets';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Text';

type PhoneAuthNavigationProp = StackNavigationProp<RootStackParamList, 'PhoneAuth'>;

const DEFAULT_COUNTRY_CODE = '+91';

const PhoneAuthScreen: React.FC = () => {
  const navigation = useNavigation<PhoneAuthNavigationProp>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { signInWithPhone, loading, setPhone } = useAuthStore();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState<string | undefined>();
  const inputRef = useRef<TextInput>(null);

  const handleContinue = async () => {
    const numeric = phoneNumber.replace(/\D/g, '');
    if (numeric.length !== 10) {
      setError('Enter a valid 10-digit phone number');
      return;
    }

    const formatted = `${DEFAULT_COUNTRY_CODE}${numeric}`;

    try {
      setError(undefined);
      setPhone(formatted);
      await signInWithPhone(formatted);
      navigation.navigate('OTPVerification', { identifier: formatted, channel: 'phone' });
    } catch (err: any) {
      setError(err.message || 'Unable to send OTP • Try again');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.surfaces.background }]}> 
      <StatusBar
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <SafeAreaView
        style={[styles.safeArea, { paddingTop: insets.top + theme.spacing.xl, paddingBottom: theme.spacing.lg }]}
      >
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
            <View style={{ marginTop: theme.spacing.xl }}>
              <Text variant="headline">Log in or sign up</Text>
              <Text variant="body" muted style={{ marginTop: theme.spacing.sm }}>
                Enter your mobile number to continue with OutFyt.
              </Text>
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <Text variant="label">Phone number</Text>
              <View
                style={[
                  styles.inputRow,
                  {
                    borderRadius: theme.radii.xl,
                    borderColor: theme.components.input.border,
                    backgroundColor: theme.components.input.background,
                    paddingHorizontal: theme.spacing.sm,
                    paddingVertical: theme.spacing.xs,
                  },
                ]}
              >
                <View
                  style={[
                    styles.codePill,
                    {
                      borderRadius: theme.radii.lg,
                      borderColor: theme.components.pill.border,
                      backgroundColor: theme.components.pill.background,
                    },
                  ]}
                >
                  <Text variant="body" style={styles.codeText}>
                    {DEFAULT_COUNTRY_CODE}
                  </Text>
                </View>
                <TextInput
                  ref={inputRef}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  value={phoneNumber}
                  maxLength={10}
                  onChangeText={(value) => {
                    setError(undefined);
                    setPhoneNumber(value.replace(/\D/g, ''));
                  }}
                  placeholder="Enter mobile number"
                  placeholderTextColor={theme.components.input.placeholder}
                  style={[styles.numberField, { color: theme.components.input.text }]}
                />
              </View>
              {error ? (
                <Text variant="bodySm" style={{ marginTop: theme.spacing.xs, color: theme.colors.accent }}>
                  {error}
                </Text>
              ) : null}
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <Button
                label={loading ? 'Sending OTP…' : 'Continue'}
                onPress={handleContinue}
                loading={loading}
              />
            </View>

            <View style={{ alignItems: 'center', marginTop: theme.spacing.lg }}>
              <Text variant="bodySm" muted>
                Prefer email?
              </Text>
              <Text
                variant="body"
                style={{ marginTop: theme.spacing.xs, fontWeight: '600', color: theme.colors.accent }}
                onPress={() => navigation.navigate('EmailAuth')}
              >
                Use email instead
              </Text>
            </View>
          </View>

          <View style={[styles.footer, { marginTop: theme.spacing.triple }]}>
            <Text variant="bodySm" muted style={{ textAlign: 'center' }}>
              By continuing, you agree to our
              {' '}
              <Text variant="bodySm" style={{ fontWeight: '600' }}>Terms</Text>
              {' '}and{' '}
              <Text variant="bodySm" style={{ fontWeight: '600' }}>Privacy Policy</Text>.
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
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 12,
  },
  codePill: {
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  codeText: {
    fontWeight: '600',
  },
  numberField: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 12,
  },
  footer: {
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
});

export default PhoneAuthScreen;
