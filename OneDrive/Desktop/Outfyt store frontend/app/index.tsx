import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '../src/providers/auth-provider';
import { useStoreProfile } from '../src/hooks/use-store-profile';

export default function Index() {
  const { user, loading } = useAuth();
  const {
    data: store,
    isLoading: storeLoading
  } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });

  if (loading || (user && storeLoading)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!store || !store.latitude || !store.longitude) {
    return <Redirect href="/(onboarding)/store-setup" />;
  }

  return <Redirect href="/(store)/dashboard" />;
}
