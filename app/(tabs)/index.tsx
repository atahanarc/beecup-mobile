import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore';
import { Apple, Bell, ChevronDown, Coffee, Salad, Sandwich, Search, Star, Utensils } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, ImageBackground, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

// --- FIREBASE AYARLARI ---
const firebaseConfig = {
  apiKey: "AIzaSyAxOqxvqD72VOqCKKl-dH2I-VkUhJonslA",
  authDomain: "beecup-5ad27.firebaseapp.com",
  projectId: "beecup-5ad27",
  storageBucket: "beecup-5ad27.firebasestorage.app",
  messagingSenderId: "586223080700",
  appId: "1:586223080700:web:c72de78fefe5e884d6b379"
};

let app: any; let db: any;
try {
  if (getApps().length === 0) { app = initializeApp(firebaseConfig); } else { app = getApp(); }
  db = getFirestore(app);
} catch (error) { console.error("Firebase Error:", error); }

const CATEGORIES = [
  { id: "Çok Sevilenler", label: "Popüler", Icon: Star },
  { id: "Bowl", label: "Bowl", Icon: Salad },
  { id: "Salata", label: "Salata", Icon: Utensils },
  { id: "Wrap", label: "Wrap", Icon: Sandwich },
  { id: "Atıştırmalık", label: "Atıştırmalık", Icon: Apple },
  { id: "İçecek", label: "İçecek", Icon: Coffee },
];

const MOODS = [
  { id: "Enerji", label: "⚡ Enerji", filterTag: "Yüksek Protein" },
  { id: "Hafif", label: "🥗 Diyet", filterTag: "Diyet" },
  { id: "Vegan", label: "🌱 Vegan", filterTag: "Vegan" },
];

const HomeHeader = ({ currentLocation, router, searchQuery, setSearchQuery, activeCat, setActiveCat, handleMoodSelect }: any) => {
    return (
        <View>
          <View style={styles.header}>
            <View>
                <Text style={styles.headerSub}>Teslimat Noktası</Text>
                <TouchableOpacity style={styles.locationRow} onPress={() => router.push('/(tabs)/beebul')}>
                    <Text style={styles.locationText}>{currentLocation}</Text>
                    <ChevronDown size={18} color="#4F772D" />
                </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.bellBtn}><Bell size={20} color="#132A13" /><View style={styles.bellDot} /></TouchableOpacity>
          </View>
    
          <View style={styles.searchContainer}>
            <Search size={20} color="#999" />
            <TextInput 
                placeholder="Bowl, Salata veya İçecek ara..." 
                placeholderTextColor="#999" 
                style={styles.searchInput} 
                value={searchQuery}
                onChangeText={setSearchQuery}
            />
          </View>
    
          <View style={styles.bannerContainer}>
            <ImageBackground 
                source={{uri: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=1000'}} 
                style={styles.bannerImage}
                imageStyle={{borderRadius: 20}}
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
    
          <Text style={styles.sectionTitle}>Bugün modun ne?</Text>
          <View style={styles.moodContainer}>
            {MOODS.map(mood => {
                const isActive = activeCat === mood.id;
                return (
                    <TouchableOpacity key={mood.id} style={[styles.moodBtn, isActive && styles.moodBtnActive]} onPress={() => handleMoodSelect(mood)}>
                        <Text style={[styles.moodText, isActive && styles.moodTextActive]}>{mood.label}</Text>
                    </TouchableOpacity>
                )
            })}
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
          
          <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingHorizontal:20, marginBottom:15}}>
             <Text style={styles.sectionTitleNoPad}>
                {searchQuery ? "Arama Sonuçları" : (["Enerji", "Hafif", "Vegan"].includes(activeCat) ? `${activeCat} Seçimleri` : (activeCat === "Çok Sevilenler" ? "Popüler Lezzetler" : `${activeCat} Menüsü`))}
             </Text>
             <TouchableOpacity onPress={() => {setSearchQuery(""); setActiveCat("Çok Sevilenler");}}><Text style={{color:'#4F772D', fontWeight:'bold', fontSize:12}}>Tümü</Text></TouchableOpacity>
          </View>
        </View>
      );
}

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [activeCat, setActiveCat] = useState("Çok Sevilenler");
  const [searchQuery, setSearchQuery] = useState(""); 
  const [currentLocation, setCurrentLocation] = useState("Kanyon AVM");

  useEffect(() => { if (params.selectedLocation) setCurrentLocation(params.selectedLocation as string); }, [params.selectedLocation]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if(!db) return;
        const snap = await getDocs(collection(db, "products"));
        const data = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
        setProducts(data);
        setFilteredProducts(data.filter((p: any) => p.isPopular)); 
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  useEffect(() => {
    let result = products;
    if (searchQuery) {
        result = result.filter((p: any) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    } else {
        if (activeCat === "Çok Sevilenler") {
            result = result.filter((p: any) => p.isPopular);
        } else if (["Enerji", "Hafif", "Vegan"].includes(activeCat)) {
             const mood = MOODS.find(m => m.id === activeCat);
             if(mood) result = result.filter((p: any) => p.tags && p.tags.includes(mood.filterTag));
        } else {
            result = result.filter((p: any) => p.cat === activeCat);
        }
    }
    setFilteredProducts(result);
  }, [activeCat, products, searchQuery]);

  const handleMoodSelect = (mood: any) => {
      setSearchQuery(""); 
      setActiveCat(mood.id);
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => { router.push({ pathname: "/product/[id]", params: { ...item } }); }}>
      <View style={styles.imageWrapper}>
        <Image source={{ uri: item.imgPackaged }} style={styles.image} />
        <View style={styles.priceTag}><Text style={styles.priceText}>₺{item.price}</Text></View>
      </View>
      <View style={styles.content}>
        <Text style={styles.catText}>{item.cat}</Text>
        <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
        <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center'}}>
            <Text style={styles.kcalText}>🔥 {item.kcal} kcal</Text>
            <View style={{width:24, height:24, borderRadius:12, backgroundColor:'#F0F5ED', justifyContent:'center', alignItems:'center'}}><Text style={{color:'#4F772D', fontSize:16, lineHeight:18}}>+</Text></View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4"/>
      {/* KLAVYE ÇÖZÜMÜ BURADA: KeyboardAvoidingView */}
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{flex: 1}}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -200} // Android ayarı
      >
          {loading ? <ActivityIndicator size="large" color="#4F772D" style={{marginTop: 100}} /> : (
            <FlatList 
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
                    handleMoodSelect={handleMoodSelect} 
                />
              } 
              contentContainerStyle={{paddingBottom: 100}} 
              showsVerticalScrollIndicator={false} 
              keyboardShouldPersistTaps="handled" // Klavye açıkken tıklamaya izin ver
              keyboardDismissMode="on-drag" // Kaydırınca klavyeyi kapat
            />
          )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4', paddingTop: Platform.OS === 'android' ? 35 : 0 },
  header: { paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { fontSize: 12, color: '#888', textTransform: 'uppercase', fontWeight:'600' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationText: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },
  bellBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor:'#000', shadowOpacity:0.05 },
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
  catBtnActive: { transform: [{scale: 1.1}] },
  iconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth:1, borderColor:'#f0f0f0', shadowColor: "#000", shadowOffset: {width:0, height:2}, shadowOpacity:0.05, shadowRadius:3, elevation:2 },
  iconCircleActive: { backgroundColor: '#4F772D', borderColor:'#4F772D', shadowColor: "#4F772D", shadowOpacity:0.3, elevation:5 },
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
  kcalText: { fontSize: 11, color: '#888' }
});