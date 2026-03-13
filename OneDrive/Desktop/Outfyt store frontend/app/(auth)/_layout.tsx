import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="login"
        options={{ title: 'Store Owner Login', headerShown: false }}
      />
      <Stack.Screen
        name="verify-otp"
        options={{ title: 'Verify OTP', headerShown: false }}
      />
    </Stack>
  );
}
