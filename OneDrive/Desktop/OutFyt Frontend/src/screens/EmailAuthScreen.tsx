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
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RootStackParamList } from '../navigation/AppNavigator';
import { OutFytLogo } from '../assets';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Text';

type EmailAuthNavigationProp = StackNavigationProp<RootStackParamList, 'EmailAuth'>;

const EmailAuthScreen: React.FC = () => {
  const navigation = useNavigation<EmailAuthNavigationProp>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { signInWithEmailOtp, loading } = useAuthStore();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const inputRef = useRef<TextInput>(null);

  const handleContinue = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError('Enter a valid email address');
      return;
    }

    try {
      setError(undefined);
      await signInWithEmailOtp(trimmed);
      navigation.navigate('OTPVerification', { identifier: trimmed, channel: 'email' });
    } catch (err: any) {
      setError(err.message || 'Unable to send OTP • Try again');
    }
  };

  return (
    <LinearGradient
      colors={theme.gradients.background.colors}
      locations={theme.gradients.background.locations}
      start={theme.gradients.background.start}
      end={theme.gradients.background.end}
      style={styles.screen}
    >
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <SafeAreaView style={[styles.safeArea, { paddingTop: insets.top + theme.spacing.xl, paddingBottom: theme.spacing.lg }]}> 
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <View style={{ paddingHorizontal: theme.spacing.xl }}>
            <LinearGradient
              colors={theme.gradients.hero.colors}
              locations={theme.gradients.hero.locations}
              start={theme.gradients.hero.start}
              end={theme.gradients.hero.end}
              style={[styles.heroBanner, { borderRadius: theme.radii.xl }]}
            >
              <Image source={OutFytLogo} style={styles.logo} resizeMode="contain" />
            </LinearGradient>
            <View style={{ marginTop: theme.spacing.xl }}>
              <Text variant="headline">Use your email</Text>
              <Text variant="body" muted style={{ marginTop: theme.spacing.sm }}>
                We will send a secure sign-in code to your inbox.
              </Text>
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <Text variant="label">Email address</Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    borderColor: theme.components.input.border,
                    backgroundColor: theme.components.input.background,
                    borderRadius: theme.radii.xl,
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.sm,
                  },
                ]}
              >
                <TextInput
                  ref={inputRef}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  value={email}
                  onChangeText={(value) => {
                    setError(undefined);
                    setEmail(value);
                  }}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.components.input.placeholder}
                  style={[styles.emailField, { color: theme.components.input.text }]}
                />
              </View>
              {error ? (
                <Text variant="bodySm" style={{ marginTop: theme.spacing.xs, color: theme.colors.accent }}>
                  {error}
                </Text>
              ) : null}
            </View>

            <View style={{ marginTop: theme.spacing.triple }}>
              <Button label={loading ? 'Sending OTP…' : 'Continue'} onPress={handleContinue} loading={loading} />
            </View>

            <View style={{ alignItems: 'center', marginTop: theme.spacing.lg }}>
              <Text variant="bodySm" muted>
                Prefer your phone number?
              </Text>
              <Text
                variant="body"
                style={{ marginTop: theme.spacing.xs, fontWeight: '600' }}
                onPress={() => navigation.navigate('PhoneAuth')}
              >
                Use phone number instead
              </Text>
            </View>
          </View>

          <View style={[styles.footer, { marginTop: theme.spacing.triple }]}> 
            <Text variant="bodySm" muted style={{ textAlign: 'center' }}>
              We will email a one-time code to sign you in securely.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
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
  inputShell: {
    borderWidth: 1,
    marginTop: 12,
  },
  emailField: {
    fontSize: 16,
  },
  footer: {
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
});

export default EmailAuthScreen;
