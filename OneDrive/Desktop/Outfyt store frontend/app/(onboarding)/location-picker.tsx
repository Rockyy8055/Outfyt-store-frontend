import { useCallback, useEffect, useMemo, useState } from 'react';
import { GooglePlacesAutocomplete, GooglePlaceDetail } from 'react-native-google-places-autocomplete';
import MapView, { MapEvent, Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import * as ExpoLocation from 'expo-location';
import { useRouter } from 'expo-router';

import { env } from '../../src/lib/env';
import { useStoreOnboarding } from '../../src/store/onboarding';
import { detailToLocation, formatAddress } from '../../src/utils/location';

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

export default function LocationPickerScreen() {
  const router = useRouter();
  const { location, setLocation } = useStoreOnboarding();
  const [region, setRegion] = useState<Region | undefined>(
    location ? toRegion(location.latitude, location.longitude) : DEFAULT_REGION
  );
  const [loadingCurrentLocation, setLoadingCurrentLocation] = useState(!location);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: ''
  });

  const apiKey = env.googleMapsApiKey;

  useEffect(() => {
    if (location) {
      setFormState({
        addressLine1: location.addressLine1 ?? '',
        addressLine2: location.addressLine2 ?? '',
        city: location.city ?? '',
        state: location.state ?? '',
        postalCode: location.postalCode ?? '',
        country: location.country ?? ''
      });
      setRegion(toRegion(location.latitude, location.longitude));
    } else {
      setFormState({
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        postalCode: '',
        country: ''
      });
      setRegion(undefined);
    }
  }, [location]);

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
      setLocation(nextLocation);
      setRegion(toRegion(nextLocation.latitude, nextLocation.longitude));
      setFormState({
        addressLine1: nextLocation.addressLine1 ?? '',
        addressLine2: nextLocation.addressLine2 ?? '',
        city: nextLocation.city ?? '',
        state: nextLocation.state ?? '',
        postalCode: nextLocation.postalCode ?? '',
        country: nextLocation.country ?? ''
      });
    },
    [setLocation]
  );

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

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      if (location) {
        setRegion(toRegion(location.latitude, location.longitude));
        setLoadingCurrentLocation(false);
        return;
      }

      try {
        const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
        if (!isMounted) return;

        if (status !== 'granted') {
          setRegion(DEFAULT_REGION);
          setLoadingCurrentLocation(false);
          return;
        }

        const current = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
        if (!isMounted) return;

        const nextLocation = await reverseGeocode(current.coords.latitude, current.coords.longitude);
        if (!isMounted) return;

        const nextRegion = toRegion(current.coords.latitude, current.coords.longitude);
        setRegion(nextRegion);
        if (nextLocation) {
          setLocation(nextLocation);
        } else {
          setLocation({
            latitude: nextRegion.latitude,
            longitude: nextRegion.longitude,
            addressLine1: 'Dropped pin',
            addressLine2: null,
            city: null,
            state: null,
            postalCode: null,
            country: null
          });
        }
      } catch (error) {
        console.warn('Failed to get current location', error);
        setRegion(DEFAULT_REGION);
      } finally {
        if (isMounted) {
          setLoadingCurrentLocation(false);
        }
      }
    }

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [location, reverseGeocode, setLocation]);

  const handleMapPress = useCallback(
    (event: MapEvent) => {
      setSaving(true);
      const { latitude, longitude } = event.nativeEvent.coordinate;

      reverseGeocode(latitude, longitude)
        .then((nextLocation) => {
          setLocation(nextLocation);
          setRegion(toRegion(latitude, longitude));
          setFormState({
            addressLine1: nextLocation.addressLine1 ?? '',
            addressLine2: nextLocation.addressLine2 ?? '',
            city: nextLocation.city ?? '',
            state: nextLocation.state ?? '',
            postalCode: nextLocation.postalCode ?? '',
            country: nextLocation.country ?? ''
          });
        })
        .catch((error) => {
          console.error(error);
          Alert.alert('Location error', 'Unable to use that point. Try another spot.');
        })
        .finally(() => {
          setSaving(false);
        });
    },
    [reverseGeocode, setLocation]
  );

  const handleConfirm = useCallback(() => {
    if (!location) {
      Alert.alert('Select a location', 'Pick a store location before continuing.');
      return;
    }
    if (!formState.addressLine1.trim()) {
      Alert.alert('Add address details', 'Address line 1 is required.');
      return;
    }

    setLocation({
      ...location,
      addressLine1: formState.addressLine1.trim(),
      addressLine2: formState.addressLine2.trim() ? formState.addressLine2.trim() : null,
      city: formState.city.trim() ? formState.city.trim() : null,
      state: formState.state.trim() ? formState.state.trim() : null,
      postalCode: formState.postalCode.trim() ? formState.postalCode.trim() : null,
      country: formState.country.trim() ? formState.country.trim() : null
    });
    router.back();
  }, [formState, location, router, setLocation]);

  const locationLabel = useMemo(() => {
    const parts = [
      formState.addressLine1,
      formState.city,
      formState.state,
      formState.country
    ]
      .map((part) => part?.trim())
      .filter(Boolean);

    if (parts.length > 0) {
      return parts.join(', ');
    }

    return location ? formatAddress(location) : 'Select your store location';
  }, [formState, location]);

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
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
            <Text style={styles.noApiKeyText}>Google Maps API key missing. Add it to continue.</Text>
          </View>
        )}
      </View>

      <MapView
        key={region ? `${region.latitude}-${region.longitude}` : 'default-map'}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={region ?? DEFAULT_REGION}
        region={region}
        onRegionChangeComplete={setRegion}
        onLongPress={(event) => {
          void handleMapPress(event);
        }}
        showsUserLocation
        showsMyLocationButton
      >
        {location ? <Marker coordinate={{ latitude: location.latitude, longitude: location.longitude }} /> : null}
      </MapView>

      <View style={styles.bottomSheet}>
        <Text style={styles.locationLabel}>{locationLabel}</Text>
        <Text style={styles.helperText}>
          Search, long press, or use your current location. Update the address details below before
          saving.
        </Text>

        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Address line 1</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Building, street name"
            value={formState.addressLine1}
            onChangeText={(text) =>
              setFormState((prev) => ({
                ...prev,
                addressLine1: text
              }))
            }
          />
        </View>

        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Address line 2</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Area, landmark (optional)"
            value={formState.addressLine2}
            onChangeText={(text) =>
              setFormState((prev) => ({
                ...prev,
                addressLine2: text
              }))
            }
          />
        </View>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              style={styles.textInput}
              placeholder="City"
              value={formState.city}
              onChangeText={(text) =>
                setFormState((prev) => ({
                  ...prev,
                  city: text
                }))
              }
            />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.fieldLabel}>State</Text>
            <TextInput
              style={styles.textInput}
              placeholder="State"
              value={formState.state}
              onChangeText={(text) =>
                setFormState((prev) => ({
                  ...prev,
                  state: text
                }))
              }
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
                setFormState((prev) => ({
                  ...prev,
                  postalCode: text.replace(/\D/g, '')
                }))
              }
            />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.fieldLabel}>Country</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Country"
              value={formState.country}
              onChangeText={(text) =>
                setFormState((prev) => ({
                  ...prev,
                  country: text
                }))
              }
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            (!location || saving || !formState.addressLine1.trim()) && styles.primaryButtonDisabled
          ]}
          onPress={saving ? undefined : handleConfirm}
          activeOpacity={0.85}
        >
          {saving || loadingCurrentLocation ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryButtonText}>Save location</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  searchContainer: {
    position: 'absolute',
    top: Platform.select({ ios: 60, android: 40 }),
    left: 16,
    right: 16,
    zIndex: 10
  },
  map: {
    flex: 1
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 24,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10
  },
  locationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1f36'
  },
  helperText: {
    marginTop: 6,
    fontSize: 13,
    color: '#4c5c77'
  },
  formField: {
    marginTop: 18
  },
  fieldLabel: {
    fontSize: 13,
    color: '#1a1f36',
    marginBottom: 6,
    fontWeight: '600'
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d7deea',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1a1f36',
    backgroundColor: '#f8fafc'
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18
  },
  halfField: {
    flex: 1
  },
  primaryButton: {
    marginTop: 20,
    backgroundColor: '#1a73e8',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center'
  },
  primaryButtonDisabled: {
    opacity: 0.6
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  noApiKeyBanner: {
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16
  },
  noApiKeyText: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center'
  },
  mapLoadingOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e7edf8'
  }
});

const autocompleteStyles = {
  container: {
    flex: 0
  },
  textInputContainer: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d6deeb',
    overflow: 'hidden',
    backgroundColor: '#ffffff'
  },
  textInput: {
    height: 48,
    fontSize: 16
  },
  listView: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#d6deeb'
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  separator: {
    backgroundColor: '#e2e8f0'
  }
};
