import { Tabs } from 'expo-router';
import { Home, MapPin, QrCode, ShoppingCart, User } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '../../context/CartContext';

function tab(title: string, Icon: typeof Home) {
  return {
    title,
    tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
      <View style={[styles.icon, focused && styles.selected]}>
        <Icon size={21} strokeWidth={focused ? 2.4 : 1.9} color={typeof color === "string" ? color : "#153F30"} />
      </View>
    ),
  };
}

export default function TabLayout() {
  const { count } = useCart();
  const bottom = Math.max(8, useSafeAreaInsets().bottom);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#134934',
      tabBarInactiveTintColor: '#596B61',
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: styles.label,
      tabBarStyle: [styles.bar, { height: 66 + bottom, paddingBottom: bottom }],
    }}>
      <Tabs.Screen name="index" options={tab('Ana Sayfa', Home)} />
      <Tabs.Screen name="beebul" options={tab('BeeBul', MapPin)} />
      <Tabs.Screen name="qr" options={{
        title: 'QR okut',
        tabBarAccessibilityLabel: 'Otomatın QR kodunu okut',
        tabBarShowLabel: false, tabBarLabel:()=>null, tabBarIconStyle:{height:52,width:52},
        tabBarIcon: ({ focused }) => (
          <View style={[styles.scan, focused && styles.scanning]}>
            <QrCode size={27} color={focused ? '#153F30' : '#FFDF8B'} />
          </View>
        ),
      }} />
      <Tabs.Screen name="cart" options={{
        ...tab('Sepetim', ShoppingCart),
        tabBarAccessibilityLabel: count ? 'Sepetim, ' + count + ' ürün' : 'Sepetim',
        tabBarBadge: count > 99 ? '99+' : count || undefined,
        tabBarBadgeStyle: styles.badge,
      }} />
      <Tabs.Screen name="profile" options={tab('Hesabım', User)} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#fff', paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#DBE6DF', elevation: 6, shadowColor: '#153F30',
    shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: -4 },
  },
  icon: { width: 44, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  selected: { backgroundColor: '#E3F1E6' },
  label: { fontWeight: '600', fontSize: 11, marginBottom: 3 },
  scan: {
    width: 52, height: 52, borderRadius: 18, backgroundColor: '#153F30',
    justifyContent: 'center', alignItems: 'center',
  },
  scanning: { backgroundColor: '#FFDB80' },
  badge: { backgroundColor: '#B33C34', color: 'white', fontSize: 11, fontWeight: '700' },
});
