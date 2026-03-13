import * as ExpoLocation from 'expo-location';

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

type GoogleGeocodeComponent = {
  long_name: string;
  short_name: string;
  types: string[];
};

type GoogleGeocodeResult = {
  formatted_address: string;
  address_components: GoogleGeocodeComponent[];
};

type GooglePlacesResult = {
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
};

export type GeocodedAddress = {
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
};

export type ReverseGeocodeResult = {
  title: string;
  subtitle?: string;
  fullAddress: string;
};

export const requestLocationPermission = async () => {
  const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission denied');
  }
};

export const getCurrentPosition = async () => {
  const location = await ExpoLocation.getCurrentPositionAsync({
    accuracy: ExpoLocation.Accuracy.High,
  });
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
};

export const reverseGeocodeLocation = async (
  latitude: number,
  longitude: number
): Promise<ReverseGeocodeResult> => {
  const key = ensureGoogleApiKey();
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${key}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Unable to resolve address');
  }

  const data: { status: string; results: GoogleGeocodeResult[]; error_message?: string } = await response.json();

  if (data.status !== 'OK') {
    throw new Error(data.error_message || `Google geocoding failed (${data.status})`);
  }

  const [result] = data.results;
  if (!result) {
    throw new Error('Unable to resolve address');
  }
  return formatGoogleGeocode(result);
};

export const geocodeQuery = async (query: string): Promise<GeocodedAddress[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const key = ensureGoogleApiKey();
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(trimmed)}&key=${key}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Unable to search locations');
  }

  const data: { status: string; results: GooglePlacesResult[]; error_message?: string } = await response.json();

  if (data.status !== 'OK') {
    if (data.status === 'ZERO_RESULTS') {
      return [];
    }
    throw new Error(data.error_message || `Google places search failed (${data.status})`);
  }

  return data.results.map((item) => ({
    latitude: item.geometry.location.lat,
    longitude: item.geometry.location.lng,
    title: item.name || item.formatted_address,
    subtitle: item.formatted_address,
  }));
};

const ensureGoogleApiKey = () => {
  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error('Google Maps API key missing');
  }
  return GOOGLE_MAPS_API_KEY;
};

const formatGoogleGeocode = (result: GoogleGeocodeResult): ReverseGeocodeResult => {
  const components = result.address_components || [];
  const primary = pickFirstComponent(components, [
    'sublocality_level_1',
    'locality',
    'neighborhood',
    'premise',
    'point_of_interest',
  ]);
  const route = pickFirstComponent(components, ['route']);
  const streetNumber = pickFirstComponent(components, ['street_number']);
  const admin = pickFirstComponent(components, ['administrative_area_level_1']);
  const postal = pickFirstComponent(components, ['postal_code']);

  const title = primary || route || result.formatted_address;
  const subtitleParts = [
    streetNumber && route ? `${streetNumber} ${route}` : route,
    primary && primary !== route ? primary : undefined,
    admin,
    postal,
  ].filter(Boolean);

  return {
    title,
    subtitle: subtitleParts.join(', ') || undefined,
    fullAddress: result.formatted_address,
  };
};

const pickFirstComponent = (components: GoogleGeocodeComponent[], types: string[]) => {
  const found = components.find((component) => component.types.some((type) => types.includes(type)));
  return found?.long_name;
};

export const formatLatLngToAddress = async (latitude: number, longitude: number) => {
  const formatted = await reverseGeocodeLocation(latitude, longitude);
  return {
    ...formatted,
    latitude,
    longitude,
  };
};
