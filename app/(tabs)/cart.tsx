import { useRouter } from 'expo-router';
import { ChevronRight, MapPin, Minus, Plus, QrCode, ShoppingBag, Trash2 } from 'lucide-react-native';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProductPhoto } from '../../components/ProductPhoto';
import { useCart } from '../../context/CartContext';
import { review } from '../../services/cart';
import { walletText as money } from '../../services/rewards';

export default function CartScreen() {
  const { cart, count, removeFromCart, totalAmount, market, decrease, addToCart, blocked } = useCart();
  const router = useRouter();
  const ready = review(cart, market);
  return (
    <SafeAreaView edges={['top','left','right']} style={s.screen}>
      <FlatList
        data={cart}
        contentContainerStyle={s.list}
        keyExtractor={item => item.id}
        ListHeaderComponent={<>
          <View style={s.row}>
            <Text accessibilityRole="header" style={s.title}>Sepetim</Text>
            {count > 0 && <Text style={s.count}>{count} ürün</Text>}
          </View>
          <TouchableOpacity accessibilityRole="button" style={s.machine} onPress={()=>router.navigate('/(tabs)/beebul')}>
            <MapPin size={21} color="#164635"/>
            <View style={s.flex}>
              <Text style={s.name}>{market.location || 'Otomat seç'}</Text>
              <Text style={s.muted}>{market.location ? 'Otomatı değiştir' : 'Stok ve fiyatları kontrol et'}</Text>
            </View>
            <ChevronRight color="#164635" size={18}/>
          </TouchableOpacity>
        </>}
        ListEmptyComponent={<View style={s.empty}>
          <View style={s.bag}><ShoppingBag size={32} color="#153F30"/></View>
          <Text style={s.subtitle}>Sepetin henüz boş</Text>
          <TouchableOpacity accessibilityRole="button" onPress={()=>router.navigate('/(tabs)')} style={s.button}>
            <Text style={s.action}>Menüye git</Text>
          </TouchableOpacity>
        </View>}
        renderItem={({item})=>(
          <View style={s.card}>
            <View style={s.row}>
              <ProductPhoto uri={item.img || item.product?.imgPackaged} style={s.image} contentFit="contain"/>
              <View style={s.flex}>
                <Text style={s.name}>{item.name}</Text>
                {item.issue ? <Text style={s.warn}>{item.issue}</Text> :
                  <Text style={s.muted}>{money(item.product?.price)} / adet</Text>}
              </View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.name+' sepetten çıkar'}
                style={s.step} onPress={()=>removeFromCart(item.id)}>
                <Trash2 size={19} color="#9B402A"/>
              </TouchableOpacity>
            </View>
            <View style={s.amountRow}>
              <View style={s.counter}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.name+' azalt'} onPress={()=>decrease(item.id)} style={s.step}>
                  <Minus color="#164635" size={18}/>
                </TouchableOpacity>
                <Text accessibilityLiveRegion="polite" style={s.name}>{item.quantity}</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.name+' artır'} disabled={!item.canAdd}
                  onPress={()=>addToCart(item.id)} style={s.step}>
                  <Plus color={item.canAdd?'#164635':'#A9B6AF'} size={18}/>
                </TouchableOpacity>
              </View>
              {!item.issue && <Text style={s.price}>{money(item.cents/100)}</Text>}
            </View>
          </View>
        )}
        ListFooterComponent={count ? <View style={s.footer}>
          <View style={s.amountRow}>
            <Text style={s.light}>{blocked ? 'Geçerli ürünler' : market.location ? 'Toplam' : 'Tahmini toplam'}</Text>
            <Text style={s.total}>{market.issue ? '—' : money(totalAmount)}</Text>
          </View>
          {blocked && <Text style={s.light}>Uyarı olan ürünler toplama dahil edilmedi. Sepetini kontrol et.</Text>}
          {!blocked && <Text style={s.note}>Ücretli siparişin teslim edildiğinde +1 yıldız</Text>}
          {ready && <TouchableOpacity accessibilityRole="button" style={s.button} onPress={()=>router.push('/review')}>
            <Text style={s.action}>Siparişi incele</Text><ChevronRight size={19} color="#153F30"/>
          </TouchableOpacity>}
          <TouchableOpacity accessibilityRole="button" style={s.scan} onPress={()=>router.navigate('/(tabs)/qr')}>
            <QrCode size={20} color="#FFDF8B"/>
            <Text style={s.light}>Otomat QR kodunu tara</Text>
          </TouchableOpacity>
          <Text style={s.note}>Ödeme henüz kullanılamıyor.</Text>
        </View> : undefined}
      />
    </SafeAreaView>
  );
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#F7F9F4'},
  list:{padding:18,paddingBottom:26,flexGrow:1},
  flex:{flex:1,gap:4},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  title:{flex:1,fontSize:27,letterSpacing:-0.7,fontWeight:'800',color:'#12392B'},
  count:{backgroundColor:'#FFE5A1',color:'#52390E',fontWeight:'700',borderRadius:14,paddingHorizontal:12,paddingVertical:6},
  machine:{backgroundColor:'#E7F0E7',marginVertical:16,borderRadius:18,padding:15,flexDirection:'row',alignItems:'center',gap:10},
  empty:{alignItems:'center',gap:18,paddingVertical:48},
  bag:{width:76,height:76,borderRadius:26,backgroundColor:'#E7F0E7',alignItems:'center',justifyContent:'center'},
  subtitle:{fontSize:21,fontWeight:'800',color:'#153F30',textAlign:'center'},
  card:{backgroundColor:'#fff',borderRadius:21,padding:12,marginBottom:10,gap:7},
  image:{width:64,height:72,borderRadius:12},
  name:{color:'#153F30',fontWeight:'700',fontSize:16},
  muted:{color:'#52685B',fontSize:14},
  warn:{color:'#973B1C',fontWeight:'600'},
  amountRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8},
  counter:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#EEF4ED',borderRadius:22},
  step:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  price:{fontSize:18,fontWeight:'800',color:'#153F30'},
  footer:{borderRadius:22,padding:15,backgroundColor:'#153F30',gap:10,marginTop:4},
  light:{color:'#F1F8EF',fontSize:15,flexShrink:1},
  total:{color:'#fff',fontSize:24,fontWeight:'800'},
  button:{backgroundColor:'#FFDB80',paddingHorizontal:20,paddingVertical:14,borderRadius:16,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  action:{color:'#153F30',fontSize:17,fontWeight:'700',flexShrink:1},
  scan:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9},
  note:{fontSize:13,color:'#D5E7DA',textAlign:'center'},
});
