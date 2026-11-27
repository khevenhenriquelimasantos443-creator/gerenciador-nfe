// Variáveis EXPO_PUBLIC_* são embutidas no bundle: só valores públicos aqui.
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  paywallAtivo: process.env.EXPO_PUBLIC_PAYWALL_ENABLED === 'true',
  revenueCatIos: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  revenueCatAndroid: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
};

export const envConfigurado = Boolean(env.supabaseUrl && env.supabaseAnonKey);
