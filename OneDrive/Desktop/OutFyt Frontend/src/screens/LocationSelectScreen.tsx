import React, { useEffect, useMemo, useState } from 'react';
import { Share, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import LocationSelectSheet from '../components/location/LocationSelectSheet';
import { useAddressStore } from '../store/addressStore';
import type { RootStackParamList } from '../navigation/AppNavigator';
import {
  GeocodedAddress,
  geocodeQuery,
  getCurrentPosition,
  requestLocationPermission,
  reverseGeocodeLocation,
} from '../utils/locationHelpers';

const DETECTED_PLACE_FALLBACK = 'Bannerghatta, Bengaluru';

type LocationSelectNavigationProp = StackNavigationProp<RootStackParamList, 'LocationSelect'>;
type LocationSelectRouteProp = RouteProp<RootStackParamList, 'LocationSelect'>;

const LocationSelectScreen: React.FC = () => {
  const navigation = useNavigation<LocationSelectNavigationProp>();
  const route = useRoute<LocationSelectRouteProp>();
  const highlightAddressId = route.params?.highlightAddressId;
  const shouldClose = route.params?.shouldClose;

  const addresses = useAddressStore((state) => state.addresses);
  const selectedAddressId = useAddressStore((state) => state.selectedAddressId);
  const setSelectedAddress = useAddressStore((state) => state.setSelectedAddress);
  const clearSelectedAddress = useAddressStore((state) => state.clearSelectedAddress);
  const setCurrentLocation = useAddressStore((state) => state.setCurrentLocation);
  const clearCurrentLocation = useAddressStore((state) => state.clearCurrentLocation);
  const currentLocation = useAddressStore((state) => state.currentLocation);
  const setLocationPermissionDenied = useAddressStore((state) => state.setLocationPermissionDenied);
  const setLoading = useAddressStore((state) => state.setLoading);
  const loading = useAddressStore((state) => state.loading);
  const error = useAddressStore((state) => state.error);
  const setError = useAddressStore((state) => state.setError);
  const addressLookup = useMemo(
    () => new Map(addresses.map((address) => [address.id, address])),
    [addresses]
  );

  const [visible, setVisible] = useState(true);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodedAddress[]>([]);
  const [detectedArea, setDetectedArea] = useState(currentLocation?.title ?? DETECTED_PLACE_FALLBACK);

  useFocusEffect(
    React.useCallback(() => {
      setVisible(true);
      if (highlightAddressId) {
        setSelectedAddress(highlightAddressId);
      }
      if (shouldClose) {
        const timeout = setTimeout(() => {
          handleClose();
        }, 150);
        return () => {
          clearTimeout(timeout);
        };
      }
      return () => setVisible(false);
    }, [highlightAddressId, shouldClose, setSelectedAddress])
  );

  useEffect(() => {
    if (query.trim().length === 0) {
      setSearchResults([]);
      return;
    }

    let isCancelled = false;
    (async () => {
      try {
        const results = await geocodeQuery(query.trim());
        if (!isCancelled) {
          setSearchResults(results);
        }
      } catch (err) {
        console.error('Geocode query error', err);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [query]);

  useEffect(() => {
    if (!selectedAddressId) return;
    const active = addressLookup.get(selectedAddressId);
    if (active?.title) {
      setDetectedArea(active.title);
    }
  }, [selectedAddressId, addressLookup]);

  useEffect(() => {
    if (currentLocation && !selectedAddressId) {
      setDetectedArea(currentLocation.title);
    }
  }, [currentLocation, selectedAddressId]);

  const handleClose = () => {
    setVisible(false);
    setError(undefined);
    navigation.goBack();
  };

  const handleUseCurrentLocation = async () => {
    try {
      setError(undefined);
      setLoading({ isFetchingCurrentLocation: true });
      await requestLocationPermission();
      setLocationPermissionDenied(false);
      const coords = await getCurrentPosition();
      setLoading({ isFetchingCurrentLocation: false, isReverseGeocoding: true });
      const formatted = await reverseGeocodeLocation(coords.latitude, coords.longitude);
      setDetectedArea(formatted.title ?? DETECTED_PLACE_FALLBACK);
      setCurrentLocation({
        title: formatted.title,
        fullAddress: formatted.fullAddress || formatted.title,
        latitude: coords.latitude,
        longitude: coords.longitude,
        fetchedAt: new Date().toISOString(),
      });
      clearSelectedAddress();
      handleClose();
    } catch (err: any) {
      console.error('Current location error', err);
      const message = err.message || 'Unable to detect your location';
      setError(message);
      if (err.message && err.message.toLowerCase().includes('denied')) {
        setLocationPermissionDenied(true);
        clearCurrentLocation();
      }
    } finally {
      setLoading({ isFetchingCurrentLocation: false, isReverseGeocoding: false });
    }
  };

  const handleAddAddress = () => {
    navigation.navigate('MapPicker', {});
  };

  const handleSelectSearchResult = (item: GeocodedAddress) => {
    navigation.navigate('SaveAddress', {
      latitude: item.latitude,
      longitude: item.longitude,
      formattedAddress: item.title,
    });
  };

  const quickActions = useMemo(
    () => [
      {
        id: 'use-current-location',
        label: 'Use current location',
        subtitle: detectedArea,
        icon: 'navigate',
        onPress: handleUseCurrentLocation,
      },
      {
        id: 'add-address',
        label: 'Add address',
        icon: 'add',
        onPress: handleAddAddress,
      },
    ],
    [detectedArea]
  );

  const sheetSearchResults = useMemo(
    () =>
      searchResults.map((item) => ({
        id: `${item.latitude}-${item.longitude}`,
        title: item.title,
        subtitle: item.subtitle,
        onPress: () => handleSelectSearchResult(item),
      })),
    [searchResults]
  );

  const handleSelectAddress = (id: string) => {
    setSelectedAddress(id);
    clearCurrentLocation();
    handleClose();
  };

  const handleEditAddress = (id: string) => {
    setVisible(false);
    const existing = addressLookup.get(id);
    navigation.navigate('SaveAddress', {
      latitude: existing?.latitude ?? 0,
      longitude: existing?.longitude ?? 0,
      formattedAddress: existing?.title,
      addressId: id,
    });
  };

  const handleShareAddress = async (id: string) => {
    const address = addresses.find((item) => item.id === id);
    if (!address) return;
    await Share.share({
      message: `${address.title}\n${address.fullAddress}\nPhone: ${address.receiverPhone}`,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <LocationSelectSheet
        visible={visible}
        onClose={handleClose}
        query={query}
        onChangeQuery={setQuery}
        quickActions={quickActions}
        searchResults={sheetSearchResults}
        addresses={addresses}
        selectedAddressId={selectedAddressId}
        onSelectAddress={handleSelectAddress}
        onEditAddress={handleEditAddress}
        onShareAddress={handleShareAddress}
        loadingFlags={loading}
        error={error}
      />
    </View>
  );
};

export default LocationSelectScreen;
