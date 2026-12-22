import { Image } from 'expo-image'; // Optimized Image
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { Apple, Bell, ChevronDown, Coffee, MapPin, Salad, Sandwich, Search, Sparkles, Star, Utensils, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../firebase';
import { setAssistantMenu } from '../../services/menuAssistant';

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

const HomeHeader = ({ currentUser, currentLocation, router, searchQuery, setSearchQuery, activeCat, setActiveCat, isLocationSelected, resetLocation, onSearchFocus, setSearchBarY }: any) => {
  // Greeting based on time
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Günaydın ☀️" : hour < 18 ? "İyi Günler 🌤️" : "İyi Akşamlar 🌙";

  return (
    <View>
      <View onLayout={(e) => setSearchBarY && setSearchBarY(e.nativeEvent.layout.height)}>

        {/* Unified Top Section (White, Rounded) */}
        <View style={styles.topSection}>

          {/* 1. Unified Location & Action Header */}
          <View style={styles.locationHeader}>
            <View>
              <Text style={styles.headerSub}>Teslimat Noktası</Text>
              {isLocationSelected ? (
                <View style={styles.selectedPill}>
                  <MapPin size={14} color="#fff" />
                  <Text style={styles.selectedPillText} numberOfLines={1}>{currentLocation}</Text>
                  <TouchableOpacity onPress={resetLocation} style={styles.selectedPillClose}>
                    <X size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.locationRow} onPress={() => router.push('/(tabs)/beebul')}>
                  <Text style={styles.locationText}>{currentLocation}</Text>
                  <ChevronDown size={18} color="#4F772D" />
                </TouchableOpacity>
              )}
            </View>

            {/* Right Side: Bell Icon */}
            {currentUser && (
              <TouchableOpacity style={styles.bellBtn}>
                <Bell size={20} color="#132A13" />
                <View style={styles.bellDot} />
              </TouchableOpacity>
            )}
          </View>

        </View>

        {/* Banner Section (Outside Top Section) */}
        {/* HERO SECTION (Banner + Guest Actions Fused) */}
        {!isLocationSelected && (
          <View style={styles.heroContainer}>
            {/* Banner Image Part */}
            <ImageBackground
              source={{ uri: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000' }}
              style={[styles.heroImage, currentUser && { borderBottomLeftRadius: 20, borderBottomRightRadius: 20, height: 160 }]}
            >
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.heroOverlay}>
                <View style={styles.promoBadge}><Text style={styles.promoText}>%20 İNDİRİM</Text></View>
                <Text style={styles.bannerTitle}>Sağlıklı Başlangıç</Text>
                <Text style={styles.bannerSub}>İlk siparişine özel indirim seni bekliyor.</Text>
              </LinearGradient>
            </ImageBackground>

            {/* Auth Actions Part (Only if Guest) */}
            {!currentUser && (
              <View style={styles.heroAuthRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F4C3', justifyContent: 'center', alignItems: 'center' }}>
                    <Star size={20} color="#827717" fill="#827717" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#132A13' }}>Hoş Geldin!</Text>
                    <Text style={{ fontSize: 12, color: '#555' }}>Yıldız kazanmaya başla</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.miniAuthBtn, { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0' }]}
                    onPress={() => router.push({ pathname: '/(tabs)/profile', params: { mode: 'login' } })}
                  >
                    <Text style={[styles.miniAuthBtnText, { color: '#132A13' }]}>Giriş</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.miniAuthBtn, { backgroundColor: '#132A13' }]}
                    onPress={() => router.push({ pathname: '/(tabs)/profile', params: { mode: 'register' } })}
                  >
                    <Text style={[styles.miniAuthBtnText, { color: '#fff' }]}>Katıl</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}



        <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
          <Text style={styles.sectionTitleNoPad}>Kategoriler</Text>
        </View>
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
  // console.log(`[ImageDebug] Input: ${path} -> Output: ${finalUrl}`);
  return finalUrl;
};

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Auth States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // No more Guest Mode state needed as we show main screen to everyone

  // Normal States
  const selectedLocationIdParam = Array.isArray(params.selectedLocationId) ? params.selectedLocationId[0] : params.selectedLocationId;
  const selectedLocationNameParam = Array.isArray(params.selectedLocationName) ? params.selectedLocationName[0] : params.selectedLocationName;

  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeCat, setActiveCat] = useState("Çok Sevilenler");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentLocation, setCurrentLocation] = useState("Konum Seç");
  const [locationInventory, setLocationInventory] = useState<any>(null);

  const flatListRef = React.useRef<FlatList>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  // 0. Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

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
            setLocationInventory(data.inventory || {});
          } else {
            setLocationInventory({});
          }
        } catch (e) {
          console.error("Stok çekme hatası:", e);
        } finally {
          setLoading(false);
        }
      } else {
        setLocationInventory(null);
        setCurrentLocation("Konum Seç");
      }
    };
    fetchInventory();
  }, [selectedLocationIdParam, selectedLocationNameParam]);

  // 2. Ürünleri Çek
  useEffect(() => {
    let active = true;
    setAssistantMenu(null);
    const fetchData = async () => {
      try {
        if (!db) {
          setAssistantMenu([]);
          return;
        }
        const snap = await getDocs(collection(db, "products"));
        const data = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
        if (!active) return;
        setProducts(data);
        setAssistantMenu(data);
      } catch {
        if (active) setAssistantMenu([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, []);

  // 3. Filtreleme ve Arama
  useEffect(() => {
    let result = products;
    if (locationInventory !== null) {
      result = result.filter((p: any) => {
        const stock = locationInventory[p.id];
        return stock && stock > 0;
      });
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((p: any) =>
        p.name.toLowerCase().includes(q) ||
        p.cat.toLowerCase().includes(q) ||
        (p.tags && p.tags.some((t: string) => t.toLowerCase().includes(q)))
      );
    } else {
      if (activeCat === "Çok Sevilenler") {
        result = result.filter((p: any) => p.isPopular);
      } else {
        result = result.filter((p: any) => p.cat === activeCat);
      }
    }
    setFilteredProducts(result);
  }, [activeCat, products, searchQuery, locationInventory]);

  const resetLocation = () => {
    router.replace("/(tabs)");
    setLocationInventory(null);
  };

  const renderItem = ({ item }: { item: any }) => {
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

  if (authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F7F9F4' }}>
        <ActivityIndicator size="large" color="#4F772D" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4" />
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
                currentUser={currentUser}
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
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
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

  topSection: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
    marginBottom: 10
  },

  authHeader: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greetingText: { fontSize: 24, fontWeight: '900', color: '#132A13' },
  userNameText: { fontSize: 32, fontWeight: '900', color: '#132A13', marginTop: -5 },
  subGreeting: { fontSize: 13, color: '#666', fontWeight: '500' },

  guestActionContainer: { paddingHorizontal: 20, marginTop: 15 },
  authBtn: { flex: 1, paddingVertical: 12, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  authBtnText: { fontSize: 14, fontWeight: 'bold' },

  locationHeader: { paddingHorizontal: 20, marginTop: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { fontSize: 12, color: '#888', textTransform: 'uppercase', fontWeight: '600' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationText: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },

  bellBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05 },
  bellDot: { position: 'absolute', top: 10, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E63946', borderWidth: 1, borderColor: '#fff' },

  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 20, marginTop: 5, marginBottom: 15, paddingHorizontal: 15, height: 50, borderRadius: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: '#333' },

  bannerContainer: { marginHorizontal: 20, marginTop: 10, marginBottom: 20, height: 160, borderRadius: 20, overflow: 'hidden', elevation: 5, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8 },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { flex: 1, justifyContent: 'flex-end', padding: 20 },
  promoBadge: { backgroundColor: '#ECF39E', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 5 },
  promoText: { fontSize: 10, fontWeight: 'bold', color: '#132A13' },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  bannerSub: { color: '#ddd', fontSize: 14, fontWeight: '500' },

  catList: { paddingHorizontal: 20, marginTop: 10, marginBottom: 25, gap: 15 },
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
  fab: { position: 'absolute', bottom: 30, right: 20, width: 60, height: 60, borderRadius: 30, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8, zIndex: 1000 },

  // Hero Section Styles
  heroContainer: { marginHorizontal: 20, marginBottom: 20, borderRadius: 20, backgroundColor: '#fff', shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  heroImage: { width: '100%', height: 150, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  heroOverlay: { flex: 1, justifyContent: 'flex-end', padding: 20 },
  heroAuthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  miniAuthBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  miniAuthBtnText: { fontSize: 13, fontWeight: 'bold' },


  // Selected Filter Pill Styles
  selectedPill: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#4F772D',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 6,
    shadowColor: "#4F772D", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3,
    marginTop: 5
  },
  selectedPillText: { color: '#fff', fontWeight: 'bold', fontSize: 13, maxWidth: 200 },
  selectedPillClose: { backgroundColor: 'rgba(255,255,255,0.2)', padding: 4, borderRadius: 10, marginLeft: 4 }
});