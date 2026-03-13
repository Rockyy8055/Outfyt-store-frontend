declare module 'react-native-maps' {
  import type { Component } from 'react';
  import type { ViewProps } from 'react-native';

  export type LatLng = {
    latitude: number;
    longitude: number;
  };

  export type Region = LatLng & {
    latitudeDelta: number;
    longitudeDelta: number;
  };

  export interface MapPressEvent {
    nativeEvent: {
      coordinate: LatLng;
    };
  }

  export interface MapViewProps extends ViewProps {
    provider?: any;
    initialRegion?: Region;
    region?: Region;
    onRegionChangeComplete?: (region: Region) => void;
    onPress?: (event: MapPressEvent) => void;
    showsUserLocation?: boolean;
    showsMyLocationButton?: boolean;
  }

  export default class MapView extends Component<MapViewProps> {
    animateToRegion(region: Region, duration?: number): void;
  }
  export const Marker: React.ComponentType<any>;
  export const PROVIDER_GOOGLE: any;
}

declare module 'expo-linear-gradient' {
  import type { ComponentType } from 'react';
  import type { ViewProps } from 'react-native';

  export interface LinearGradientProps extends ViewProps {
    colors: string[];
    locations?: number[];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
  }

  export const LinearGradient: ComponentType<LinearGradientProps>;
  export default LinearGradient;
}

declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';
  const value: ImageSourcePropType;
  export default value;
}

declare module 'expo-image-picker' {
  export enum MediaTypeOptions {
    All = 'All',
    Images = 'Images',
    Videos = 'Videos',
  }

  export type ImagePickerAsset = {
    uri: string;
  };

  export type ImagePickerResult = {
    canceled: boolean;
    assets?: ImagePickerAsset[];
  };

  export function launchImageLibraryAsync(options?: {
    allowsEditing?: boolean;
    aspect?: [number, number];
    quality?: number;
    mediaTypes?: MediaTypeOptions;
  }): Promise<ImagePickerResult>;
}

declare module '@react-native-async-storage/async-storage' {
  export type AsyncStorageStatic = {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
    clear(): Promise<void>;
    multiGet(keys: readonly string[]): Promise<[string, string | null][]>;
    multiSet(keyValuePairs: readonly [string, string][]): Promise<void>;
  };

  const AsyncStorage: AsyncStorageStatic;
  export default AsyncStorage;
}
