import Constants from 'expo-constants';

type ExtraConfig = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  googleMapsApiKey?: string;
  productImageBucket?: string;
};

type EnvConfig = Required<Pick<ExtraConfig, 'supabaseUrl' | 'supabaseAnonKey'>> & {
  googleMapsApiKey?: string;
  productImageBucket: string;
  isMock: boolean;
};

function resolveExtra(): ExtraConfig {
  const expoConfig = Constants.expoConfig as unknown as { extra?: ExtraConfig } | undefined;
  const manifest = (Constants.manifest2 ?? Constants.manifest) as { extra?: ExtraConfig } | undefined;
  return {
    supabaseUrl: expoConfig?.extra?.supabaseUrl ?? manifest?.extra?.supabaseUrl,
    supabaseAnonKey: expoConfig?.extra?.supabaseAnonKey ?? manifest?.extra?.supabaseAnonKey,
    googleMapsApiKey: expoConfig?.extra?.googleMapsApiKey ?? manifest?.extra?.googleMapsApiKey,
    productImageBucket: expoConfig?.extra?.productImageBucket ?? manifest?.extra?.productImageBucket
  };
}

const FALLBACK_SUPABASE_URL = 'https://placeholder.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'supabase-anon-key-not-set';
const FALLBACK_PRODUCT_BUCKET = 'product-images';

export function getEnv(): EnvConfig {
  const { supabaseUrl, supabaseAnonKey, googleMapsApiKey, productImageBucket } = resolveExtra();

  const isMock = !supabaseUrl || !supabaseAnonKey;

  if (isMock) {
    console.warn(
      'Supabase credentials are not configured. Using placeholder values. Set SUPABASE_URL and SUPABASE_ANON_KEY in app.config.ts extra for full functionality.'
    );
  }

  return {
    supabaseUrl: supabaseUrl ?? FALLBACK_SUPABASE_URL,
    supabaseAnonKey: supabaseAnonKey ?? FALLBACK_SUPABASE_ANON_KEY,
    productImageBucket: productImageBucket ?? FALLBACK_PRODUCT_BUCKET,
    googleMapsApiKey,
    isMock
  };
}

export const env = getEnv();
