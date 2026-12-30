import { review } from '../../services/cart';
import { ProductPhoto } from '../../components/ProductPhoto';
import { useRouter } from 'expo-router';
import { Trash2, Minus, Plus, QrCode } from 'lucide-react-native';
import React from 'react';
import { FlatList, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '../../context/CartContext'; // DİKKAT: Yolu düzelttik (../ yerine ../../)

const money=(amount:number)=>'₺'+amount.toLocaleString('tr-TR',{maximumFractionDigits:2});
export default function CartScreen() {
  const { cart, removeFromCart, totalAmount, market, decrease, addToCart, blocked } = useCart();
  const router = useRouter();

  const ready=review(cart,market);
  if (cart.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Sepetin şu an boş</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)")} style={styles.backBtn}>
          <Text style={styles.backText}>Lezzetleri Keşfet</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top','left','right']} style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sepetim</Text>
        <TouchableOpacity onPress={()=>router.navigate('/(tabs)/beebul')} style={{paddingTop:12}}>
          <Text style={{color:'#4F772D',fontWeight:'700'}}>{market.location || 'Stok kontrolü için otomat seç'}  ›</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={cart}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <ProductPhoto uri={item.img} style={styles.image} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              {item.issue ? <Text style={{color:'#9A4020',marginTop:4}}>{item.issue}</Text> :
                <Text style={styles.price}>{money(item.cents/100)}</Text>}
              <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
                <TouchableOpacity accessibilityLabel={item.name+' azalt'} onPress={()=>decrease(item.id)} style={styles.step}>
                  <Minus color="#36571F" size={18}/>
                </TouchableOpacity>
                <Text style={{minWidth:36,textAlign:'center',fontWeight:'700'}}>{item.quantity}</Text>
                <TouchableOpacity accessibilityLabel={item.name+' artır'} disabled={!item.canAdd}
                  onPress={()=>addToCart(item.id)} style={[styles.step,!item.canAdd && {opacity:0.35}]}>
                  <Plus color="#36571F" size={18}/>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity accessibilityLabel={item.name+' sepetten çıkar'} style={styles.step} onPress={() => removeFromCart(item.id)}>
              <Trash2 size={20} color="#E63946" />
            </TouchableOpacity>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{blocked ? 'Geçerli ürünler' : market.location ? 'Toplam' : 'Tahmini toplam'}</Text>
          <Text style={styles.totalPrice}>{market.issue ? '—' : money(totalAmount)}</Text>
        </View>
        {blocked && <Text style={{color:'#9A4020',textAlign:'center',marginBottom:8}}>Uyarı olan ürünler toplama dahil edilmedi.</Text>}
        {ready && <TouchableOpacity style={styles.checkoutBtn} onPress={()=>router.push('/review')}>
          <Text style={styles.btnText}>Siparişi incele</Text>
        </TouchableOpacity>}
        <TouchableOpacity style={[styles.checkoutBtn,{marginBottom:8},ready && {backgroundColor:'#fff',padding:12}]} onPress={()=>router.navigate('/(tabs)/qr')}>
          <QrCode size={21} color={ready ? "#36571F" : "#fff"}/>
          <Text style={[styles.btnText,ready && {color:"#36571F",fontSize:15}]}>Otomat QR kodunu tara</Text>
        </TouchableOpacity>
        <Text style={{color:'#535D50',textAlign:'center'}}>Ödeme henüz kullanılamıyor.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  header: { padding: 20, backgroundColor: '#fff', paddingTop: 12 }, // Tab olduğu için padding
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#132A13' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#888', marginBottom: 20 },
  backBtn: { padding: 15, backgroundColor: '#4F772D', borderRadius: 12 },
  backText: { color: '#fff', fontWeight: 'bold' },
  item: { flexDirection: 'row', backgroundColor: '#fff', padding: 15, borderRadius: 16, marginBottom: 15, alignItems: 'center', shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  image: { width: 60, height: 60, borderRadius: 10, marginRight: 15 },
  step:{width:44,height:44,alignItems:'center',justifyContent:'center',backgroundColor:'#F2F6ED',borderRadius:22},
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