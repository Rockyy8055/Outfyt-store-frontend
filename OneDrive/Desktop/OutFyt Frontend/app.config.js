const baseConfig = require('./app.json');

module.exports = () => {
  const env = {
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_RAZORPAY_KEY_ID: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID,
    EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
  };

  return {
    expo: {
      ...baseConfig.expo,
      scheme: 'myapp',
      env: {
        ...(baseConfig.expo?.env || {}),
        ...env,
      },
      extra: {
        ...(baseConfig.expo?.extra || {}),
        supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL,
        supabaseAnonKey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
        razorpayKeyId: env.EXPO_PUBLIC_RAZORPAY_KEY_ID,
        googleMapsApiKey: env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
  };
};
