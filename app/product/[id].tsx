import { offer } from '../../services/cart';
import { ProductPhoto } from '../../components/ProductPhoto';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle, MapPin, Package, ShoppingBag, Utensils } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useCart } from '../../context/CartContext';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProductDetail() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { addToCart, market, cart } = useCart();
  const id=String(params.id);
  const quote=offer(market,id,cart.find(line=>line.id===id)?.quantity ?? 0);
  const timer=React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(()=>()=>clearTimeout(timer.current),[]);

  const [showToast, setShowToast] = useState(false);
  const [isPlated, setIsPlated] = useState(false);

  const {height} = useWindowDimensions();
  const product = quote.product;
  const packaged = product?.imgPackaged ?? String(params.imgPackaged ?? '');
  const plated = product?.imgPlated ?? String(params.imgPlated ?? '');
  const canSwitch = !!packaged && !!plated && packaged !== plated;

  const stockQty = market.issue ? null : quote.stock;
  const isOutOfStock = !quote.canAdd;

  const currentImage = canSwitch && isPlated ? plated : packaged || plated;

  const handleOrder = () => {
    if (isOutOfStock || showToast) return;
    addToCart(id, currentImage);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowToast(true);
    timer.current = setTimeout(() => {
      setShowToast(false);
      router.back();
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.top}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Geri dön"
          disabled={showToast} onPress={() => router.back()} style={styles.back}>
          <ArrowLeft size={22} color="#153F30" />
        </TouchableOpacity>
        <Text numberOfLines={1} style={styles.category}>{product?.cat || params.cat || 'Menü'}</Text>
      </View>
      <ScrollView style={{flex:1}} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProductPhoto uri={currentImage} contentFit="contain" transition={180}
          accessibilityLabel={product?.name || 'Ürün fotoğrafı'}
          style={{width:'100%', height: Math.min(350, height * 0.32)}} />
        {canSwitch && (
          <View style={styles.switcher}>
            {[false,true].map(plate => {
              const active = plate === isPlated;
              const Icon = plate ? Utensils : Package;
              return (
                <TouchableOpacity key={String(plate)} accessibilityRole="button" accessibilityState={{selected:active}}
                  style={[styles.option, active && styles.active]}
                  onPress={() => { setIsPlated(plate); void Haptics.selectionAsync(); }}>
                  <Icon size={15} color={active ? '#fff' : '#365642'} />
                  <Text style={[styles.optionText, active && styles.white]}>{plate ? 'Tabak' : 'Kavanoz'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        <Text style={styles.title}>{product?.name || params.name}</Text>
        {!!market.location && (
          <View style={styles.location}>
            <MapPin size={17} color="#365642" />
            <Text style={styles.place}>{market.location}</Text>
            {stockQty !== null && !!product && (
              <Text style={[styles.stock, stockQty < 3 && styles.low]}>
                {stockQty === 0 ? 'Tükendi' : stockQty + ' adet kaldı'}
              </Text>
            )}
          </View>
        )}
        {(!!product?.kcal || !!product?.macros) && (
          <View style={styles.stats}>
            {!!product.kcal && <View style={styles.stat}>
              <Text style={styles.caption}>Enerji</Text>
              <Text style={styles.value}>{product.kcal} kcal</Text>
            </View>}
            {!!product.macros && <View style={[styles.stat, styles.honey]}>
              <Text style={styles.caption}>Protein</Text>
              <Text style={styles.value}>{product.macros.protein} g</Text>
            </View>}
          </View>
        )}
        {!!product?.desc && product.desc !== product.ingredients && <Text style={styles.body}>{product.desc}</Text>}
        {!!product?.ingredients && <View>
          <Text style={styles.subtitle}>İçindekiler</Text>
          <Text style={styles.body}>{product.ingredients}</Text>
        </View>}
      </ScrollView>
      <View style={styles.footer}>
        {!!product && !market.issue && <Text style={styles.price}>{product.price.toLocaleString('tr-TR')} ₺</Text>}
        <TouchableOpacity accessibilityRole="button" accessibilityLiveRegion="polite"
          style={[styles.buy, isOutOfStock && !showToast && styles.disabled]}
          disabled={isOutOfStock || showToast} onPress={handleOrder}>
          {showToast ? <CheckCircle size={20} color="#fff" /> : !isOutOfStock && <ShoppingBag size={19} color="#FFDF8B" />}
          <Text style={styles.buyText}>
            {showToast ? 'Sepete eklendi' : isOutOfStock ? quote.issue || 'Stok sınırına ulaştın' : 'Sepete ekle'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex:1,backgroundColor:'#fff'},
  top: {flexDirection:'row',alignItems:'center',paddingHorizontal:18,paddingVertical:5,gap:12},
  back: {width:44,height:44,borderRadius:22,backgroundColor:'#EFF5EF',alignItems:'center',justifyContent:'center'},
  category: {flex:1,fontSize:15,fontWeight:'700',color:'#365642'},
  content: {paddingHorizontal:20,gap:16,paddingBottom:28},
  switcher: {alignSelf:'center',flexDirection:'row',backgroundColor:'#EFF5EF',padding:3,borderRadius:26,maxWidth:'100%'},
  option: {flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,minHeight:44,paddingHorizontal:15,borderRadius:22,flexShrink:1},
  optionText: {fontSize:13,fontWeight:'700',color:'#365642',flexShrink:1},
  active: {backgroundColor:'#164635'},
  white: {color:'#fff'},
  title: {fontSize:27,letterSpacing:-0.7,fontWeight:'800',color:'#113B2C'},
  location: {flexDirection:'row',alignItems:'center',gap:7},
  place: {flex:1,color:'#365642',fontSize:14},
  stock: {fontSize:13,fontWeight:'700',color:'#286040',maxWidth:'45%'},
  low: {color:'#9B402A'},
  stats: {flexDirection:'row',gap:10,flexWrap:'wrap'},
  stat: {flexGrow:1,flexBasis:120,padding:15,borderRadius:18,backgroundColor:'#EAF3EA',gap:4},
  honey: {backgroundColor:'#FFF2CF'},
  caption: {fontSize:13,color:'#405441'},
  value: {fontSize:19,fontWeight:'800',color:'#163A2C'},
  subtitle: {fontSize:18,fontWeight:'700',color:'#153F30',marginBottom:6},
  body: {fontSize:15,lineHeight:23,color:'#43594D'},
  footer: {flexDirection:'row',alignItems:'center',paddingHorizontal:18,paddingVertical:12,gap:14,borderTopWidth:1,borderTopColor:'#E9EFEA'},
  price: {fontSize:22,fontWeight:'800',color:'#153F30',maxWidth:'40%'},
  buy: {flex:1,backgroundColor:'#153F30',flexDirection:'row',alignItems:'center',justifyContent:'center',minHeight:54,padding:12,borderRadius:18,gap:8},
  disabled: {backgroundColor:'#536B60'},
  buyText: {flexShrink:1,textAlign:'center',fontSize:16,fontWeight:'700',color:'#fff'},
});
