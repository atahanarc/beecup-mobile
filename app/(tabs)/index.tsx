import {useRestock} from '../../services/restock';
import {offer} from '../../services/cart';
import {walletText} from '../../services/rewards';
import {inWindow,sorted,sorts} from '../../services/catalogue';
import {suggest} from '../../services/discovery';
import Offers from '../../components/Offers';
import {useFavorites} from '../../services/useFavorites';
import {useCart} from '../../context/CartContext';
import {filterMenu, productFromPanel, watchSaleInventory, type Product} from '../../services/catalogue';
import {recordFailure} from '../../services/diagnostics';
import { ProductPhoto } from '../../components/ProductPhoto';
import HomeTop from '../../components/HomeTop';
import {picks,pickMeals,preferred} from '../../services/home';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { Plus, SlidersHorizontal, X, Apple, Heart, Coffee, Salad, Sandwich, Search, Sparkles, Star, Utensils } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../firebase';
import { setAssistantMenu } from '../../services/menuAssistant';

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

const HomeHeader = ({ sort,setSort,repeat,available, stockLabel, currentUser, currentLocation, router, searchQuery, setSearchQuery, activeCat, setActiveCat, isLocationSelected, resetLocation, onSearchFocus, setSearchBarY }: any) => {
  const [expanded, setExpanded] = useState(false);
  const menu=available as Product[];
  const [now,tick]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),60000);return ()=>clearInterval(timer);},[]);
  const featured=menu.filter(p=>p.headline && inWindow(p,now));
  const categories=[...CATEGORIES.slice(0,4),...(menu.some(p=>p.isNew)?[{id:'Yeni',label:'Yeni',Icon:Sparkles}]:[]),
    ...Array.from(new Set(menu.map(p=>p.cat).filter(id=>!["Tümü","Yeni","Çok Sevilenler","Favorilerim","Sana özel"].includes(id)))).map(id=>({id,label:id,Icon:CATEGORIES.find(c=>c.id===id)?.Icon??Utensils}))];
  const hasPick = picks.some(p=>p.label===activeCat);
  const options=picks.filter(p=>available.some(p.match) || activeCat===p.label);
  return (
    <View>
      <View onLayout={e=>setSearchBarY(e.nativeEvent.layout.height)}>
        <HomeTop key={'home-'+(currentUser?.uid || 'guest')} uid={currentUser?.uid}
          location={isLocationSelected?currentLocation:undefined} stock={stockLabel} reset={resetLocation}/>
        {currentUser?.emailVerified && <Offers key={'offers-'+currentUser.uid} uid={currentUser.uid}/>}
        {!!featured.length && !searchQuery && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:18,gap:10,paddingTop:10}}>
          {featured.map(p=><TouchableOpacity key={p.id} onPress={()=>router.push({pathname:'/product/[id]',params:{id:p.id}})}
            style={{backgroundColor:'#FFEDBC',width:280,borderRadius:18,overflow:'hidden',flexDirection:'row',alignItems:'center'}}>
            <ProductPhoto uri={p.cover||p.imgPlated||p.imgPackaged} contentFit="cover" style={{width:94,height:94}}/>
            <Text style={{flex:1,padding:12,fontWeight:'800',fontSize:16,color:'#173C2D'}}>{p.headline}</Text>
          </TouchableOpacity>)}
        </ScrollView>}
        {repeat && <TouchableOpacity style={{paddingHorizontal:20,paddingTop:14}} onPress={()=>router.push('/orders')}><Text style={{color:'#174832',fontWeight:'700'}}>Önceki siparişlerimden tekrar seç  →</Text></TouchableOpacity>}
      </View>
      <View style={styles.toolbar}>
        <View style={styles.searchContainer}>
          <Search size={19} color="#557064"/>
          <TextInput onFocus={onSearchFocus} accessibilityLabel="Ürün ara"
            placeholder={isLocationSelected ? "Bu otomatta ara" : "Menüde ara"}
            placeholderTextColor="#61766B" style={styles.searchInput}
            value={searchQuery} onChangeText={setSearchQuery}/>
          {!!searchQuery && <TouchableOpacity style={styles.control} accessibilityRole="button"
            accessibilityLabel="Aramayı temizle" onPress={()=>setSearchQuery('')}>
            <X size={17} color="#204B35"/>
          </TouchableOpacity>}
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="BeeCup Asistan" onPress={()=>router.push('/ai-chat')} style={styles.assistant}>
          <Sparkles size={17} color="#714C12"/><Text style={{color:'#52390E',fontWeight:'700'}}>Asistan</Text>
        </TouchableOpacity>
      </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catList}>
          {categories.map((cat) => {
            const photo=menu.find(p=>p.cat===cat.id&&p.categoryPhoto)?.categoryPhoto || menu.find(p=>p.cat===cat.id)?.imgPackaged;
            const isActive = activeCat === cat.id;
            return (
              <TouchableOpacity key={cat.id} accessibilityRole="button" accessibilityState={{selected:isActive}} style={[styles.catBtn, isActive && styles.catBtnActive]} onPress={() => { setActiveCat(cat.id); setSearchQuery(""); }}>

                  {photo?<ProductPhoto uri={photo} style={{width:30,height:30,borderRadius:15}} contentFit="cover"/>:<cat.Icon size={16} color={isActive ? "#fff" : "#39634C"} />}

                <Text style={[styles.catLabel, isActive && styles.catLabelActive]}>{cat.label}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      <View style={styles.heading}>
        <Text style={styles.sectionTitleNoPad}>
          {searchQuery ? "Arama Sonuçları" : (activeCat === "Çok Sevilenler" ? menu.some(p=>p.isPopular)?"Popüler Lezzetler":"Tüm Ürünler" : activeCat === "Yeni" ? "Yeni Lezzetler" : activeCat === "Tümü" ? "Tüm Ürünler" : activeCat==="Sana özel" || activeCat==="Favorilerim" || options.some(p=>p.label===activeCat)?activeCat:`${activeCat} Menüsü`)}
        </Text>
        {<TouchableOpacity accessibilityRole="button" accessibilityLabel="Sıralama ve beslenme filtreleri"
          accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)} style={styles.control}>
          <SlidersHorizontal size={19} color={hasPick||sort?'#946119':'#315D45'}/>
        </TouchableOpacity>}
      </View>
        {expanded && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:18,gap:8,paddingVertical:6}}>
          {sorts.map((label,i)=><TouchableOpacity key={label} accessibilityState={{selected:i===sort}} onPress={()=>setSort(i)}
            style={{backgroundColor:i===sort?'#174633':'#E5EFE6',borderRadius:18,paddingHorizontal:12,minHeight:44,justifyContent:'center'}}>
            <Text style={{color:i===sort?'white':'#174633',fontWeight:'700'}}>{label}</Text></TouchableOpacity>)}
          {options.map(({label})=>{
            const active=activeCat===label;
            return <TouchableOpacity key={label} accessibilityRole="button" accessibilityState={{selected:active}}
              onPress={()=>{setActiveCat(active?'Tümü':label);setSearchQuery('');}}
              style={{backgroundColor:active?'#193B24':'#FCECC1',borderRadius:18,paddingHorizontal:12,minHeight:44,justifyContent:'center'}}>
              <Text style={{color:active?'white':'#503C17',fontWeight:'700'}}>{label}</Text>
            </TouchableOpacity>;
          })}
        </ScrollView>}
      <View style={{height:6}}/>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const favLink=String(params.favorites??'');

  // Auth States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(!!auth);

  // No more Guest Mode state needed as we show main screen to everyone

  // Normal States
  const selectedLocationIdParam = Array.isArray(params.selectedLocationId) ? params.selectedLocationId[0] : params.selectedLocationId;
  const selectedLocationNameParam = Array.isArray(params.selectedLocationName) ? params.selectedLocationName[0] : params.selectedLocationName;

  const {setMarket,market,cart,addToCart}=useCart();
  const [sort,setSort]=useState(0);
  const [pricesVerified,setPricesVerified]=useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(!!db);
  const [menuError, setMenuError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [stock, setStock] = useState<{id:string; items:Record<string,number>; error?:string}>();

  const [activeCat, setActiveCat] = useState(favLink?"Favorilerim":selectedLocationIdParam?"Tümü":"Çok Sevilenler");
  const [searchQuery, setSearchQuery] = useState("");
  const currentLocation = selectedLocationIdParam ? selectedLocationNameParam || 'Seçili otomat' : 'Konum Seç';
  const selected = selectedLocationIdParam && stock?.id === selectedLocationIdParam ? stock : undefined;
  const locationInventory = selectedLocationIdParam ? selected?.items ?? EMPTY_STOCK : null;

  const flatListRef = React.useRef<FlatList>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  // 0. Auth Listener
  useEffect(() => {
    if (!auth) return;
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

  const [context,rememberContext]=useState({site:selectedLocationIdParam,fav:favLink});
  if(context.site!==selectedLocationIdParam || context.fav!==favLink){
    const jump=favLink && context.fav!==favLink;
    if(context.site!==selectedLocationIdParam)setStock(undefined);
    rememberContext({site:selectedLocationIdParam,fav:favLink});
    setSort(0);setActiveCat(jump?'Favorilerim':selectedLocationIdParam?'Tümü':'Çok Sevilenler');
    setSearchQuery('');
  }
  useEffect(()=>{
    flatListRef.current?.scrollToOffset({offset:0,animated:false});
  },[selectedLocationIdParam,favLink]);

  useEffect(()=>{
    const id=selectedLocationIdParam;
    if (!id || !db) return;
    let cancelExpiry:(()=>void)|undefined;
    const stop=onSnapshot(doc(db,'locations',id), {includeMetadataChanges:true}, snapshot => {
      cancelExpiry?.();
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setStock({id,items:{},error:'Güncel stok doğrulanamadı.'});
        return;
      }
      const data = snapshot.data();
      const error = !data ? 'Bu konum bulunamadı.' : data.status === 'maintenance'
        ? 'Bu otomat bakımda.' : data.status !== 'active' ? 'Bu otomat satışa kapalı.' : undefined;
      cancelExpiry=watchSaleInventory(data,items=>setStock({id,items,error}));
    }, error => {
      cancelExpiry?.();
      recordFailure('inventory',error);
      setStock({id,items:{},error:'Stok bilgisi alınamadı.'});
    });
    return ()=>{cancelExpiry?.();stop();};
  }, [selectedLocationIdParam,retry]);

  useEffect(() => {
    if (!db) return;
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
  useRestock(currentUser?.emailVerified && favorites.ready?uid:undefined,selectedLocationIdParam,pricesVerified && !selected?.error?selected?.items:undefined,favorites.ids);
  const [recent,remember]=useState<{uid:string;ids:string[]}>();
  useEffect(()=>{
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
  const choices=useFavorites(uid,'nutrition');
  const shortlist=preferred(available,choices.ids);
  const suggestions=suggest(products,shortlist,favorites.ids,recent?.uid===uid?recent?.ids??[]:[]);
  const special=picks.some(p=>p.label===activeCat);

  const base = activeCat==='Çok Sevilenler' && !available.some(p=>p.isPopular)?available:activeCat==='Yeni'?available.filter(p=>p.isNew): activeCat==='Sana özel'?
    (choices.ids.length&&!suggestions.length?shortlist:suggestions):activeCat==='Favorilerim'?available.filter(p=>favorites.ids.includes(p.id)):special && !searchQuery.trim()?pickMeals(available,activeCat):filterMenu(available,activeCat,searchQuery);
  const filteredProducts=sorted(base,sort);
  const resetLocation = () => router.replace('/(tabs)');
  const failure = !db ? 'Menüye şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene.' : menuError
    ? 'Menü yüklenemedi.' : selected?.error;

  const renderItem = ({ item }: { item: any }) => {
    const count=cart.find(l=>l.id===item.id)?.quantity??0;
    const canAdd=market.locationId===selectedLocationIdParam && offer(market,item.id,count).canAdd;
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
            contentFit="contain"
            transition={180}
          />
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={favorites.ids.includes(item.id)?'Favorilerden çıkar':'Favorilere ekle'}
            accessibilityState={{selected:favorites.ids.includes(item.id)}}
            onPress={e=>{e.stopPropagation();void favorites.toggle(item.id);}}
            style={{position:'absolute',top:5,right:5,width:44,height:44,borderRadius:22,backgroundColor:'#FFFFFFEF',alignItems:'center',justifyContent:'center'}}>
            <Heart size={21} color="#315D30" fill={favorites.ids.includes(item.id)?'#315D30':'transparent'}/>
          </TouchableOpacity>
          {stockQty !== null && (
            <View style={{ position: 'absolute', top: 7, left: 7, backgroundColor: '#132A13', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>{stockQty} adet</Text>
            </View>
          )}
        </View>
        <View style={styles.content}>
          <Text style={styles.catText}>{item.isNew?'Yeni · ':''}{item.cat}{item.grams?'  ·  '+item.grams+' g':''}</Text>
          <Text style={styles.title}>{item.name}</Text>
          <Text style={styles.kcalText}>{[item.kcal ? item.kcal+' kcal' : '',item.macros?.protein>0 ? item.macros.protein+' g protein' : ''].filter(Boolean).join(' · ')}</Text>
          <View style={styles.footer}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.priceText}>{walletText(item.price)}</Text>
            <TouchableOpacity accessibilityLabel={item.name+' sepete ekle, sepette '+count} accessibilityRole="button" disabled={!canAdd}
              style={[styles.arrow,!canAdd&&{opacity:0.4}]} onPress={e=>{e.stopPropagation();addToCart(item.id,item.imgPackaged);}}>
              {count?<Text style={{color:'white',fontWeight:'700'}}>{count}+</Text>:<Plus color="#fff" size={18}/>}</TouchableOpacity>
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
    <SafeAreaView edges={["top","left","right"]} style={styles.container}>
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
            keyExtractor={item => item.id}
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
                sort={sort} setSort={setSort} repeat={!!recent?.ids.length && recent?.uid===uid} activeCat={activeCat}
                setActiveCat={setActiveCat}

                isLocationSelected={!!locationInventory}
                resetLocation={resetLocation}
                onSearchFocus={handleSearchFocus}
                setSearchBarY={setHeaderHeight}
              />
            }
            contentContainerStyle={{ paddingBottom: 30 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListFooterComponent={activeCat==='Sana özel' && filteredProducts.length?
              <Text style={{padding:20,color:'#47613D'}}> {choices.ids.length?'Seçtiğin koşullar · '+choices.ids.join(' · '):'Favorilerin ve önceki siparişlerine göre seçildi.'}</Text>:undefined}
            ListEmptyComponent={
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Text style={{ color: '#999', textAlign: 'center' }}>
                  {failure || (selectedLocationIdParam && !selected ? 'Stok kontrol ediliyor…' :
                    activeCat==='Sana özel' ? !available.length?'Şu an önerilebilecek ürün yok.':choices.ids.length?'Bu tercihlere uygun ürün yok. Hesabım’dan tercihlerini değiştirebilirsin.':'Öneri için menüden sevdiğin ürünlere kalp bırak veya başka bir otomat seç.' :
                    activeCat==='Favorilerim' ? favorites.ids.length?'Burada stokta olan favorin yok.':'Kalbe dokunarak bu cihazda favorilerine ürün ekleyebilirsin.' :
                    locationInventory ? !available.length ? 'Bu otomatta şu an stokta ürün yok.' :
                      searchQuery ? 'Bu otomatta aramana uygun ürün yok.' : 'Bu kategoride ürün kalmadı.' : 'Ürün bulunamadı.')}
                </Text>
                {!failure && available.length>0 && <TouchableOpacity onPress={()=>{setSearchQuery('');setActiveCat('Tümü')}}>
                  <Text style={{padding:14,color:'#4F772D',fontWeight:'700'}}>Tüm ürünleri göster</Text>
                </TouchableOpacity>}
                {failure && db && <TouchableOpacity onPress={()=>{setStock(undefined);setLoading(true);setMenuError(false);setRetry(v=>v+1)}}>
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
  container: { flex: 1, backgroundColor: '#F7F9F4', paddingTop: 0 },

  toolbar: {flexDirection:'row',gap:8,marginHorizontal:18,marginTop:14},
  searchContainer: {flex:1,flexDirection:'row',alignItems:'center',backgroundColor:'#fff',paddingLeft:13,minHeight:46,borderRadius:16,borderWidth:1,borderColor:'#DEE7DE'},
  searchInput: {flex:1,marginLeft:8,fontSize:15,color:'#143A2D',minHeight:44},
  assistant: {flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:13,backgroundColor:'#FFE5A1',borderRadius:16},
  catList: {paddingHorizontal:18,paddingTop:12,gap:7},
  catBtn: {flexDirection:'row',alignItems:'center',gap:6,minHeight:44,paddingHorizontal:13,borderRadius:22,borderWidth:1,borderColor:'#DFE8DE',backgroundColor:'white'},
  catBtnActive: {backgroundColor:'#164635',borderColor:'#164635'},
  catLabel: {fontSize:13,color:'#315841',fontWeight:'600'},
  catLabelActive: {color:'white',fontWeight:'700'},
  heading: {flexDirection:'row',alignItems:'center',marginLeft:18,marginRight:8,marginTop:9,minHeight:44},
  control: {width:44,height:44,alignItems:'center',justifyContent:'center'},
  sectionTitleNoPad: {flex:1,fontSize:21,letterSpacing:-0.6,fontWeight:'800',color:'#12392B'},
  columnWrapper: {paddingHorizontal:18,gap:12},
  card: {flex:1,maxWidth:'50%',backgroundColor:'#fff',borderRadius:21,marginBottom:16,shadowColor:'#19362B',shadowOffset:{width:0,height:4},shadowOpacity:0.06,shadowRadius:9,elevation:2},
  imageWrapper: {backgroundColor:'white',borderTopLeftRadius:21,borderTopRightRadius:21,overflow:'hidden'},
  image: {width:'100%',aspectRatio:1.16,maxHeight:245},
  content: {flex:1,paddingHorizontal:12,paddingTop:5,paddingBottom:12},
  catText: {fontSize:10,letterSpacing:1.1,color:'#537551',fontWeight:'800',textTransform:'uppercase',marginBottom:4},
  title: {lineHeight:20,fontSize:16,letterSpacing:-0.3,fontWeight:'700',color:'#133629',marginBottom:5},
  kcalText: {fontSize:12,lineHeight:17,color:'#566C60',marginBottom:10},
  footer: {marginTop:'auto',flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  priceText: {flexShrink:1,fontSize:16,fontWeight:'800',color:'#12392B'},
  arrow: {minWidth:44,height:44,borderRadius:16,backgroundColor:'#194B37',alignItems:'center',justifyContent:'center'},
});
