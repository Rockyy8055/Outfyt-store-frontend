import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  Platform,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { GooglePlacesAutocomplete, GooglePlaceDetail } from 'react-native-google-places-autocomplete';
import * as ExpoLocation from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../src/providers/auth-provider';
import { useStoreProfile } from '../../src/hooks/use-store-profile';
import { formatDateTime } from '../../src/utils/format';
import { STORE_CATEGORIES } from '../../src/constants/store';
import { upsertStoreProfile } from '../../src/services/store-service';
import { env } from '../../src/lib/env';
import { detailToLocation } from '../../src/utils/location';
import type { OnboardingLocation } from '../../src/store/onboarding';

type MapGestureEvent = Parameters<NonNullable<React.ComponentProps<typeof MapView>['onLongPress']>>[0];

const DEFAULT_REGION: Region = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08
};

function toRegion(latitude: number, longitude: number): Region {
  return {
    latitude,
    longitude,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05
  };
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const {
    data: store,
    isLoading
  } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });
  const queryClient = useQueryClient();
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [locationDraft, setLocationDraft] = useState<OnboardingLocation | null>(null);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [formState, setFormState] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: ''
  });
  const [loadingCurrentLocation, setLoadingCurrentLocation] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const apiKey = env.googleMapsApiKey;
  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    if (store?.latitude && store?.longitude) {
      const region = toRegion(store.latitude, store.longitude);
      setRegion(region);
      mapRef.current?.animateToRegion(region, 400);
    } else {
      setRegion(DEFAULT_REGION);
    }
  }, [store?.latitude, store?.longitude]);

  useEffect(() => {
    if (!locationModalVisible) return;

    const nextDraft: OnboardingLocation = {
      latitude: store?.latitude ?? DEFAULT_REGION.latitude,
      longitude: store?.longitude ?? DEFAULT_REGION.longitude,
      addressLine1: store?.address_line1 ?? '',
      addressLine2: store?.address_line2 ?? null,
      city: store?.city ?? null,
      state: store?.state ?? null,
      postalCode: store?.postal_code ?? null,
      country: store?.country ?? null
    };

    setLocationDraft(nextDraft);
    setFormState({
      addressLine1: nextDraft.addressLine1 ?? '',
      addressLine2: nextDraft.addressLine2 ?? '',
      city: nextDraft.city ?? '',
      state: nextDraft.state ?? '',
      postalCode: nextDraft.postalCode ?? '',
      country: nextDraft.country ?? ''
    });
    const focusRegion = toRegion(nextDraft.latitude, nextDraft.longitude);
    setRegion(focusRegion);
    mapRef.current?.animateToRegion(focusRegion, 400);
  }, [store, locationModalVisible]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    const [result] = await ExpoLocation.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    return {
      latitude: lat,
      longitude: lng,
      addressLine1: [result?.name, result?.street].filter(Boolean).join(' ') || 'Dropped pin',
      addressLine2: result?.district ?? result?.subregion ?? null,
      city: result?.city ?? result?.subregion ?? null,
      state: result?.region ?? null,
      postalCode: result?.postalCode ?? null,
      country: result?.country ?? null
    };
  }, []);

  const bootstrapCurrentLocation = useCallback(async () => {
    setLoadingCurrentLocation(true);
    try {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLoadingCurrentLocation(false);
        return;
      }

      const current = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
      const nextLocation = await reverseGeocode(current.coords.latitude, current.coords.longitude);
      setLocationDraft(nextLocation);
      const focusRegion = toRegion(nextLocation.latitude, nextLocation.longitude);
      setRegion(focusRegion);
      mapRef.current?.animateToRegion(focusRegion, 400);
      setFormState({
        addressLine1: nextLocation.addressLine1 ?? '',
        addressLine2: nextLocation.addressLine2 ?? '',
        city: nextLocation.city ?? '',
        state: nextLocation.state ?? '',
        postalCode: nextLocation.postalCode ?? '',
        country: nextLocation.country ?? ''
      });
    } catch (error) {
      console.warn('Failed to get current location', error);
      Alert.alert('Location error', 'Unable to fetch your current location. Try searching instead.');
    } finally {
      setLoadingCurrentLocation(false);
    }
  }, [reverseGeocode]);

  const handlePlaceSelect = useCallback(
    (_data: unknown, details: GooglePlaceDetail | null | undefined) => {
      if (!details) {
        Alert.alert('Location error', 'Unable to fetch place details. Try again.');
        return;
      }
      const nextLocation = detailToLocation(details);
      if (!nextLocation) {
        Alert.alert('Location error', 'Unable to determine this place on the map.');
        return;
      }
      setLocationDraft(nextLocation);
      const focusRegion = toRegion(nextLocation.latitude, nextLocation.longitude);
      setRegion(focusRegion);
      mapRef.current?.animateToRegion(focusRegion, 400);
      setFormState({
        addressLine1: nextLocation.addressLine1 ?? '',
        addressLine2: nextLocation.addressLine2 ?? '',
        city: nextLocation.city ?? '',
        state: nextLocation.state ?? '',
        postalCode: nextLocation.postalCode ?? '',
        country: nextLocation.country ?? ''
      });
    },
    []
  );

  const handleMapPress = useCallback(
    async (event: MapGestureEvent) => {
      const { latitude, longitude } = event.nativeEvent.coordinate;
      setSavingLocation(true);
      try {
        const nextLocation = await reverseGeocode(latitude, longitude);
        setLocationDraft(nextLocation);
        const focusRegion = toRegion(latitude, longitude);
        setRegion(focusRegion);
        mapRef.current?.animateToRegion(focusRegion, 400);
        setFormState({
          addressLine1: nextLocation.addressLine1 ?? '',
          addressLine2: nextLocation.addressLine2 ?? '',
          city: nextLocation.city ?? '',
          state: nextLocation.state ?? '',
          postalCode: nextLocation.postalCode ?? '',
          country: nextLocation.country ?? ''
        });
      } catch (error) {
        console.error(error);
        Alert.alert('Location error', 'Unable to use that point. Try another spot.');
      } finally {
        setSavingLocation(false);
      }
    },
    [reverseGeocode]
  );

  const handleSaveLocation = useCallback(async () => {
    if (!locationDraft) {
      Alert.alert('Select a location', 'Pick a store location before saving.');
      return;
    }

    if (!formState.addressLine1.trim()) {
      Alert.alert('Add address details', 'Address line 1 is required.');
      return;
    }

    setSavingLocation(true);
    try {
      const payload = {
        store_name: store?.store_name ?? null,
        category: store?.category ?? null,
        store_description: store?.store_description ?? null,
        status: store?.status ?? 'INACTIVE',
        latitude: locationDraft.latitude,
        longitude: locationDraft.longitude,
        address_line1: formState.addressLine1.trim(),
        address_line2: formState.addressLine2.trim() ? formState.addressLine2.trim() : null,
        city: formState.city.trim() ? formState.city.trim() : null,
        state: formState.state.trim() ? formState.state.trim() : null,
        postal_code: formState.postalCode.trim() ? formState.postalCode.trim() : null,
        country: formState.country.trim() ? formState.country.trim() : null
      } as const;

      if (!store?.owner_id) {
        throw new Error('Missing store owner id.');
      }

      const { data, error } = await upsertStoreProfile(store.owner_id, payload);
      if (error) {
        throw error;
      }

      if (data) {
        queryClient.setQueryData(['store-profile', user?.id], data);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-profile', user?.id] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats', store?.id] })
      ]);

      setLocationModalVisible(false);
      Alert.alert('Location updated', 'Store location saved successfully.');
    } catch (error) {
      console.error(error);
      Alert.alert('Unable to save location', error instanceof Error ? error.message : 'Try again later.');
    } finally {
      setSavingLocation(false);
    }
  }, [formState, locationDraft, queryClient, store, user?.id]);

  useEffect(() => {
    if (!locationModalVisible) return;
    if (store?.latitude && store?.longitude) return;
    void bootstrapCurrentLocation();
  }, [bootstrapCurrentLocation, locationModalVisible, store?.latitude, store?.longitude]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!store) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Store profile incomplete</Text>
          <Text style={styles.emptySubtitle}>
            Complete your store setup to manage profile details and go live for customers.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const categoryLabel = STORE_CATEGORIES.find((item) => item.value === store.category)?.label ?? 'Not set';
  const openLocationModal = () => {
    setLocationModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.wrapper}>
      <Text style={styles.heading}>{store.store_name ?? 'Your store'}</Text>
      <Text style={styles.subheading}>
        {store.store_description ?? 'Add a store description to highlight your offerings.'}
      </Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Category</Text>
        <Text style={styles.sectionValue}>{categoryLabel}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Address</Text>
        <Text style={styles.sectionValue}>{store.address_line1 ?? 'No address set'}</Text>
        {store.address_line2 ? <Text style={styles.sectionValue}>{store.address_line2}</Text> : null}
        <Text style={styles.sectionValue}>
          {[store.city, store.state, store.postal_code, store.country].filter(Boolean).join(', ')}
        </Text>
        <TouchableOpacity style={styles.linkButton} onPress={openLocationModal}>
          <Text style={styles.linkButtonText}>Update location</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Owned since</Text>
        <Text style={styles.sectionValue}>{formatDateTime(store.created_at)}</Text>
      </View>

      <TouchableOpacity
        style={[styles.secondaryButton, styles.dangerButton]}
        onPress={() => {
          Alert.alert('Sign out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Sign out',
              style: 'destructive',
              onPress: () => signOut({ storeId: store?.id })
            }
          ]);
        }}
      >
        <Text style={styles.dangerButtonText}>Sign out</Text>
      </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        animationType="slide"
        visible={locationModalVisible}
        presentationStyle="pageSheet"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Update store location</Text>
            <TouchableOpacity onPress={() => setLocationModalVisible(false)}>
              <Text style={styles.modalClose}>Close</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={[{ key: 'content' }]}
            keyExtractor={(item) => item.key}
            renderItem={() => (
              <View>
                {apiKey ? (
                  <GooglePlacesAutocomplete
                    placeholder="Search for your store"
                    query={{ key: apiKey, language: 'en' }}
                    fetchDetails
                    onPress={handlePlaceSelect}
                    styles={autocompleteStyles}
                    enablePoweredByContainer={false}
                    debounce={300}
                    nearbyPlacesAPI="GooglePlacesSearch"
                    textInputProps={{ returnKeyType: 'search', placeholderTextColor: '#1a1f36' }}
                  />
                ) : (
                  <View style={styles.noApiKeyBanner}>
                    <Text style={styles.noApiKeyText}>
                      Google Maps API key missing. Add it to search locations.
                    </Text>
                  </View>
                )}

                <MapView
                  ref={mapRef}
                  style={styles.map}
                  provider={PROVIDER_GOOGLE}
                  region={region}
                  onRegionChangeComplete={setRegion}
                  onLongPress={handleMapPress}
                  showsUserLocation
                  showsMyLocationButton
                >
                  {locationDraft ? (
                    <Marker coordinate={{ latitude: locationDraft.latitude, longitude: locationDraft.longitude }} />
                  ) : null}
                </MapView>

                <TouchableOpacity
                  style={styles.currentLocationButton}
                  onPress={bootstrapCurrentLocation}
                  disabled={loadingCurrentLocation}
                >
                  <Text style={styles.currentLocationText}>
                    {loadingCurrentLocation ? 'Locating…' : 'Use current location'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Address line 1</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Building, street name"
                    value={formState.addressLine1}
                    onChangeText={(text) => setFormState((prev) => ({ ...prev, addressLine1: text }))}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Address line 2</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Area, landmark (optional)"
                    value={formState.addressLine2}
                    onChangeText={(text) => setFormState((prev) => ({ ...prev, addressLine2: text }))}
                  />
                </View>

                <View style={styles.row}>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>City</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="City"
                      value={formState.city}
                      onChangeText={(text) => setFormState((prev) => ({ ...prev, city: text }))}
                    />
                  </View>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>State</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="State"
                      value={formState.state}
                      onChangeText={(text) => setFormState((prev) => ({ ...prev, state: text }))}
                    />
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>Postal code</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="PIN code"
                      keyboardType="number-pad"
                      value={formState.postalCode}
                      onChangeText={(text) =>
                        setFormState((prev) => ({ ...prev, postalCode: text.replace(/\D/g, '') }))
                      }
                    />
                  </View>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>Country</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Country"
                      value={formState.country}
                      onChangeText={(text) => setFormState((prev) => ({ ...prev, country: text }))}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.primaryButton, (savingLocation || !locationDraft) && styles.primaryButtonDisabled]}
                  onPress={savingLocation ? undefined : handleSaveLocation}
                  activeOpacity={0.85}
                >
                  {savingLocation ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Save location</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
            contentContainerStyle={styles.modalContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40
  },
  wrapper: {
    flexGrow: 1
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1f36'
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 15,
    textAlign: 'center',
    color: '#4c5c77'
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1f36'
  },
  subheading: {
    marginTop: 6,
    fontSize: 14,
    color: '#4c5c77'
  },
  section: {
    marginTop: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8f9fb',
    padding: 18
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4c5c77'
  },
  sectionValue: {
    marginTop: 6,
    fontSize: 16,
    color: '#1a1f36'
  },
  linkButton: {
    marginTop: 12
  },
  linkButtonText: {
    color: '#1a73e8',
    fontSize: 14,
    fontWeight: '600'
  },
  statusBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    fontSize: 13,
    fontWeight: '600'
  },
  statusActive: {
    backgroundColor: '#DCF9EC',
    color: '#047857'
  },
  statusInactive: {
    backgroundColor: '#FFE4E6',
    color: '#B91C1C'
  },
  primaryButton: {
    marginTop: 16,
    backgroundColor: '#1a73e8',
    paddingVertical: 14,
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
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  dangerButton: {
    backgroundColor: '#fee2e2',
    borderColor: '#fee2e2'
  },
  dangerButtonText: {
    color: '#b91c1c',
    fontSize: 16,
    fontWeight: '600'
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36'
  },
  modalClose: {
    color: '#1a73e8',
    fontWeight: '600',
    fontSize: 15
  },
  modalContent: {
    paddingHorizontal: 24,
    paddingBottom: 40
  },
  map: {
    height: 220,
    borderRadius: 18,
    marginTop: 16
  },
  currentLocationButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#1a73e8'
  },
  currentLocationText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600'
  },
  formField: {
    marginTop: 18
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4c5c77',
    marginBottom: 8
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.select({ ios: 14, android: 10 }),
    fontSize: 15,
    color: '#1a1f36',
    backgroundColor: '#ffffff'
  },
  row: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 18
  },
  halfField: {
    flex: 1
  },
  noApiKeyBanner: {
    marginTop: 12,
    padding: 14,
    backgroundColor: '#fee2e2',
    borderRadius: 12
  },
  noApiKeyText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '600'
  }
});

const autocompleteStyles = {
  container: {
    flex: 0,
    marginTop: 8
  },
  textInputContainer: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  textInput: {
    height: 44,
    color: '#1a1f36',
    fontSize: 15
  },
  listView: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  row: {
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e2e8f0'
  }
};
