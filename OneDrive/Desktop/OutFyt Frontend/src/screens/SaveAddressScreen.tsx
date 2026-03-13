import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { CommonActions, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../navigation/AppNavigator';
import { AddressLabel, SavedAddress, useAddressStore } from '../store/addressStore';
import {
  getCurrentPosition,
  requestLocationPermission,
  reverseGeocodeLocation,
} from '../utils/locationHelpers';

const DEFAULT_COORDS = {
  latitude: 12.9352,
  longitude: 77.6245,
};

const DEFAULT_DELTA = {
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

const labelChips: Array<{ value: AddressLabel; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: 'Home', label: 'Home', icon: 'home' },
  { value: 'Work', label: 'Work', icon: 'briefcase-outline' },
  { value: 'Other', label: 'Other', icon: 'location-outline' },
];

type SaveAddressNavigationProp = StackNavigationProp<RootStackParamList, 'SaveAddress'>;
type SaveAddressRouteProp = RouteProp<RootStackParamList, 'SaveAddress'>;

const SaveAddressScreen: React.FC = () => {
  const navigation = useNavigation<SaveAddressNavigationProp>();
  const route = useRoute<SaveAddressRouteProp>();
  const insets = useSafeAreaInsets();

  const addAddress = useAddressStore((state) => state.addAddress);
  const updateAddress = useAddressStore((state) => state.updateAddress);
  const getAddressById = useAddressStore((state) => state.getAddressById);
  const setSelectedAddress = useAddressStore((state) => state.setSelectedAddress);
  const clearCurrentLocation = useAddressStore((state) => state.clearCurrentLocation);
  const setLocationPermissionDenied = useAddressStore((state) => state.setLocationPermissionDenied);

  const params = route.params ?? {
    latitude: undefined,
    longitude: undefined,
    formattedAddress: undefined,
    addressId: undefined,
  };

  const editingAddress = params.addressId ? getAddressById(params.addressId) : undefined;

  const initialLatitude = params.latitude ?? editingAddress?.latitude ?? DEFAULT_COORDS.latitude;
  const initialLongitude = params.longitude ?? editingAddress?.longitude ?? DEFAULT_COORDS.longitude;
  const mapRef = useRef<MapView>(null);
  const hasCenteredRef = useRef(false);
  const [region, setRegion] = useState<Region>({
    latitude: initialLatitude,
    longitude: initialLongitude,
    ...DEFAULT_DELTA,
  });

  const [locationName, setLocationName] = useState<string>(
    params.formattedAddress ?? editingAddress?.title ?? 'Selected location'
  );
  const [addressDetails, setAddressDetails] = useState(editingAddress?.additionalDetails ?? '');
  const [receiverName, setReceiverName] = useState(editingAddress?.receiverName ?? '');
  const [receiverPhone, setReceiverPhone] = useState(editingAddress?.receiverPhone ?? '');
  const [label, setLabel] = useState<AddressLabel>(editingAddress?.label ?? 'Home');
  const [imageUri, setImageUri] = useState<string | undefined>(editingAddress?.imageUri);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();

  useEffect(() => {
    const centerOnce = async () => {
      if (hasCenteredRef.current) return;
      try {
        await requestLocationPermission();
        const coords = await getCurrentPosition();
        if (hasCenteredRef.current) return;
        hasCenteredRef.current = true;
        const nextRegion: Region = {
          latitude: coords.latitude,
          longitude: coords.longitude,
          ...DEFAULT_DELTA,
        };
        mapRef.current?.animateToRegion(nextRegion, 400);
        setRegion(nextRegion);
        const formatted = await reverseGeocodeLocation(coords.latitude, coords.longitude);
        setLocationName(formatted.title ?? 'Detected location');
      } catch (err) {
        console.error('Initial location fetch failed', err);
      }
    };

    centerOnce();
  }, []);

  useEffect(() => {
    if (params.latitude != null && params.longitude != null) {
      const nextRegion = { latitude: params.latitude, longitude: params.longitude, ...DEFAULT_DELTA };
      setRegion(nextRegion);
      hasCenteredRef.current = true;
    }
  }, [params.latitude, params.longitude]);

  useEffect(() => {
    if (params.formattedAddress) {
      setLocationName(params.formattedAddress);
    }
  }, [params.formattedAddress]);

  const composedFullAddress = useMemo(() => {
    const base = locationName || 'Selected location';
    const detail = addressDetails.trim();
    return detail ? `${detail}, ${base}` : base;
  }, [addressDetails, locationName]);

  const handleUseCurrentLocation = async () => {
    try {
      setFormError(undefined);
      await requestLocationPermission();
      setLocationPermissionDenied(false);
      const coords = await getCurrentPosition();
      const nextRegion: Region = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        ...DEFAULT_DELTA,
      };
      mapRef.current?.animateToRegion(nextRegion, 400);
      setRegion(nextRegion);
      const formatted = await reverseGeocodeLocation(coords.latitude, coords.longitude);
      setLocationName(formatted.title ?? 'Detected location');
    } catch (err: any) {
      console.error('Use current location (Save) failed', err);
      setFormError(err.message || 'Unable to detect your location. Please try again.');
      if (err.message?.toLowerCase().includes('denied')) {
        setLocationPermissionDenied(true);
      }
    }
  };

  const handleOpenMapPicker = () => {
    navigation.navigate('MapPicker', {
      latitude: region.latitude,
      longitude: region.longitude,
      addressTitle: locationName,
    });
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0]?.uri);
    }
  };

  const handleSave = () => {
    const trimmedName = receiverName.trim();
    const trimmedPhone = receiverPhone.replace(/\s+/g, '');
    const detail = addressDetails.trim();
    const finalLocationName = locationName || 'Selected location';

    if (!trimmedName) {
      setFormError('Please add the receiver name.');
      return;
    }

    if (!/^\+?\d{10,15}$/.test(trimmedPhone)) {
      setFormError('Please enter a valid phone number.');
      return;
    }

    if (!finalLocationName) {
      setFormError('Please confirm the delivery location.');
      return;
    }

    setFormError(undefined);
    setSaving(true);

    try {
      const payload: Partial<SavedAddress> = {
        label,
        title: finalLocationName,
        fullAddress: composedFullAddress,
        additionalDetails: detail,
        receiverName: trimmedName,
        receiverPhone: trimmedPhone,
        latitude: region.latitude,
        longitude: region.longitude,
        imageUri,
      };

      let activeId: string;

      if (editingAddress) {
        activeId = editingAddress.id;
        updateAddress(editingAddress.id, {
          ...payload,
          fullAddress: composedFullAddress,
        });
      } else {
        const id = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        const created: SavedAddress = {
          id,
          label,
          title: finalLocationName,
          fullAddress: composedFullAddress,
          latitude: region.latitude,
          longitude: region.longitude,
          receiverName: trimmedName,
          receiverPhone: trimmedPhone,
          additionalDetails: detail || undefined,
          imageUri,
          createdAt: new Date().toISOString(),
        };
        addAddress(created, true);
        activeId = created.id;
      }

      setSelectedAddress(activeId);
      clearCurrentLocation();
      navigation.dispatch(
        CommonActions.reset({
          index: 1,
          routes: [
            { name: 'Main' },
            {
              name: 'LocationSelect',
              params: { highlightAddressId: activeId, shouldClose: true },
            },
          ],
        })
      );
    } catch (err) {
      console.error('Save address failed', err);
      setFormError('Something went wrong while saving the address. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 24 : 0}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 140 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.mapSection}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={StyleSheet.absoluteFill}
              initialRegion={region}
              onRegionChangeComplete={(nextRegion: Region) => setRegion(nextRegion)}
            >
              <Marker coordinate={{ latitude: region.latitude, longitude: region.longitude }}>
                <Ionicons name="location" size={36} color="#60A5FA" />
              </Marker>
            </MapView>

            <View style={styles.mapOverlay} pointerEvents="none">
              <View style={styles.mapSearchBar}>
                <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                <View style={[styles.mapSearchBarContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                  <Ionicons name="search" size={16} color="rgba(255, 255, 255, 0.5)" />
                  <Text style={styles.mapSearchPlaceholder}>Search...</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.mapUseCurrentButton}
              onPress={handleUseCurrentLocation}
              activeOpacity={0.85}
            >
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.mapButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <Ionicons name="navigate" size={16} color="#60A5FA" style={{ marginRight: 8 }} />
                <Text style={styles.mapUseCurrentLabel}>Use current location</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.mapAdjustButton} onPress={handleOpenMapPicker}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.mapButtonContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <Ionicons name="map-outline" size={16} color="#60A5FA" style={{ marginRight: 8 }} />
                <Text style={styles.mapAdjustText}>Adjust on map</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={styles.sectionHeading}>Delivery details</Text>
              <View style={styles.locationRow}>
                <View style={styles.locationIconWrap}>
                  <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                  <Ionicons name="location" size={16} color="#60A5FA" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.locationPrimary}>{locationName}</Text>
                  <Text style={styles.locationSecondary}>Marker placed at the selected spot</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={styles.inputLabel}>Address details</Text>
              <View style={styles.inputShell}>
                <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                <View style={[styles.inputShellContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                  <TextInput
                    value={addressDetails}
                    onChangeText={setAddressDetails}
                    placeholder="Eg. Floor, House no."
                    placeholderTextColor="rgba(255, 255, 255, 0.4)"
                    style={styles.textInput}
                  />
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={styles.inputLabel}>Receiver details for this address</Text>
              <View style={styles.rowInputs}>
                <View style={[styles.inputShell, styles.nameField]}>
                  <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                  <View style={[styles.inputShellContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                    <TextInput
                      value={receiverName}
                      onChangeText={setReceiverName}
                      placeholder="Name"
                      placeholderTextColor="rgba(255, 255, 255, 0.4)"
                      style={styles.textInput}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
                <View style={[styles.inputShell, styles.phoneField]}>
                  <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                  <View style={[styles.inputShellContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                    <TextInput
                      value={receiverPhone}
                      onChangeText={setReceiverPhone}
                      placeholder="Phone"
                      placeholderTextColor="rgba(255, 255, 255, 0.4)"
                      style={styles.textInput}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={styles.inputLabel}>Save address as</Text>
              <View style={styles.chipsRow}>
                {labelChips.map((chip) => {
                  const isActive = label === chip.value;
                  return (
                    <TouchableOpacity
                      key={chip.value}
                      style={styles.chip}
                      onPress={() => setLabel(chip.value)}
                      activeOpacity={0.9}
                    >
                      <BlurView intensity={isActive ? 40 : 25} tint="dark" style={StyleSheet.absoluteFill} />
                      {isActive && (
                        <LinearGradient colors={['rgba(96, 165, 250, 0.5)', 'rgba(59, 130, 246, 0.3)']} style={StyleSheet.absoluteFill} />
                      )}
                      <View style={[styles.chipContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.1)' }]}>
                        <Ionicons name={chip.icon} size={14} color={isActive ? '#0F172A' : '#60A5FA'} style={{ marginRight: 6 }} />
                        <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{chip.label}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.sectionCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Text style={styles.inputLabel}>Door/building image (optional)</Text>
              <TouchableOpacity style={styles.imageUploadCard} onPress={handlePickImage} activeOpacity={0.85}>
                <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                {imageUri ? (
                  <Image source={{ uri: imageUri }} style={styles.uploadedImage} />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <Ionicons name="camera-outline" size={22} color="#60A5FA" />
                    <Text style={styles.uploadTitle}>Add an image</Text>
                    <Text style={styles.uploadSubtitle}>This helps our delivery partners find your exact location faster</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {formError ? (
            <View style={styles.errorBanner}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.errorBannerContent, { borderColor: 'rgba(96, 165, 250, 0.2)' }]}>
                <Ionicons name="warning-outline" size={18} color="#60A5FA" style={{ marginRight: 10 }} />
                <Text style={styles.errorText}>{formError}</Text>
                <TouchableOpacity onPress={() => setFormError(undefined)}>
                  <Ionicons name="close" size={16} color="rgba(255, 255, 255, 0.5)" />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.saveBar, { paddingBottom: insets.bottom + 12 }]}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.saveBarContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          <TouchableOpacity
            style={[styles.saveButton, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.9}
          >
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']} style={StyleSheet.absoluteFill} />
            {saving ? <ActivityIndicator size="small" color="#0F172A" /> : <Text style={styles.saveButtonText}>Save address</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  mapSection: {
    height: 260,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 24,
  },
  mapOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 20,
    zIndex: 2,
  },
  mapSearchBar: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  mapSearchBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    borderWidth: 1,
    borderRadius: 18,
  },
  mapSearchPlaceholder: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
    marginLeft: 10,
  },
  mapUseCurrentButton: {
    position: 'absolute',
    top: 80,
    right: 16,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 2,
  },
  mapAdjustButton: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 2,
  },
  mapButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 16,
  },
  mapUseCurrentLabel: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  mapAdjustText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sectionCardContent: {
    padding: 20,
    borderWidth: 1,
    borderRadius: 20,
  },
  sectionHeading: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 12,
  },
  locationPrimary: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  locationSecondary: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginTop: 4,
  },
  inputLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputShell: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputShellContent: {
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    borderWidth: 1,
    borderRadius: 16,
  },
  textInput: {
    color: '#FFFFFF',
    fontSize: 14,
    padding: 0,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  nameField: {
    flex: 0.6,
  },
  phoneField: {
    flex: 0.4,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  chip: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 16,
  },
  chipLabel: {
    color: '#60A5FA',
    fontSize: 13,
    fontWeight: '600',
  },
  chipLabelActive: {
    color: '#0F172A',
  },
  imageUploadCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  uploadTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
  },
  uploadSubtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  uploadedImage: {
    width: '100%',
    height: 160,
  },
  errorBanner: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.2)',
  },
  errorBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 16,
  },
  errorText: {
    flex: 1,
    color: '#60A5FA',
    fontSize: 12,
  },
  saveBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  saveBarContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  saveButton: {
    borderRadius: 18,
    overflow: 'hidden',
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  saveButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default SaveAddressScreen;
