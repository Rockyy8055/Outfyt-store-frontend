import React, { useEffect, useMemo, useState } from 'react';
import { Image, SafeAreaView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { useTheme } from '../theme/ThemeProvider';
import { lightTheme, darkTheme } from '../theme';
import { Text } from '../components/ui/Text';
import { Button } from '../components/ui/Button';
import { OutFytLogo } from '../assets';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useAuthStore } from '../store/authStore';

type ThemeSelectionNavigation = StackNavigationProp<RootStackParamList, 'ThemeSelection'>;

const variants = {
  light: lightTheme,
  dark: darkTheme,
} as const;

const ThemeSelectionScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<ThemeSelectionNavigation>();
  const { session } = useAuthStore();
  const [selection, setSelection] = useState<'light' | 'dark' | null>(theme.preference);
  const [submitting, setSubmitting] = useState(false);

  const gradientBase = useMemo(() => theme.gradients.background, [theme.gradients.background]);

  useEffect(() => {
    if (theme.isPreferenceSet && session) {
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    }
  }, [theme.isPreferenceSet, session, navigation]);

  const handleContinue = async () => {
    if (!selection || submitting) return;
    setSubmitting(true);
    await theme.setPreference(selection);
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    setSubmitting(false);
  };

  return (
    <LinearGradient
      colors={gradientBase.colors}
      locations={gradientBase.locations}
      start={gradientBase.start}
      end={gradientBase.end}
      style={styles.gradientSurface}
    >
      <SafeAreaView style={[styles.container, { paddingHorizontal: theme.spacing.xl }]}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        <View style={styles.header}>
          <Image source={OutFytLogo} style={styles.logo} resizeMode="contain" />
          <Text variant="headline" style={[styles.title, { marginTop: theme.spacing.lg }]}>
            Choose your experience
          </Text>
          <Text variant="body" muted style={[styles.subtitle, { marginTop: theme.spacing.sm }]}> 
            Pick the OutFyt look that feels right for you.
          </Text>
        </View>

        <View style={[styles.optionsRow, { marginTop: theme.spacing.triple }]}> 
          {(['light', 'dark'] as const).map((mode) => {
            const isActive = selection === mode;
            const previewTheme = variants[mode];
            const cardBorder = isActive ? theme.colors.accent : theme.colors.border;

            return (
              <TouchableOpacity
                key={mode}
                activeOpacity={0.9}
                onPress={() => setSelection(mode)}
                style={[styles.card, { borderColor: cardBorder, borderRadius: theme.radii.xl }]}
              >
                <LinearGradient
                  colors={previewTheme.gradients.background.colors}
                  locations={previewTheme.gradients.background.locations}
                  start={previewTheme.gradients.background.start}
                  end={previewTheme.gradients.background.end}
                  style={styles.cardPreview}
                >
                  <LinearGradient
                    colors={previewTheme.gradients.hero.colors}
                    locations={previewTheme.gradients.hero.locations}
                    start={previewTheme.gradients.hero.start}
                    end={previewTheme.gradients.hero.end}
                    style={[styles.previewHero, { borderRadius: theme.radii.lg }]}
                  >
                    <Text variant="body" style={styles.previewHeadline}>
                      {mode === 'light' ? 'Daybreak' : 'Dusk'}
                    </Text>
                    <Text variant="bodySm" muted style={styles.previewSubhead}>
                      Seamless shopping
                    </Text>
                  </LinearGradient>
                  <View style={[styles.previewButton, { borderRadius: theme.radii.xl }]}> 
                    <Text variant="body" style={styles.previewButtonLabel}>
                      Continue
                    </Text>
                  </View>
                  <Text variant="bodySm" muted style={styles.previewFooter}>
                    Designed for OutFyt
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button
          label="Continue"
          onPress={handleContinue}
          disabled={!selection}
          loading={submitting}
          style={{ marginTop: theme.spacing.triple }}
        />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientSurface: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
  },
  logo: {
    width: 148,
    height: 124,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
    marginHorizontal: 8,
  },
  cardPreview: {
    height: 220,
    padding: 20,
    justifyContent: 'space-between',
  },
  previewHero: {
    padding: 14,
  },
  previewHeadline: {
    color: '#111111',
    fontWeight: '700',
  },
  previewSubhead: {
    marginTop: 6,
  },
  previewButton: {
    marginTop: 18,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#111111',
    backgroundColor: '#FFE19A',
  },
  previewButtonLabel: {
    color: '#111111',
    fontWeight: '700',
  },
  previewFooter: {
    marginTop: 16,
  },
});

export default ThemeSelectionScreen;
