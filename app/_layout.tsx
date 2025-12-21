
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { LogBox, Platform } from 'react-native';
import { CartProvider } from '../context/CartContext'; // Context dosyasını içe aktar

// Bildirim Ayarları
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushNotificationsAsync() {
  let token;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Bildirim izni verilmedi!');
      return;
    }
    // token = (await Notifications.getExpoPushTokenAsync()).data;
    // console.log(token); // Sunucuya bu token gönderilmeli
  } else {
    console.log('Fiziksel cihazda deneyin');
  }

  return token;
}

export default function RootLayout() {
  useEffect(() => {
    // Deprecated warnings ignore
    LogBox.ignoreLogs(['Support for defaultProps', 'MemoizedTNodeRenderer']);

    // Bildirim İzni İste
    registerForPushNotificationsAsync().then(token => console.log("Push Token:", token));

  }, []);

  return (
    // İŞTE BU! Bütün uygulamayı CartProvider ile sarmalıyoruz.
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Ana Sekmeler (Tabs) */}
        <Stack.Screen name="(tabs)" />

        {/* Ürün Detay Sayfası (Modal gibi açılsın) */}
        <Stack.Screen
          name="product/[id]"
          options={{ presentation: 'modal', title: 'Ürün Detayı', headerShown: false }}
        />
      </Stack>
    </CartProvider>
  );
}