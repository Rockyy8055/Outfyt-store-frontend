import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="store-setup"
        options={{ title: 'Store Setup', headerShown: false }}
      />
      <Stack.Screen
        name="location-picker"
        options={{ title: 'Select Location', presentation: 'modal' }}
      />
    </Stack>
  );
}
