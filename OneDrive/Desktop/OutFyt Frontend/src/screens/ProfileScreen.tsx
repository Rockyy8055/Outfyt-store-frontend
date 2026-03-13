import React, { useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useAuthStore } from '../store/authStore';
import { useProfileStore, ProfileDetails } from '../store/profileStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme/ThemeProvider';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList>;

const fieldOrder: Array<keyof ProfileDetails> = [
  'fullName',
  'phone',
  'email',
  'dob',
  'anniversary',
  'gender',
];

const ProfileScreen = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();

  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { user, session, signOut } = useAuthStore();

  const profile = useProfileStore((state) => state.profile);
  const isLoading = useProfileStore((state) => state.isLoading);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);

  // Fetch profile from Supabase when screen loads
  useEffect(() => {
    if (user?.id) {
      fetchProfile(user.id);
    }
  }, [user?.id, fetchProfile]);

  const fieldsCompleted = useMemo(
    () => fieldOrder.reduce((count, key) => (profile[key]?.trim() ? count + 1 : count), 0),
    [profile]
  );

  const completionPercent = Math.round((fieldsCompleted / fieldOrder.length) * 100);

  const initials = useMemo(() => {
    const seed = profile.fullName.trim();
    if (!seed) return '?';
    return seed
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((token) => token[0].toUpperCase())
      .join('');
  }, [profile.fullName]);

  const displayName = profile.fullName.trim() || 'Add your name';
  const displayEmail = profile.email.trim() || 'Add your email';
  const displayPhone = profile.phone.trim() || 'Add your phone';
  const displayAddress = profile.address?.trim() || null;

  const handleAppearanceSelect = (mode: 'light' | 'dark') => {
    theme.setPreference(mode);
  };

  const navigateToOrders = () => {
    const parentNav = navigation.getParent();
    if (parentNav) {
      parentNav.navigate('Orders');
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Splash' }] });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.triple,
          paddingHorizontal: theme.spacing.lg,
        }}
      >
        <View style={styles.sectionSpacing}>
          <Text style={[styles.screenTitle, { color: theme.colors.text.primary }]}>Your Profile</Text>
          <Text style={[styles.screenSubtitle, { color: theme.colors.text.muted }]}>Complete your details to personalise OutFyt.</Text>
        </View>

        <View style={styles.heroCard}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.heroCardContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <View style={styles.heroAvatar}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <Text style={[styles.heroAvatarLabel, { color: '#FFFFFF' }]}>{initials}</Text>
            </View>
            <View style={styles.heroContent}>
              <Text style={[styles.heroName, { color: '#FFFFFF' }]}>{displayName}</Text>
              <Text style={[styles.heroDetail, { color: 'rgba(255, 255, 255, 0.6)' }]}>{displayPhone}</Text>
              <Text style={[styles.heroDetail, { color: 'rgba(255, 255, 255, 0.6)' }]}>{displayEmail}</Text>
              {displayAddress && (
                <Text style={[styles.heroDetail, { color: 'rgba(255, 255, 255, 0.6)' }]} numberOfLines={1}>{displayAddress}</Text>
              )}
            </View>
            {isLoading ? (
              <ActivityIndicator size="small" color="#60A5FA" style={styles.loadingIndicator} />
            ) : (
              <TouchableOpacity
                style={styles.editChip}
                onPress={() => navigation.navigate('PersonalInfo')}
                activeOpacity={0.85}
              >
                <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                <View style={[styles.editChipContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                  <Ionicons name="create-outline" size={16} color="#60A5FA" />
                  <Text style={[styles.editChipLabel, { color: '#60A5FA' }]}>Edit</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.metricCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={[styles.metricLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Profile completeness</Text>
              <Text style={[styles.metricValue, { color: '#60A5FA' }]}>{completionPercent}%</Text>
            </View>
          </View>
          <View style={styles.metricCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.metricCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={[styles.metricLabel, { color: 'rgba(255, 255, 255, 0.6)' }]}>Details missing</Text>
              <Text style={[styles.metricValue, { color: '#FFFFFF' }]}>{fieldOrder.length - fieldsCompleted}</Text>
            </View>
          </View>
        </View>

        <View style={styles.quickLinksCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.quickLinksCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <Text style={[styles.quickLinksTitle, { color: '#FFFFFF' }]}>Account shortcuts</Text>
            <TouchableOpacity style={styles.quickLinkRow} activeOpacity={0.85} onPress={navigateToOrders}>
              <Ionicons name="receipt-outline" size={20} color="rgba(255, 255, 255, 0.6)" />
              <Text style={[styles.quickLinkLabel, { color: '#FFFFFF' }]}>Your orders</Text>
              <Ionicons name="chevron-forward" size={18} color="rgba(255, 255, 255, 0.6)" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickLinkRow} activeOpacity={0.85} onPress={() => navigation.navigate('LocationSelect')}>
              <Ionicons name="location-outline" size={20} color="rgba(255, 255, 255, 0.6)" />
              <Text style={[styles.quickLinkLabel, { color: '#FFFFFF' }]}>Address book</Text>
              <Ionicons name="chevron-forward" size={18} color="rgba(255, 255, 255, 0.6)" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.appearanceCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.appearanceCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <View style={styles.appearanceHeader}>
              <View style={styles.appearanceTitleBlock}>
                <Text style={[styles.appearanceTitle, { color: '#FFFFFF' }]}>Appearance</Text>
                <Text style={[styles.appearanceSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]}>Switch themes anytime to match your vibe.</Text>
              </View>
              <View style={styles.appearanceBadge}>
                <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                <Text style={[styles.appearanceBadgeText, { color: 'rgba(255, 255, 255, 0.6)' }]}>{theme.mode === 'dark' ? 'Dark mode' : 'Light mode'}</Text>
              </View>
            </View>
            <View style={styles.appearanceOptionsRow}>
              <TouchableOpacity
                style={[styles.appearanceOption, theme.mode === 'light' && styles.appearanceOptionActive]}
                activeOpacity={0.85}
                onPress={() => handleAppearanceSelect('light')}
              >
                <BlurView intensity={theme.mode === 'light' ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
                <Text style={[styles.appearanceOptionLabel, theme.mode === 'light' && styles.appearanceOptionLabelActive]}>Light mode</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.appearanceOption, theme.mode === 'dark' && styles.appearanceOptionActive]}
                activeOpacity={0.85}
                onPress={() => handleAppearanceSelect('dark')}
              >
                <BlurView intensity={theme.mode === 'dark' ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
                <Text style={[styles.appearanceOptionLabel, theme.mode === 'dark' && styles.appearanceOptionLabelActive]}>Dark mode</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.appearanceHelper} activeOpacity={0.85} onPress={() => navigation.navigate('ThemeSelection')}>
              <Text style={[styles.appearanceHelperLabel, { color: '#60A5FA' }]}>Explore detailed theme preview</Text>
              <Ionicons name="chevron-forward" size={16} color="#60A5FA" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.signOutBlock} onPress={handleSignOut} activeOpacity={0.85}>
          <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.signOutContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="log-out-outline" size={20} color="#60A5FA" />
            <Text style={[styles.signOutLabel, { color: '#60A5FA' }]}>Sign out of OutFyt</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  sectionSpacing: {
    marginBottom: 24,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  screenSubtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 20,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 24,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroCardContent: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
  },
  heroAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroAvatarLabel: {
    fontSize: 24,
    fontWeight: '700',
  },
  heroContent: {
    flex: 1,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '700',
  },
  heroDetail: {
    fontSize: 14,
    marginTop: 4,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  editChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  editChipLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },
  loadingIndicator: {
    marginLeft: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 24,
  },
  metricCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  metricCardContent: {
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 20,
  },
  metricLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 8,
  },
  quickLinksCard: {
    marginTop: 28,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quickLinksCardContent: {
    paddingVertical: 16,
    borderWidth: 1,
    borderRadius: 24,
  },
  quickLinksTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  quickLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 16,
  },
  quickLinkLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  quickLinkValue: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  appearanceCard: {
    marginTop: 28,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  appearanceCardContent: {
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderRadius: 24,
  },
  appearanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appearanceTitleBlock: {
    flex: 1,
    paddingRight: 12,
  },
  appearanceTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  appearanceSubtitle: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
  },
  appearanceBadge: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  appearanceBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  appearanceOptionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  appearanceOption: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appearanceOptionActive: {
    borderColor: '#60A5FA',
    backgroundColor: 'rgba(96, 165, 250, 0.12)',
  },
  appearanceOptionLabel: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  appearanceOptionLabelActive: {
    color: '#60A5FA',
  },
  appearanceHelper: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  appearanceHelperLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  signOutBlock: {
    marginTop: 32,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  signOutContent: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
  },
  signOutLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ProfileScreen;