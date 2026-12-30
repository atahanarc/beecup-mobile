import {suggest} from '../../services/discovery';
import Offers from '../../components/Offers';
import {useFavorites} from '../../services/useFavorites';
import {useCart} from '../../context/CartContext';
import {filterMenu, productFromPanel, saleInventory, type Product} from '../../services/catalogue';
import {recordFailure} from '../../services/diagnostics';
import { ProductPhoto } from '../../components/ProductPhoto';
import HomeTop from '../../components/HomeTop';
import {picks,pickMeals} from '../../services/home';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { Apple, Heart, Coffee, Salad, Sandwich, Search, Sparkles, Star, Utensils } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../firebase';
import { setAssistantMenu } from '../../services/menuAssistant';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

const EMPTY_STOCK:Record<string,number>={};
const CATEGORIES = [
  { id: "Tümü", label: "Tümü", Icon: Utensils },
  { id: "Çok Sevilenler", label: "Popüler", Icon: Star },
  { id: "Sana özel", label: "Sana özel", Icon: Sparkles },
  { id: "Favorilerim", label: "Favoriler", Icon: Heart },
  { id: "Bowl", label: "Bowl", Icon: Salad },
  { id: "Salata", label: "Salata", Icon: Utensils },
  { id: "Wrap", label: "Wrap", Icon: Sandwich },
  { id: "Atıştırmalık", label: "Atıştırmalık", Icon: Apple },
  { id: "İçecek", label: "İçecek", Icon: Coffee },
];

