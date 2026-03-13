import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../components/ui/Button';
import { useProfileStore, ProfileDetails } from '../store/profileStore';
import { RootStackParamList } from '../navigation/AppNavigator';

const fieldOrder: Array<keyof ProfileDetails> = ['fullName', 'phone', 'email', 'dob', 'anniversary', 'gender'];

const fieldMeta: Record<keyof ProfileDetails, { label: string; placeholder: string; keyboard?: 'default' | 'phone-pad' | 'email-address' }> = {
  fullName: { label: 'Full name', placeholder: 'Enter your full name' },
  phone: { label: 'Mobile number', placeholder: 'Enter mobile number', keyboard: 'phone-pad' },
  email: { label: 'Email address', placeholder: 'Enter email address', keyboard: 'email-address' },
  dob: { label: 'Date of birth', placeholder: 'DD/MM/YYYY' },
  anniversary: { label: 'Anniversary', placeholder: 'DD/MM/YYYY' },
  gender: { label: 'Gender', placeholder: 'How do you identify?' },
};

type PersonalInfoNavProp = StackNavigationProp<RootStackParamList, 'PersonalInfo'>;

const PersonalInfoScreen = () => {
  const navigation = useNavigation<PersonalInfoNavProp>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);

  const [formData, setFormData] = useState<ProfileDetails>(profile);
  const [saving, setSaving] = useState(false);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  const completionPercent = useMemo(() => {
    const filled = fieldOrder.reduce((count, key) => (profile[key]?.trim() ? count + 1 : count), 0);
    return Math.round((filled / fieldOrder.length) * 100);
  }, [profile]);

  const handleChange = (field: keyof ProfileDetails, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      updateProfile(formData);
      Alert.alert('Profile updated', 'Your details have been saved.', [
        {
          text: 'Done',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Unable to save', error?.message ?? 'Please try again later.');
    } finally {
      setSaving(false);
    }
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
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: 20,
        }}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            activeOpacity={0.85}
          >
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.backButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: '#FFFFFF' }]}>Personal information</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.summaryCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.summaryCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            <Text style={[styles.summaryTitle, { color: '#FFFFFF' }]}>Almost there</Text>
            <Text style={[styles.summarySubtitle, { color: 'rgba(255, 255, 255, 0.5)' }]}>Your profile is {completionPercent}% complete.</Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.formCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
            {fieldOrder.map((field, index) => {
              const meta = fieldMeta[field];
              return (
                <View key={field} style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: 'rgba(255, 255, 255, 0.5)' }]}>{meta.label}</Text>
                  <View style={styles.inputWrapper}>
                    <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                    <View style={[styles.inputWrapperContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                      <TextInput
                        ref={(ref) => {
                          inputRefs.current[index] = ref;
                        }}
                        value={formData[field]}
                        onChangeText={(value) => handleChange(field, value)}
                        placeholder={meta.placeholder}
                        placeholderTextColor="rgba(255, 255, 255, 0.4)"
                        style={[styles.inputField, { color: '#FFFFFF' }]}
                        keyboardType={meta.keyboard ?? 'default'}
                        autoCapitalize={field === 'email' ? 'none' : 'words'}
                        returnKeyType={index === fieldOrder.length - 1 ? 'done' : 'next'}
                        onSubmitEditing={() => {
                          const next = inputRefs.current[index + 1];
                          next?.focus();
                        }}
                      />
                    </View>
                  </View>
                </View>
              );
            })}

            <Button
              label={saving ? 'Saving…' : 'Save and go back'}
              onPress={handleSubmit}
              loading={saving}
              style={{ marginTop: 24 }}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButtonContent: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  summaryCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  summaryCardContent: {
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderRadius: 24,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  summarySubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  formCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  formCardContent: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderRadius: 24,
  },
  inputGroup: {
    marginTop: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputWrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputWrapperContent: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  inputField: {
    fontSize: 16,
    paddingVertical: 14,
  },
});

export default PersonalInfoScreen;
