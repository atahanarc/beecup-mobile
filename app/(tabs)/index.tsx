import { Image } from 'expo-image'; // Optimized Image
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { Apple, Bell, ChevronDown, Coffee, Salad, Sandwich, Search, Sparkles, Star, Utensils, XCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../firebase'; // Merkezi config

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

const CATEGORIES = [
  { id: "Çok Sevilenler", label: "Popüler", Icon: Star },
  { id: "Bowl", label: "Bowl", Icon: Salad },
  { id: "Salata", label: "Salata", Icon: Utensils },
  { id: "Wrap", label: "Wrap", Icon: Sandwich },
  { id: "Atıştırmalık", label: "Atıştırmalık", Icon: Apple },
  { id: "İçecek", label: "İçecek", Icon: Coffee },
];

const HomeHeader = ({ currentLocation, router, searchQuery, setSearchQuery, activeCat, setActiveCat, isLocationSelected, resetLocation, onSearchFocus, setSearchBarY }: any) => {
  return (
    <View>
      <View onLayout={(e) => setSearchBarY && setSearchBarY(e.nativeEvent.layout.height)}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>Teslimat Noktası</Text>
            <TouchableOpacity style={styles.locationRow} onPress={() => router.push('/(tabs)/beebul')}>
              <Text style={styles.locationText}>{currentLocation}</Text>
              <ChevronDown size={18} color="#4F772D" />
            </TouchableOpacity>
            {isLocationSelected && (
              <TouchableOpacity onPress={resetLocation} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <XCircle size={14} color="#666" />
                <Text style={{ fontSize: 10, color: '#666', marginLeft: 2 }}>Normal Menüye Dön</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.bellBtn}><Bell size={20} color="#132A13" /><View style={styles.bellDot} /></TouchableOpacity>
        </View>

        {!isLocationSelected && (
          <View style={styles.bannerContainer}>
            <ImageBackground
              source={{ uri: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=1000' }}
              style={styles.bannerImage}
              imageStyle={{ borderRadius: 20 }}
            >
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.bannerOverlay}>
                <View>
                  <View style={styles.promoBadge}><Text style={styles.promoText}>%20 İNDİRİM</Text></View>
                  <Text style={styles.bannerTitle}>İlk Siparişe Özel</Text>
                  <Text style={styles.bannerSub}>Mobil uygulamaya hoş geldin!</Text>
                </View>
              </LinearGradient>
            </ImageBackground>
          </View>
        )}

        {isLocationSelected && (
          <View style={{ margin: 20, padding: 15, backgroundColor: '#E0F2F1', borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 24 }}>📍</Text>
            <View>
              <Text style={{ fontWeight: 'bold', color: '#004D40' }}>Konum Seçildi</Text>
              <Text style={{ fontSize: 12, color: '#00695C', marginTop: 2 }}>Sadece {currentLocation} stoklarında olan ürünleri görüyorsunuz.</Text>
            </View>
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catList}>
          {CATEGORIES.map((cat) => {
            const isActive = activeCat === cat.id;
            return (
              <TouchableOpacity key={cat.id} style={[styles.catBtn, isActive && styles.catBtnActive]} onPress={() => { setActiveCat(cat.id); setSearchQuery(""); }}>
                <View style={[styles.iconCircle, isActive && styles.iconCircleActive]}>
                  <cat.Icon size={20} color={isActive ? "#fff" : "#4F772D"} />
                </View>
                <Text style={[styles.catLabel, isActive && styles.catLabelActive]}>{cat.label}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#999" />
        <TextInput
          onFocus={onSearchFocus}
          placeholder={isLocationSelected ? "Bu dolapta ara..." : "Bowl, Salata veya İçecek ara..."}
          placeholderTextColor="#999"
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 }}>
        <Text style={styles.sectionTitleNoPad}>
          {searchQuery ? "Arama Sonuçları" : (activeCat === "Çok Sevilenler" ? "Popüler Lezzetler" : `${activeCat} Menüsü`)}
        </Text>
        <TouchableOpacity onPress={() => { setSearchQuery(""); setActiveCat("Çok Sevilenler"); }}><Text style={{ color: '#4F772D', fontWeight: 'bold', fontSize: 12 }}>Tümü</Text></TouchableOpacity>
      </View>
    </View>
  );
}

// Resim URL'lerini düzelten yardımcı fonksiyon
const resolveImageUrl = (path: string) => {
  if (!path) return "https://placehold.co/150x150?text=No+Image";
  if (path.startsWith('http')) return path;
  // Web sitesinin adresi (Resimler buradan çekilecek)
  const BASE_URL = "https://beecup-main.vercel.app";
  const finalUrl = `${BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  console.log(`[ImageDebug] Input: ${path} -> Output: ${finalUrl}`);
  return finalUrl;
};

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams(); // Params are strings or arrays of strings

  // Parametreleri güvenli bir şekilde al
  const selectedLocationIdParam = Array.isArray(params.selectedLocationId) ? params.selectedLocationId[0] : params.selectedLocationId;
  const selectedLocationNameParam = Array.isArray(params.selectedLocationName) ? params.selectedLocationName[0] : params.selectedLocationName;

  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeCat, setActiveCat] = useState("Çok Sevilenler");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentLocation, setCurrentLocation] = useState("Konum Seç");

  // Stok Sistemi
  const [locationInventory, setLocationInventory] = useState<any>(null); // null = lokasyon seçili değil

  const flatListRef = React.useRef<FlatList>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  const handleSearchFocus = () => {
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ offset: headerHeight, animated: true });
    }
  };

  // 1. Lokasyon Seçimi Değişince Stokları Çek
  useEffect(() => {
    const fetchInventory = async () => {
      if (selectedLocationIdParam) {
        setLoading(true);
        setCurrentLocation(selectedLocationNameParam || "Seçili Dolap");
        try {
          const locDoc = await getDoc(doc(db, "locations", selectedLocationIdParam));
          if (locDoc.exists()) {
            const data = locDoc.data();
            setLocationInventory(data.inventory || {}); // {prodId: 5, ... }
            console.log("Stoklar Çekildi:", data.inventory);
          } else {
            setLocationInventory({});
          }
        } catch (e) {
          console.error("Stok çekme hatası:", e);
        } finally {
          setLoading(false);
        }
      } else {
        // Lokasyon seçili değilse
        setLocationInventory(null);
        setCurrentLocation("Konum Seç"); // Varsayılan
      }
    };
    fetchInventory();
  }, [selectedLocationIdParam, selectedLocationNameParam]);

  // 2. Ürünleri Çek
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!db) return;
        const snap = await getDocs(collection(db, "products"));
        const data = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
        setProducts(data);
        // İlk başta filtreleme useEffect'i çalışacak
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  // 3. Filtreleme ve Arama (Stok dahil)
  useEffect(() => {
    let result = products;

    // A. Stok Filtresi (Eğer lokasyon seçiliyse)
    if (locationInventory !== null) {
      // Sadece stoğu 0'dan büyük olanları göster
      result = result.filter((p: any) => {
        const stock = locationInventory[p.id];
        return stock && stock > 0;
      });
    }

    // B. Arama Filtresi
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((p: any) =>
        p.name.toLowerCase().includes(q) ||
        p.cat.toLowerCase().includes(q) ||
        (p.tags && p.tags.some((t: string) => t.toLowerCase().includes(q)))
      );
    } else {
      // C. Kategori Filtresi
      if (activeCat === "Çok Sevilenler") {
        result = result.filter((p: any) => p.isPopular);
      } else {
        result = result.filter((p: any) => p.cat === activeCat);
      }
    }
    setFilteredProducts(result);
  }, [activeCat, products, searchQuery, locationInventory]);

  const resetLocation = () => {
    router.replace("/(tabs)"); // Parametreleri temizle
    setLocationInventory(null);
  };

  const renderItem = ({ item }: { item: any }) => {
    // Seçili lokasyon varsa o lokasyondaki stoğu bul
    const stockQty = locationInventory ? locationInventory[item.id] : null;

    return (
      <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => {
        router.push({
          pathname: "/product/[id]",
          params: {
            ...item,
            stockQty: stockQty !== null ? stockQty : undefined
          }
        });
      }}>
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: resolveImageUrl(item.imgPackaged) }}
            style={styles.image}
            contentFit="cover"
            transition={500}
          />
          {stockQty !== null && (
            <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: '#132A13', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>{stockQty} Kalan</Text>
            </View>
          )}
          <View style={styles.priceTag}><Text style={styles.priceText}>₺{item.price}</Text></View>
        </View>
        <View style={styles.content}>
          <Text style={styles.catText}>{item.cat}</Text>
          <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.kcalText}>🔥 {item.kcal} kcal</Text>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#F0F5ED', justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: '#4F772D', fontSize: 16, lineHeight: 18 }}>+</Text></View>
          </View>
        </View>
      </TouchableOpacity>
    )
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4" />
      {/* KLAVYE ÇÖZÜMÜ BURADA: KeyboardAvoidingView */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {loading ? <ActivityIndicator size="large" color="#4F772D" style={{ marginTop: 100 }} /> : (
          <FlatList
            ref={flatListRef}
            data={filteredProducts}
            renderItem={renderItem}
            keyExtractor={item => item.id ? item.id.toString() : Math.random().toString()}
            numColumns={2}
            columnWrapperStyle={styles.columnWrapper}
            ListHeaderComponent={
              <HomeHeader
                currentLocation={currentLocation}
                router={router}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                activeCat={activeCat}
                setActiveCat={setActiveCat}

                isLocationSelected={!!locationInventory}
                resetLocation={resetLocation}
                onSearchFocus={handleSearchFocus}
                setSearchBarY={setHeaderHeight}
              />
            }
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled" // Klavye açıkken tıklamaya izin ver
            keyboardDismissMode="on-drag" // Kaydırınca klavyeyi kapat
            ListEmptyComponent={
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Text style={{ color: '#999', textAlign: 'center' }}>
                  {locationInventory ? "Bu dolapta bu kategoride ürün kalmamış. 😔" : "Ürün bulunamadı."}
                </Text>
              </View>
            }
          />
        )}
      </KeyboardAvoidingView>

      {/* AI Floating Action Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push('/ai-chat')}
        style={styles.fab}
      >
        <LinearGradient
          colors={['#132A13', '#4F772D']}
          style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', borderRadius: 30 }}
        >
          <Sparkles size={24} color="#ECF39E" />
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4', paddingTop: Platform.OS === 'android' ? 35 : 0 },
  header: { paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { fontSize: 12, color: '#888', textTransform: 'uppercase', fontWeight: '600' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationText: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },
  bellBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05 },
  bellDot: { position: 'absolute', top: 10, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E63946', borderWidth: 1, borderColor: '#fff' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 20, marginTop: 15, paddingHorizontal: 15, height: 50, borderRadius: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: '#333' },
  bannerContainer: { marginHorizontal: 20, marginTop: 20, marginBottom: 20, height: 160, borderRadius: 20, overflow: 'hidden', elevation: 5, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8 },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { flex: 1, justifyContent: 'flex-end', padding: 20 },
  promoBadge: { backgroundColor: '#ECF39E', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 5 },
  promoText: { fontSize: 10, fontWeight: 'bold', color: '#132A13' },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  bannerSub: { color: '#ddd', fontSize: 14, fontWeight: '500' },
  moodContainer: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 20 },
  moodBtn: { flex: 1, backgroundColor: '#fff', paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  moodBtnActive: { backgroundColor: '#132A13', borderColor: '#132A13' },
  moodText: { fontSize: 12, fontWeight: 'bold', color: '#666' },
  moodTextActive: { color: '#fff' },
  catList: { paddingHorizontal: 20, marginBottom: 25, gap: 15 },
  catBtn: { alignItems: 'center', marginRight: 5 },
  catBtnActive: { transform: [{ scale: 1.1 }] },
  iconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#f0f0f0', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  iconCircleActive: { backgroundColor: '#4F772D', borderColor: '#4F772D', shadowColor: "#4F772D", shadowOpacity: 0.3, elevation: 5 },
  catLabel: { fontSize: 12, color: '#888', fontWeight: '600' },
  catLabelActive: { color: '#4F772D', fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#132A13', paddingHorizontal: 20, marginBottom: 10 },
  sectionTitleNoPad: { fontSize: 18, fontWeight: '900', color: '#132A13' },
  columnWrapper: { justifyContent: 'space-between', paddingHorizontal: 20 },
  card: { backgroundColor: '#fff', borderRadius: 20, marginBottom: 20, width: CARD_WIDTH, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 4 },
  imageWrapper: { position: 'relative' },
  image: { width: '100%', height: 150, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  priceTag: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  priceText: { fontSize: 14, fontWeight: '900', color: '#132A13' },
  content: { padding: 12 },
  catText: { fontSize: 10, color: '#90A955', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 2 },
  title: { fontSize: 15, fontWeight: 'bold', color: '#132A13', marginBottom: 4 },
  kcalText: { fontSize: 11, color: '#888' },
  fab: { position: 'absolute', bottom: 30, right: 20, width: 60, height: 60, borderRadius: 30, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8, zIndex: 1000 }
});