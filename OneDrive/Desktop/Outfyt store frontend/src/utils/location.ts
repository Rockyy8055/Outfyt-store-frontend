import type { GooglePlaceDetail } from 'react-native-google-places-autocomplete';

import type { OnboardingLocation } from '../store/onboarding';

export function detailToLocation(detail: GooglePlaceDetail): OnboardingLocation | null {
  const { geometry, formatted_address, address_components } = detail;

  if (!geometry?.location) {
    return null;
  }

  const component = (type: string) =>
    address_components?.find((item: GooglePlaceDetail['address_components'][number]) =>
      item.types.includes(type)
    )?.long_name ?? null;

  const streetNumber = component('street_number');
  const route = component('route');
  const locality = component('locality') ?? component('sublocality_level_1');
  const administrativeArea = component('administrative_area_level_1');
  const postalCode = component('postal_code');
  const country = component('country');

  return {
    latitude: geometry.location.lat,
    longitude: geometry.location.lng,
    addressLine1: formatted_address ?? [streetNumber, route].filter(Boolean).join(' '),
    addressLine2: null,
    city: locality,
    state: administrativeArea,
    postalCode,
    country
  };
}

export function formatAddress(location: OnboardingLocation): string {
  const parts = [location.addressLine1, location.city, location.state, location.country]
    .filter(Boolean)
    .join(', ');
  return parts;
}
