import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import MapView, { PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../navigation/AppNavigator';
import {
  geocodeQuery,
  getCurrentPosition,
  requestLocationPermission,
  reverseGeocodeLocation,
} from '../utils/locationHelpers';
import type { GeocodedAddress } from '../utils/locationHelpers';
import { useAddressStore } from '../store/addressStore';

const DEFAULT_COORDS = {
  latitude: 12.9352,
  longitude: 77.6245,
};

const DEFAULT_DELTA = {
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

type MapPickerNavigationProp = StackNavigationProp<RootStackParamList, 'MapPicker'>;
type MapPickerRouteProp = RouteProp<RootStackParamList, 'MapPicker'>;

const MapPickerScreen: React.FC = () => {
  const navigation = useNavigation<MapPickerNavigationProp>();
  const route = useRoute<MapPickerRouteProp>();
  const mapRef = useRef<MapView>(null);
  const insets = useSafeAreaInsets();
  const isMountedRef = useRef(true);
  const hasCenteredRef = useRef(false);
  const getAddressById = useAddressStore((state) => state.getAddressById);
  const savedAddress = useMemo(() => {
    if (!route.params?.addressId) return undefined;
    return getAddressById(route.params.addressId);
  }, [getAddressById, route.params?.addressId]);
  const routeRegion = useMemo<Region | undefined>(() => {
    if (route.params?.latitude != null && route.params?.longitude != null) {
      return {
        latitude: route.params.latitude,
        longitude: route.params.longitude,
        ...DEFAULT_DELTA,
      };
    }
    if (savedAddress) {
      return {
        latitude: savedAddress.latitude,
        longitude: savedAddress.longitude,
        ...DEFAULT_DELTA,
      };
    }
    return undefined;
  }, [route.params?.latitude, route.params?.longitude, savedAddress]);

  const [region, setRegion] = useState<Region | undefined>(routeRegion);
  const [isResolving, setIsResolving] = useState(false);
  const [isFetchingCurrent, setIsFetchingCurrent] = useState(false);
  const [query, setQuery] = useState(route.params?.addressTitle ?? '');
  const [searchResults, setSearchResults] = useState<GeocodedAddress[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [previewAddress, setPreviewAddress] = useState(
    savedAddress?.fullAddress ?? route.params?.addressTitle ?? 'Move the map to select'
  );
  const [previewLoading, setPreviewLoading] = useState(false);
  const [deviceCoords, setDeviceCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const previewDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (previewDebounceRef.current) {
        clearTimeout(previewDebounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (routeRegion) {
      setRegion(routeRegion);
      hasCenteredRef.current = true;
    }
  }, [routeRegion]);

  useEffect(() => {
    if (savedAddress?.fullAddress) {
      setPreviewAddress(savedAddress.fullAddress);
    }
  }, [savedAddress?.fullAddress]);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    let cancelled = false;
    const run = async () => {
      try {
        const results = await geocodeQuery(query.trim());
        if (!cancelled) {
          setSearchResults(results);
        }
      } catch (err) {
        console.error('Geocode search failed', err);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    if (!region) {
      hasCenteredRef.current = false;
    }
  }, [region]);

  useEffect(() => {
    if (previewDebounceRef.current) {
      clearTimeout(previewDebounceRef.current);
    }

    if (!region) {
      return () => {
        if (previewDebounceRef.current) {
          clearTimeout(previewDebounceRef.current);
        }
      };
    }

    previewDebounceRef.current = setTimeout(async () => {
      try {
        setPreviewLoading(true);
        const formatted = await reverseGeocodeLocation(region.latitude, region.longitude);
        setPreviewAddress(formatted.fullAddress ?? formatted.title ?? 'Pinned location');
      } catch (err) {
        console.error('Preview reverse geocode failed', err);
      } finally {
        setPreviewLoading(false);
      }
    }, 350);

    return () => {
      if (previewDebounceRef.current) {
        clearTimeout(previewDebounceRef.current);
      }
    };
  }, [region?.latitude, region?.longitude]);

  const centerOnRegion = useCallback(
    (nextRegion: Region, animate: boolean) => {
      if (!isMountedRef.current) return;
      if (animate && mapRef.current) {
        mapRef.current.animateToRegion(nextRegion, 400);
      }
      setRegion(nextRegion);
    },
    []
  );

  const fetchDeviceLocation = useCallback(
    async (animate: boolean) => {
      if (!isMountedRef.current) return null;
      try {
        setError(undefined);
        setIsFetchingCurrent(true);
        await requestLocationPermission();
        if (!isMountedRef.current) return null;
        const coords = await getCurrentPosition();
        if (!isMountedRef.current) return null;
        setDeviceCoords(coords);
        const nextRegion: Region = {
          latitude: coords.latitude,
          longitude: coords.longitude,
          ...DEFAULT_DELTA,
        };
        centerOnRegion(nextRegion, animate);
        hasCenteredRef.current = true;
        setQuery('');
        setSearchResults([]);
        return coords;
      } catch (err: any) {
        console.error('Fetch current location failed', err);
        if (!isMountedRef.current) return null;
        setError(err.message || 'Unable to fetch your location');
        if (!region) {
          const fallbackRegion: Region = {
            latitude: DEFAULT_COORDS.latitude,
            longitude: DEFAULT_COORDS.longitude,
            ...DEFAULT_DELTA,
          };
          centerOnRegion(fallbackRegion, false);
        }
        return null;
      } finally {
        if (isMountedRef.current) {
          setIsFetchingCurrent(false);
        }
      }
    },
    [centerOnRegion, region]
  );

  useEffect(() => {
    if (hasCenteredRef.current || region) {
      return;
    }
    fetchDeviceLocation(false);
  }, [fetchDeviceLocation, region]);

  const handleSelectResult = (item: GeocodedAddress) => {
    Keyboard.dismiss();
    const nextRegion: Region = {
      latitude: item.latitude,
      longitude: item.longitude,
      ...DEFAULT_DELTA,
    };
    centerOnRegion(nextRegion, true);
    setSearchResults([]);
  };

  const handleUseCurrentLocation = async () => {
    if (isFetchingCurrent) return;
    fetchDeviceLocation(true);
  };

  const handleConfirmLocation = async () => {
    if (!region) {
      return;
    }
    try {
      setError(undefined);
      setIsResolving(true);
      const formatted = await reverseGeocodeLocation(region.latitude, region.longitude);
      navigation.replace('SaveAddress', {
        latitude: region.latitude,
        longitude: region.longitude,
        formattedAddress: formatted.fullAddress ?? formatted.title,
      });
    } catch (err: any) {
      console.error('Reverse geocode failed', err);
      setError(err.message || 'Unable to resolve this location');
    } finally {
      setIsResolving(false);
    }
  };

  const renderSearchSuggestions = () => {
    if (searchResults.length === 0) return null;
    return (
      <View style={[styles.searchDropdown, { top: insets.top + 72 }]}>
        {searchResults.map((item) => (
          <TouchableOpacity key={`${item.latitude}-${item.longitude}`} style={styles.searchResult} onPress={() => handleSelectResult(item)}>
            <Ionicons name="location-outline" size={18} color="#60A5FA" style={{ marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.resultTitle}>{item.title}</Text>
              {item.subtitle ? <Text style={styles.resultSubtitle}>{item.subtitle}</Text> : null}
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (!region) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
          locations={[0, 0.3, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#60A5FA" />
          <Text style={styles.loadingText}>Detecting your location...</Text>
        </View>
        {error ? (
          <View style={styles.errorBanner}>
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.errorBannerContent, { borderColor: 'rgba(96, 165, 250, 0.2)' }]}>
              <Ionicons name="warning-outline" size={18} color="#60A5FA" style={{ marginRight: 10 }} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => setError(undefined)}>
                <Ionicons name="close" size={16} color="rgba(255, 255, 255, 0.5)" />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        initialRegion={region}
        onRegionChangeComplete={(nextRegion: Region) => setRegion(nextRegion)}
        showsUserLocation={!!deviceCoords}
        showsMyLocationButton={false}
      />

      <View pointerEvents="none" style={styles.pinContainer}>
        <Ionicons name="location" size={44} color="#60A5FA" style={styles.pinIcon} />
      </View>

      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.backButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <View style={styles.searchContainer}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.searchContainerContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
            <Ionicons name="search" size={18} color="rgba(255, 255, 255, 0.5)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for area, street name..."
              placeholderTextColor="rgba(255, 255, 255, 0.4)"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={18} color="rgba(255, 255, 255, 0.4)" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>

      {renderSearchSuggestions()}

      <TouchableOpacity style={styles.currentLocationButton} onPress={handleUseCurrentLocation} activeOpacity={0.85}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.currentLocationButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          {isFetchingCurrent ? (
            <ActivityIndicator size="small" color="#60A5FA" style={{ marginRight: 8 }} />
          ) : (
            <Ionicons name="navigate" size={16} color="#60A5FA" style={{ marginRight: 8 }} />
          )}
          <Text style={styles.currentLocationLabel}>Use current location</Text>
        </View>
      </TouchableOpacity>

      {error ? (
        <View style={styles.errorBanner}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.errorBannerContent, { borderColor: 'rgba(96, 165, 250, 0.2)' }]}>
            <Ionicons name="warning-outline" size={18} color="#60A5FA" style={{ marginRight: 10 }} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError(undefined)}>
              <Ionicons name="close" size={16} color="rgba(255, 255, 255, 0.5)" />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 20 }]}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.bottomSheetContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          <Text style={styles.bottomTitle}>Selected location</Text>
          {savedAddress?.label ? (
            <Text style={styles.bottomSavedLabel}>{savedAddress.label}</Text>
          ) : null}
          <View style={styles.bottomSubtitleRow}>
            {previewLoading ? (
              <ActivityIndicator size="small" color="#60A5FA" />
            ) : (
              <Text style={styles.bottomSubtitle}>{previewAddress}</Text>
            )}
          </View>
          <TouchableOpacity
            style={[styles.confirmButton, isResolving && { opacity: 0.6 }]}
            onPress={handleConfirmLocation}
            disabled={isResolving}
          >
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']} style={StyleSheet.absoluteFill} />
            {isResolving ? <ActivityIndicator size="small" color="#0F172A" /> : <Text style={styles.confirmButtonText}>Confirm location</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 12,
  },
  backButtonContent: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  searchContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchContainerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    borderWidth: 1,
    borderRadius: 20,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    color: '#FFFFFF',
    fontSize: 14,
  },
  clearButton: {
    marginLeft: 8,
  },
  searchDropdown: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 16,
    overflow: 'hidden',
    zIndex: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  resultSubtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginTop: 4,
  },
  currentLocationButton: {
    position: 'absolute',
    right: 16,
    top: 180,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  currentLocationButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 18,
  },
  currentLocationLabel: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  loadingState: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  loadingText: {
    marginTop: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    letterSpacing: 0.4,
  },
  pinContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -22,
    marginTop: -44,
    alignItems: 'center',
  },
  pinIcon: {
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 6,
  },
  errorBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 120,
    borderRadius: 16,
    overflow: 'hidden',
    zIndex: 30,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.2)',
  },
  errorBannerContent: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
  },
  errorText: {
    flex: 1,
    color: '#60A5FA',
    fontSize: 12,
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bottomSheetContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    borderWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  bottomContent: {
    paddingTop: 18,
  },
  bottomTitle: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  bottomSavedLabel: {
    marginTop: 6,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSubtitleRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomSubtitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    marginTop: 20,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  confirmButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default MapPickerScreen;
