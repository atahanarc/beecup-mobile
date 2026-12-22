

import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { LogBox } from 'react-native';
import { CartProvider } from '../context/CartContext'; // Context dosyasını içe aktar

// Bildirim Ayarları
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function RootLayout() {
  useEffect(() => {
    // Deprecated warnings ignore
    LogBox.ignoreLogs(['Support for defaultProps', 'MemoizedTNodeRenderer']);

  }, []);

  return (
    // İŞTE BU! Bütün uygulamayı CartProvider ile sarmalıyoruz.
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Ana Sekmeler (Tabs) */}
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="notifications" />

        {/* Ürün Detay Sayfası (Modal gibi açılsın) */}
        <Stack.Screen
          name="product/[id]"
          options={{ presentation: 'modal', title: 'Ürün Detayı', headerShown: false }}
        />
      </Stack>
    </CartProvider>
  );
}