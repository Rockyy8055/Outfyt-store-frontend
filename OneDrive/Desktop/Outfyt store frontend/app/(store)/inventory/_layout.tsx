import { Stack } from 'expo-router';

export default function InventoryLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Inventory', headerShown: false }} />
      <Stack.Screen name="edit" options={{ title: 'Product', presentation: 'modal' }} />
      <Stack.Screen
        name="bulk-upload"
        options={{
          title: 'Bulk upload',
          headerShown: false,
          presentation: 'modal'
        }}
      />
    </Stack>
  );
}
