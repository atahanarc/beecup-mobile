import { Tabs } from 'expo-router';
import { Home, MapPin, QrCode, ShoppingCart, User } from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useCart } from '../../context/CartContext'; // Sepet verisine buradan ulaşıyoruz

export default function TabLayout() {
  const { cart } = useCart(); // Sepet dolu mu diye bakıyoruz

  return (
    <Tabs
      screenOptions={{
        headerShown: false, 
        tabBarActiveTintColor: '#4F772D', 
        tabBarInactiveTintColor: '#A0A0A0', 
        tabBarShowLabel: true,
        
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 90 : 70, 
          paddingBottom: Platform.OS === 'ios' ? 30 : 10,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -5 },
          shadowOpacity: 0.1,
          shadowRadius: 5,
        },
        tabBarLabelStyle: { fontWeight: 'bold', fontSize: 10, marginTop: -5 }
      }}>
      
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarIcon: ({ color }) => <Home size={24} color={color} /> }} />
      <Tabs.Screen name="beebul" options={{ title: 'BeeBul', tabBarIcon: ({ color }) => <MapPin size={24} color={color} /> }} />

      {/* QR OKUT (ORTA) */}
      <Tabs.Screen
        name="qr"
        options={{
          title: '', 
          tabBarIcon: ({ focused }) => (
            <View style={styles.qrButton}>
              <QrCode size={28} color="#fff" />
            </View>
          ),
        }}
      />

      {/* SEPETİM (BİLDİRİM BALONCUĞU EKLENDİ) */}
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Sepetim',
          tabBarIcon: ({ color }) => (
            <View>
              <ShoppingCart size={24} color={color} />
              {/* Eğer sepette ürün varsa kırmızı top göster */}
              {cart.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cart.length}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />

      <Tabs.Screen name="profile" options={{ title: 'Hesabım', tabBarIcon: ({ color }) => <User size={24} color={color} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  qrButton: {
    width: 60, height: 60, backgroundColor: '#4F772D', borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Platform.OS === 'ios' ? 30 : 40,
    shadowColor: "#4F772D", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8,
    borderWidth: 4, borderColor: '#f7f9f4'
  },
  // Kırmızı Bildirim Topu Stili
  badge: {
    position: 'absolute', right: -8, top: -5,
    backgroundColor: '#E63946', borderRadius: 10, 
    width: 18, height: 18, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#fff'
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' }
});