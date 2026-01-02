import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image'; // <--- EXPO IMAGE KULLANIYORUZ
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle, ChefHat, Package, ShoppingBag, Utensils } from 'lucide-react-native';
import React, { useState } from 'react';
import { Dimensions, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useCart } from '../../context/CartContext';

const { width } = Dimensions.get('window');

// Resim URL'lerini düzelten yardımcı fonksiyon
const resolveImageUrl = (path: string) => {
  if (!path) return "https://placehold.co/150x150?text=No+Image";

  // 1. Firebase Storage URL Düzeltmesi (Expo Router parametreleri decode ettiği için link bozuluyor)
  // "/o/products/..." -> "/o/products%2F..." olarak düzeltilmeli
  if (path.includes("firebasestorage") && path.includes("/o/products/")) {
    return path.replace("/o/products/", "/o/products%2F");
  }

  if (path.startsWith('http')) return path;

  // Web sitesinin adresi (Resimler buradan çekilecek)
  const BASE_URL = "https://beecup-main.vercel.app";
  return `${BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};


export default function ProductDetail() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { addToCart } = useCart();

  const [showToast, setShowToast] = useState(false);
  const [isPlated, setIsPlated] = useState(false);

  const product = {
    id: params.id,
    name: params.name,
    price: Number(params.price),
    desc: params.desc,
    imgPackaged: resolveImageUrl(params.imgPackaged as string),
    imgPlated: resolveImageUrl(params.imgPlated as string),
    cat: params.cat,
    kcal: params.kcal,
    ingredients: params.ingredients
  };

  const stockQty = params.stockQty ? Number(params.stockQty) : null;
  const isOutOfStock = stockQty !== null && stockQty <= 0;

  const currentImage = isPlated ? product.imgPlated : product.imgPackaged;

  const handleOrder = () => {
    if (isOutOfStock) return;

    // 1. Titreşim
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // 2. Sepete Ekle
    addToCart({ ...product, img: currentImage });

    // 3. Bildirimi Göster
    setShowToast(true);

    // 4. OTOMATİK KAPATMA (1.2 Saniye Sonra)
    setTimeout(() => {
      setShowToast(false);
      router.back(); // <--- İŞTE BU SATIR SAYFAYI KAPATIR VE LİSTEYE DÖNER
    }, 1200);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4" />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

        <View style={styles.imageContainer}>
          <Image
            source={{ uri: currentImage }}
            style={styles.image}
            contentFit="cover" // resizeMode yerine contentFit
            transition={500}   // 500ms yumuşak geçiş
          />
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><ArrowLeft size={24} color="#132A13" /></TouchableOpacity>
          <View style={styles.toggleWrapper}>
            <TouchableOpacity style={[styles.toggleBtn, !isPlated && styles.toggleBtnActive]} onPress={() => { setIsPlated(false); Haptics.selectionAsync(); }}>
              <Package size={14} color={!isPlated ? "#fff" : "#666"} /><Text style={[styles.toggleText, !isPlated && styles.toggleTextActive]}>Kavanoz</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.toggleBtn, isPlated && styles.toggleBtnActive]} onPress={() => { setIsPlated(true); Haptics.selectionAsync(); }}>
              <Utensils size={14} color={isPlated ? "#fff" : "#666"} /><Text style={[styles.toggleText, isPlated && styles.toggleTextActive]}>Tabak</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{product.name}</Text>
              {stockQty !== null && (
                <Text style={{ color: stockQty < 3 ? '#E63946' : '#4F772D', fontWeight: 'bold', fontSize: 14, marginTop: 4 }}>
                  {stockQty === 0 ? "Tükendi" : `${stockQty} Adet Kaldı`}
                </Text>
              )}
            </View>
            <Text style={styles.price}>₺{product.price}</Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statBadge}><Text style={styles.statText}>🔥 {product.kcal} kcal</Text></View>
            <View style={[styles.statBadge, { backgroundColor: '#E3F2FD' }]}><Text style={[styles.statText, { color: '#1565C0' }]}>⚡ {product.cat}</Text></View>
          </View>
          <View style={styles.divider} />
          <View style={styles.sectionHeader}><ChefHat size={18} color="#4F772D" /><Text style={styles.sectionTitle}>İçindekiler</Text></View>
          <Text style={styles.desc}>{product.ingredients || product.desc}</Text>
        </View>
      </ScrollView>

      {/* TOAST BİLDİRİMİ */}
      {showToast && (
        <View style={styles.toastContainer}>
          <View style={styles.toast}>
            <CheckCircle size={24} color="#fff" />
            <View>
              <Text style={styles.toastTitle}>Sepete Eklendi</Text>
              <Text style={styles.toastSub}>Menüye dönülüyor...</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.buyBtn, isOutOfStock && { backgroundColor: '#ccc', shadowOpacity: 0 }]}
          activeOpacity={isOutOfStock ? 1 : 0.8}
          onPress={handleOrder}
        >
          <ShoppingBag size={20} color="#fff" />
          <Text style={styles.buyText}>
            {isOutOfStock ? "Tükendi 😔" : `Sepete Ekle • ₺${product.price}`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  imageContainer: { height: 420, width: width, backgroundColor: '#F7F9F4', position: 'relative', justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%', resizeMode: 'contain' },
  backBtn: { position: 'absolute', top: 50, left: 20, backgroundColor: 'rgba(255,255,255,0.9)', padding: 10, borderRadius: 50, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5, elevation: 5 },
  toggleWrapper: { position: 'absolute', bottom: 30, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.9)', padding: 4, borderRadius: 30, shadowColor: "#000", shadowOpacity: 0.1, elevation: 5 },
  toggleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 25 },
  toggleBtnActive: { backgroundColor: '#4F772D' },
  toggleText: { fontSize: 12, fontWeight: '600', color: '#666' },
  toggleTextActive: { color: '#fff', fontWeight: 'bold' },
  content: { padding: 24, borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -20, backgroundColor: '#fff', flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  title: { fontSize: 28, fontWeight: '900', color: '#132A13', flex: 1, paddingRight: 10 },
  price: { fontSize: 28, fontWeight: 'bold', color: '#4F772D' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statBadge: { backgroundColor: '#F0F5ED', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  statText: { color: '#4F772D', fontWeight: 'bold', fontSize: 12 },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },
  desc: { fontSize: 15, color: '#666', lineHeight: 24 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, paddingBottom: 30, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f0f0f0', shadowColor: "#000", shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 10 },
  buyBtn: { backgroundColor: '#4F772D', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 18, borderRadius: 20, gap: 10, shadowColor: "#4F772D", shadowOpacity: 0.3, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  buyText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  toastContainer: { position: 'absolute', bottom: 110, left: 20, right: 20, alignItems: 'center', zIndex: 999 },
  toast: { backgroundColor: '#132A13', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 10, elevation: 10, width: '100%' },
  toastTitle: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  toastSub: { color: '#ccc', fontSize: 12 }
});