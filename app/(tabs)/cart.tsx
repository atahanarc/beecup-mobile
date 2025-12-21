import { useRouter } from 'expo-router';
import { CreditCard, Trash2 } from 'lucide-react-native';
import React from 'react';
import { FlatList, Image, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '../../context/CartContext'; // DİKKAT: Yolu düzelttik (../ yerine ../../)

// Resim URL'lerini düzelten yardımcı fonksiyon
const resolveImageUrl = (path: string) => {
  if (!path) return "https://placehold.co/150x150?text=No+Image";
  if (path.startsWith('http')) return path;
  // Web sitesinin adresi (Resimler buradan çekilecek)
  const BASE_URL = "https://beecup-main.vercel.app";
  return `${BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

export default function CartScreen() {
  const { cart, removeFromCart, totalAmount } = useCart();
  const router = useRouter();

  const handleCheckout = () => {
    router.push("/(tabs)/qr");
  };

  if (cart.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Sepetin şu an boş 😔</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)")} style={styles.backBtn}>
          <Text style={styles.backText}>Lezzetleri Keşfet</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sepetim</Text>
      </View>

      <FlatList
        data={cart}
        keyExtractor={item => item.cartId}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Image source={{ uri: resolveImageUrl(item.img) }} style={styles.image} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.price}>₺{item.price}</Text>
            </View>
            <TouchableOpacity onPress={() => removeFromCart(item.cartId)}>
              <Trash2 size={20} color="#E63946" />
            </TouchableOpacity>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Toplam Tutar:</Text>
          <Text style={styles.totalPrice}>₺{totalAmount}</Text>
        </View>
        <TouchableOpacity style={styles.checkoutBtn} onPress={handleCheckout}>
          <Text style={styles.btnText}>Sepeti Onayla & Öde</Text>
          <CreditCard size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  header: { padding: 20, backgroundColor: '#fff', paddingTop: 50 }, // Tab olduğu için padding
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#132A13' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#888', marginBottom: 20 },
  backBtn: { padding: 15, backgroundColor: '#4F772D', borderRadius: 12 },
  backText: { color: '#fff', fontWeight: 'bold' },
  item: { flexDirection: 'row', backgroundColor: '#fff', padding: 15, borderRadius: 16, marginBottom: 15, alignItems: 'center', shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  image: { width: 60, height: 60, borderRadius: 10, marginRight: 15 },
  info: { flex: 1 },
  name: { fontWeight: 'bold', fontSize: 16, color: '#132A13' },
  price: { color: '#4F772D', fontWeight: 'bold', marginTop: 4 },
  footer: { backgroundColor: '#fff', padding: 25, borderTopLeftRadius: 30, borderTopRightRadius: 30, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 10, elevation: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#666' },
  totalPrice: { fontSize: 24, fontWeight: '900', color: '#132A13' },
  checkoutBtn: { backgroundColor: '#4F772D', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 18, borderRadius: 16, gap: 10 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});