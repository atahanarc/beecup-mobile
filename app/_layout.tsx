import { Stack } from 'expo-router';
import { CartProvider } from '../context/CartContext'; // Context dosyasını içe aktar

export default function RootLayout() {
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