const HomeHeader = ({ available, stockLabel, currentUser, currentLocation, router, searchQuery, setSearchQuery, activeCat, setActiveCat, isLocationSelected, resetLocation, onSearchFocus, setSearchBarY }: any) => {
  const options=picks.filter(p=>available.some(p.match) || activeCat===p.label);
  return (
    <View>
      <View onLayout={e=>setSearchBarY(e.nativeEvent.layout.height)}>
        <HomeTop key={currentUser?.uid || 'guest'} uid={currentUser?.uid}
          location={isLocationSelected?currentLocation:undefined} stock={stockLabel} reset={resetLocation}/>
        {currentUser?.emailVerified && <Offers key={currentUser.uid} uid={currentUser.uid}/>}
        <View style={{ paddingHorizontal: 20, marginTop: 10, flexDirection:'row',alignItems:'center',justifyContent:'space-between' }}>
          <Text style={styles.sectionTitleNoPad}>Bugün ne yesem?</Text>
          <TouchableOpacity onPress={()=>router.push('/ai-chat')} style={styles.assistant}>
            <Sparkles size={17} color="#ECF39E"/><Text style={{color:'white',fontWeight:'700'}}>Asistan</Text>
          </TouchableOpacity>
        </View>
        {!!options.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,gap:8,paddingVertical:6}}>
          {options.map(({label})=>{
            const active=activeCat===label;
            return <TouchableOpacity key={label} accessibilityRole="button" accessibilityState={{selected:active}}
              onPress={()=>{setActiveCat(active?'Tümü':label);setSearchQuery('');}}
              style={{backgroundColor:active?'#193B24':'#FCECC1',borderRadius:14,paddingHorizontal:14,minHeight:44,justifyContent:'center'}}>
              <Text style={{color:active?'white':'#503C17',fontWeight:'700'}}>{label}</Text>
            </TouchableOpacity>;
          })}
        </ScrollView>}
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
          {searchQuery ? "Arama Sonuçları" : (activeCat === "Çok Sevilenler" ? "Popüler Lezzetler" : activeCat === "Tümü" ? "Tüm Ürünler" : activeCat==="Sana özel" || activeCat==="Favorilerim" || options.some(p=>p.label===activeCat)?activeCat:`${activeCat} Menüsü`)}
        </Text>
        <TouchableOpacity onPress={() => { setSearchQuery(""); setActiveCat("Tümü"); }}><Text style={{ color: '#4F772D', fontWeight: 'bold', fontSize: 12 }}>Tümü</Text></TouchableOpacity>
      </View>
    </View>
  );
}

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

  const {setMarket}=useCart();
  const [pricesVerified,setPricesVerified]=useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [stock, setStock] = useState<{id:string; items:Record<string,number>; error?:string}>();

  const [activeCat, setActiveCat] = useState("Çok Sevilenler");
  const [searchQuery, setSearchQuery] = useState("");
  const currentLocation = selectedLocationIdParam ? selectedLocationNameParam || 'Seçili Dolap' : 'Konum Seç';
  const selected = selectedLocationIdParam && stock?.id === selectedLocationIdParam ? stock : undefined;
  const locationInventory = selectedLocationIdParam ? selected?.items ?? EMPTY_STOCK : null;

  const flatListRef = React.useRef<FlatList>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  // 0. Auth Listener
  useEffect(() => {
    if (!auth) { setAuthLoading(false); return; }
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

  useEffect(() => {
    const id = selectedLocationIdParam;
    setActiveCat(id ? 'Tümü' : 'Çok Sevilenler');
    setSearchQuery('');
    flatListRef.current?.scrollToOffset({offset:0,animated:false});
  },[selectedLocationIdParam]);

  useEffect(()=>{
    const id=selectedLocationIdParam;
    setStock(undefined);
    if (!id || !db) return;
    return onSnapshot(doc(db,'locations',id), {includeMetadataChanges:true}, snapshot => {
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setStock({id,items:{},error:'Güncel stok doğrulanamadı.'});
        return;
      }
      const data = snapshot.data();
      const error = !data ? 'Bu konum bulunamadı.' : data.status === 'maintenance'
        ? 'Bu otomat bakımda.' : data.status !== 'active' ? 'Bu otomat satışa kapalı.' : undefined;
      setStock({id,items:saleInventory(data),error});
    }, error => {
      recordFailure('inventory',error);
      setStock({id,items:{},error:'Stok bilgisi alınamadı.'});
    });
  }, [selectedLocationIdParam,retry]);

  useEffect(() => {
    if (!db) { setLoading(false); return; }
    setLoading(true);
    setMenuError(false);
    return onSnapshot(collection(db,'products'),{includeMetadataChanges:true},snapshot=>{
      setPricesVerified(!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites);
      setLoading(false);
      const rows = snapshot.docs.flatMap(d=>{
        const item = productFromPanel(d.id,d.data());
        if (!item) recordFailure('record');
        return item ? [item] : [];
      });
      setProducts(rows);
      setMenuError(!snapshot.empty && !rows.length);
    },error=>{
      setLoading(false);
      recordFailure('catalogue',error);
      setProducts([]);
      setMenuError(true);
    });
  }, [retry]);

  useEffect(()=>{
    const issue=loading ? 'Menü yükleniyor…' : menuError || !pricesVerified ? 'Fiyat doğrulanamadı' :
      selectedLocationIdParam && !selected ? 'Stok kontrol ediliyor…' : selected?.error;
    setMarket({products,locationId:selectedLocationIdParam, location:selectedLocationIdParam ? currentLocation : undefined,
      inventory:selected?.items,issue});
  },[products,loading,menuError,pricesVerified,selectedLocationIdParam,currentLocation,selected,setMarket]);

  const available = React.useMemo(()=>locationInventory === null ? products :
    products.filter(p=>locationInventory[p.id]>0),[products,locationInventory]);
  useEffect(()=>{
    setAssistantMenu(loading ? null : available,loading || menuError ? null : products,selectedLocationIdParam);
    return ()=>setAssistantMenu(null);
  },[available,loading,menuError,products,selectedLocationIdParam]);
  const favorites=useFavorites(currentUser?.uid);
  const uid=currentUser?.uid;
  const [recent,remember]=useState<{uid:string;ids:string[]}>();
  useEffect(()=>{
    remember(undefined);
    if(!uid || !db)return;
    const history=query(collection(db,'users',uid,'orderHistory'),orderBy('createdAt','desc'),limit(20));
    return onSnapshot(history,{includeMetadataChanges:true},snapshot=>{
      if(auth?.currentUser?.uid!==uid || snapshot.metadata.fromCache)return;
      const ids=snapshot.docs.flatMap(d=>{
        const row=d.data();
        return row.state==='delivered' && Array.isArray(row.items)?row.items.map(line=>line.id):[];
      });
      remember({uid,ids});
    },()=>remember(undefined));
  },[uid]);
  const special=picks.some(p=>p.label===activeCat);
  const filteredProducts = activeCat==='Sana özel'?
    suggest(products,available,favorites.ids,recent && recent.uid===uid?recent.ids:[]):activeCat==='Favorilerim'?available.filter(p=>favorites.ids.includes(p.id)):special && !searchQuery.trim()?pickMeals(available,activeCat):filterMenu(available,activeCat,searchQuery);
  const resetLocation = () => router.replace('/(tabs)');
  const failure = !db ? 'Firebase ayarları eksik veya geçersiz.' : menuError
    ? 'Menü yüklenemedi.' : selected?.error;

  const renderItem = ({ item }: { item: any }) => {
    const stockQty = locationInventory ? locationInventory[item.id] : null;
    return (
      <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => {
        router.push({
          pathname: "/product/[id]",
          params: {
            id:item.id,name:item.name,price:item.price,cat:item.cat,kcal:item.kcal,
            desc:item.desc,ingredients:item.ingredients,imgPackaged:item.imgPackaged,imgPlated:item.imgPlated,
            stockQty: stockQty !== null ? stockQty : undefined
          }
        });
      }}>
        <View style={styles.imageWrapper}>
          <ProductPhoto
            uri={item.imgPackaged}
            style={styles.image}
            contentFit="cover"
            transition={500}
          />
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={favorites.ids.includes(item.id)?'Favorilerden çıkar':'Favorilere ekle'}
            accessibilityState={{selected:favorites.ids.includes(item.id)}}
            onPress={e=>{e.stopPropagation();void favorites.toggle(item.id);}}
            style={{position:'absolute',top:5,right:5,width:44,height:44,borderRadius:22,backgroundColor:'#FFFFFFEF',alignItems:'center',justifyContent:'center'}}>
            <Heart size={21} color="#315D30" fill={favorites.ids.includes(item.id)?'#315D30':'transparent'}/>
          </TouchableOpacity>
          {stockQty !== null && (
            <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: '#132A13', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>{stockQty} Kalan</Text>
            </View>
          )}
          <View style={styles.priceTag}><Text style={styles.priceText}>₺{item.price}</Text></View>
        </View>
        <View style={styles.content}>
          <Text style={styles.catText}>{item.cat}{item.macros?.protein>0?' · '+item.macros.protein+' g protein':''}</Text>
          <Text style={styles.title} >{item.name}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.kcalText}>{item.kcal ? '🔥 '+item.kcal+' kcal' : ''}</Text>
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
      <StatusBar barStyle="dark-content" />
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
              <HomeHeader key={selectedLocationIdParam || "all"}
                available={available}
                stockLabel={failure || (!selected || !pricesVerified?'Stok kontrol ediliyor…':available.length?available.length+' çeşit ürün stokta':'Stokta ürün yok')}
                currentUser={currentUser}
                currentLocation={currentLocation}
                router={router}
                searchQuery={searchQuery}
                setSearchQuery={(value:string)=>{setSearchQuery(value);if(value.trim())setActiveCat('Tümü');}}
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
            ListFooterComponent={activeCat==='Sana özel' && filteredProducts.length?
              <Text style={{padding:20,color:'#47613D'}}>Favorilerine ve son siparişlerinde teslim aldığın ürünlere göre seçildi.</Text>:undefined}
            ListEmptyComponent={
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Text style={{ color: '#999', textAlign: 'center' }}>
                  {failure || (selectedLocationIdParam && !selected ? 'Stok kontrol ediliyor…' :
                    activeCat==='Sana özel' ? !available.length?'Şu an önerilebilecek ürün yok.':'Öneri için menüden sevdiğin ürünlere kalp bırak veya başka bir otomat seç.' :
                    activeCat==='Favorilerim' ? favorites.ids.length?'Burada stokta olan favorin yok.':'Kalbe dokunarak bu cihazda favorilerine ürün ekleyebilirsin.' :
                    locationInventory ? !available.length ? 'Bu dolapta şu an stokta ürün yok.' :
                      searchQuery ? 'Bu dolapta aramana uygun ürün yok.' : 'Bu kategoride ürün kalmadı.' : 'Ürün bulunamadı.')}
                </Text>
                {!failure && available.length>0 && <TouchableOpacity onPress={()=>{setSearchQuery('');setActiveCat('Tümü')}}>
                  <Text style={{padding:14,color:'#4F772D',fontWeight:'700'}}>Tüm ürünleri göster</Text>
                </TouchableOpacity>}
                {failure && db && <TouchableOpacity onPress={()=>setRetry(v=>v+1)}>
                  <Text style={{padding:12,textAlign:'center',color:'#4F772D'}}>Yeniden dene</Text>
                </TouchableOpacity>}
              </View>
            }
          />
        )}
      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4', paddingTop: Platform.OS === 'android' ? 35 : 0 },

  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 20, marginTop: 5, marginBottom: 15, paddingHorizontal: 15, height: 50, borderRadius: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: '#333' },

  catList: { paddingHorizontal: 20, marginTop: 10, marginBottom: 16, gap: 10 },
  catBtn: { alignItems: 'center', marginRight: 5 },
  catBtnActive: { transform: [{ scale: 1.1 }] },
  iconCircle: { width: 48, height: 48, borderRadius: 30, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#f0f0f0', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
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
  title: { minHeight:36,lineHeight:18,fontSize: 14, fontWeight: 'bold', color: '#132A13', marginBottom: 4 },
  kcalText: { fontSize: 11, color: '#888' },
  assistant:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:14,minHeight:44,backgroundColor:'#284719',borderRadius:22},

});
