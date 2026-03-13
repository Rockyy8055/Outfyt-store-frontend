import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { DELIVERY_OPTIONS, STORE_CATEGORIES } from '../../src/constants/store';
import { useStoreProfile } from '../../src/hooks/use-store-profile';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/providers/auth-provider';
import { useStoreOnboarding } from '../../src/store/onboarding';
import { DeliveryOption, StoreProfile } from '../../src/types';

const formSchema = z.object({
  storeName: z.string().min(2, 'Store name is required'),
  category: z.enum(['MEN', 'WOMEN', 'KIDS', 'ALL']),
  storeDescription: z.string().max(500, 'Description too long').optional().nullable(),
  delivery_options: z
    .array(z.enum(['TRY_AT_HOME', 'EXPRESS', 'STANDARD']))
    .min(1, 'Select at least one delivery option'),
  status: z.enum(['ACTIVE', 'INACTIVE'])
});

type FormValues = z.infer<typeof formSchema>;

type DeliveryChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

type CategoryChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function Chip({ label, active, onPress }: DeliveryChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
    >
      <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextInactive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function CategoryChip({ label, active, onPress }: CategoryChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.categoryChip, active ? styles.categoryChipActive : null]}
    >
      <Text style={[styles.categoryChipText, active ? styles.categoryChipTextActive : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function StoreSetupScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { location, setLocation, reset: resetLocation } = useStoreOnboarding();

  const {
    data: store,
    isLoading: storeLoading,
    refetch: refetchStore
  } = useStoreProfile({ enabled: Boolean(user?.id), refetchOnMount: true });

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      storeName: '',
      category: 'ALL',
      storeDescription: '',
      delivery_options: ['STANDARD'],
      status: 'INACTIVE'
    }
  });

  const selectedStatus = watch('status');

  useEffect(() => {
    if (store) {
      reset({
        storeName: store.store_name ?? '',
        category: (store.category as FormValues['category']) ?? 'ALL',
        storeDescription: store.store_description ?? '',
        delivery_options:
          Array.isArray(store.delivery_options) && (store.delivery_options as DeliveryOption[])?.length
            ? (store.delivery_options as DeliveryOption[])
            : ['STANDARD'],
        status: (store.status as FormValues['status']) ?? 'INACTIVE'
      });

      if (store.latitude && store.longitude) {
        setLocation({
          latitude: store.latitude,
          longitude: store.longitude,
          addressLine1: store.address_line1 ?? '',
          addressLine2: store.address_line2,
          city: store.city,
          state: store.state,
          postalCode: store.postal_code,
          country: store.country
        });
      }
    }
  }, [store, reset, setLocation]);

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (!location?.latitude || !location?.longitude) {
        throw new Error('Store location is required.');
      }

      const trimmedStoreName = values.storeName.trim();
      const trimmedCity = location.city?.trim() ?? '';

      if (!trimmedStoreName || !values.category || !trimmedCity || !location.latitude || !location.longitude) {
        throw new Error('Missing required store fields');
      }

      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        throw authError;
      }

      const authUser = authData.user;

      if (!authUser) {
        throw new Error('User not authenticated');
      }

      const payload = {
        owner_id: authUser.id,
        store_name: trimmedStoreName,
        store_description: values.storeDescription?.trim() || null,
        category: values.category,
        address_line1: location.addressLine1 ?? null,
        address_line2: location.addressLine2 ?? null,
        city: trimmedCity,
        state: location.state ?? null,
        postal_code: location.postalCode ?? null,
        country: location.country ?? null,
        latitude: Number(location.latitude),
        longitude: Number(location.longitude)
      };

      const { data, error } = await supabase
        .from('stores')
        .upsert(payload, { onConflict: 'owner_id' })
        .select()
        .single();

      if (error) {
        console.error('Store insert failed:', error);
        throw error;
      }

      console.log('Store created:', data);

      return data as StoreProfile;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['store-profile', user?.id] });
      await refetchStore();
      resetLocation();
      router.replace('/(store)/dashboard');
    }
  });

  const onSelectLocation = () => {
    router.push('/(onboarding)/location-picker');
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync(values);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Failed to save store profile.';
      Alert.alert('Store setup failed', message);
    }
  });

  const activeLocation = useMemo(() => location, [location]);

  const isSubmitting = mutation.isPending;

  if (!user) {
    return null;
  }

  if (storeLoading && !store) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.select({ ios: 'padding', android: undefined })}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Complete your store profile</Text>
        <Text style={styles.subheading}>
          Provide accurate store details so customers can discover you in the Outfyt app.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Store details</Text>

          <Text style={styles.label}>Store name</Text>
          <Controller
            control={control}
            name="storeName"
            render={({ field }) => (
              <TextInput
                style={[styles.input, errors.storeName && styles.inputError]}
                placeholder="Outfyt Boutique"
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                value={field.value}
              />
            )}
          />
          {errors.storeName ? <Text style={styles.error}>{errors.storeName.message}</Text> : null}

          <Text style={[styles.label, styles.topSpacing]}>Category</Text>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <View style={styles.chipsRow}>
                {STORE_CATEGORIES.map((category) => (
                  <CategoryChip
                    key={category.value}
                    label={category.label}
                    active={field.value === category.value}
                    onPress={() => field.onChange(category.value)}
                  />
                ))}
              </View>
            )}
          />

          <Text style={[styles.label, styles.topSpacing]}>Description</Text>
          <Controller
            control={control}
            name="storeDescription"
            render={({ field }) => (
              <TextInput
                style={[styles.input, styles.multilineInput]}
                placeholder="Tell customers about your store, collection highlights, and services."
                multiline
                numberOfLines={4}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                value={field.value ?? ''}
                textAlignVertical="top"
              />
            )}
          />
          {errors.storeDescription ? (
            <Text style={styles.error}>{errors.storeDescription.message}</Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <Text style={styles.helperText}>
            Your store must have a precise location to appear for customers within 30 km.
          </Text>

          <TouchableOpacity style={styles.locationCard} onPress={onSelectLocation}>
            {activeLocation ? (
              <>
                <Text style={styles.locationTitle}>{activeLocation.addressLine1}</Text>
                {activeLocation.addressLine2 ? (
                  <Text style={styles.locationSubtitle}>{activeLocation.addressLine2}</Text>
                ) : null}
                <Text style={styles.locationMeta}>
                  {[activeLocation.city, activeLocation.state, activeLocation.country]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </>
            ) : (
              <Text style={styles.locationPlaceholder}>Select store location</Text>
            )}
          </TouchableOpacity>

          {!activeLocation ? (
            <Text style={styles.error}>Location is required for store activation.</Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery options</Text>
          <Controller
            control={control}
            name="delivery_options"
            render={({ field }) => (
              <View style={styles.chipsRowWrap}>
                {DELIVERY_OPTIONS.map((option) => {
                  const isSelected = field.value.includes(option.value as DeliveryOption);
                  return (
                    <Chip
                      key={option.value}
                      label={option.label}
                      active={isSelected}
                      onPress={() => {
                        if (isSelected) {
                          const next = field.value.filter((val) => val !== option.value);
                          field.onChange(next);
                        } else {
                          field.onChange([...field.value, option.value]);
                        }
                      }}
                    />
                  );
                })}
              </View>
            )}
          />
          {errors.delivery_options ? (
            <Text style={styles.error}>{errors.delivery_options.message}</Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.statusRow}>
            <View style={styles.statusTextContainer}>
              <Text style={styles.sectionTitle}>Store status</Text>
              <Text style={styles.helperText}>
                Activate your store once all details are complete and location is accurate.
              </Text>
            </View>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Switch
                  value={field.value === 'ACTIVE'}
                  onValueChange={(value) => field.onChange(value ? 'ACTIVE' : 'INACTIVE')}
                  disabled={!activeLocation}
                />
              )}
            />
          </View>
          {!activeLocation && selectedStatus === 'ACTIVE' ? (
            <Text style={styles.error}>Set your store location before activating.</Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
          onPress={isSubmitting ? undefined : onSubmit}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>
            {isSubmitting ? 'Saving…' : 'Save store profile'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={async () => {
            await supabase.auth.signOut();
            resetLocation();
            router.replace('/(auth)/login');
          }}
        >
          <Text style={styles.secondaryButtonText}>Sign out</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 48
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    marginTop: 32,
    marginBottom: 8,
    color: '#1a1f36'
  },
  subheading: {
    fontSize: 15,
    color: '#4c5c77',
    marginBottom: 24
  },
  section: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    backgroundColor: '#f8f9fb'
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1a1f36'
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1f36',
    marginTop: 16,
    marginBottom: 8
  },
  helperText: {
    fontSize: 13,
    color: '#5c6c88',
    marginTop: 6
  },
  input: {
    borderWidth: 1,
    borderColor: '#d6deeb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff'
  },
  inputError: {
    borderColor: '#d9534f'
  },
  multilineInput: {
    minHeight: 100
  },
  error: {
    marginTop: 6,
    color: '#d9534f',
    fontSize: 13
  },
  topSpacing: {
    marginTop: 24
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap'
  },
  chipsRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1
  },
  chipActive: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8'
  },
  chipInactive: {
    backgroundColor: '#ffffff',
    borderColor: '#d6deeb'
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600'
  },
  chipTextActive: {
    color: '#ffffff'
  },
  chipTextInactive: {
    color: '#1a1f36'
  },
  categoryChip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d6deeb'
  },
  categoryChipActive: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8'
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1f36'
  },
  categoryChipTextActive: {
    color: '#ffffff'
  },
  locationCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#d6deeb',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#ffffff'
  },
  locationPlaceholder: {
    fontSize: 15,
    color: '#4c5c77'
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1f36'
  },
  locationSubtitle: {
    fontSize: 14,
    color: '#4c5c77',
    marginTop: 4
  },
  locationMeta: {
    marginTop: 6,
    fontSize: 13,
    color: '#5c6c88'
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  statusTextContainer: {
    flex: 1,
    marginRight: 12
  },
  primaryButton: {
    marginTop: 12,
    backgroundColor: '#1a73e8',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center'
  },
  primaryButtonDisabled: {
    opacity: 0.7
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  secondaryButton: {
    marginTop: 20,
    paddingVertical: 14,
    alignItems: 'center'
  },
  secondaryButtonText: {
    color: '#4c5c77',
    fontSize: 15,
    fontWeight: '600'
  },
  bottomSpacer: {
    height: 64
  }
});
