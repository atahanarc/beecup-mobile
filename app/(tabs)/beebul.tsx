import {recordFailure} from '../../services/diagnostics';
import * as Location from 'expo-location';
import { openBrowserAsync } from 'expo-web-browser';
import { nearby, pinGroups, zoomChanged } from '../../services/locations';
import { useRouter, useFocusEffect, useIsFocused } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { LocateFixed, Navigation, Zap } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, Dimensions, FlatList, Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View ,TextInput} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import {access,days} from '../../services/access';
import {useCart} from '../../context/CartContext';
import {useFavorites} from '../../services/useFavorites';
import {saleInventory,normalized} from '../../services/catalogue';
import {auth, db } from '../../firebase';

const { width } = Dimensions.get('window');
const padding={top:100,right:0,bottom:225,left:0};
const initialRegion={latitude:41.0082,longitude:28.9784,latitudeDelta:0.1,longitudeDelta:0.1};
type PinGroup=ReturnType<typeof pinGroups>[number];
const VenuePin=React.memo(function VenuePin({group,active,open}:{
  group:PinGroup;active:boolean;open:(g:PinGroup)=>void;
}) {
  const {pin,members}=group;
  return <Marker coordinate={{latitude:pin.latitude,longitude:pin.longitude}}
    accessibilityLabel={members.length>1 ? members.length+' otomat' : pin.name}
    onPress={()=>open(group)}>
    <View style={[styles.marker,active && styles.markerActive]}>
      {members.length>1 ? <Text style={[styles.distText,{width:24,lineHeight:24,textAlign:'center'}]}>{members.length}</Text> :
        <Image source={require('../../assets/images/icon.png.png')} style={styles.markerIcon}/>}
    </View>
  </Marker>;
});

export default function BeeBulScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const flatListRef = useRef<FlatList>(null);

  const [rows, setRows] = useState<({id:string} & Record<string,unknown>)[]>([]);
  const [failed,setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const focused=useIsFocused();
  const [ready,setReady]=useState(false);
  const [span,setSpan]=useState({latitude:0.1,longitude:0.1});
  const [group,setGroup]=useState<string[]>([]);
  const request=useRef(0);
  const [located,setLocated]=useState(0);
  const touched=useRef(false);
  const onMapTouch=React.useCallback(()=>{ touched.current=true; },[]);
  const updateZoom=React.useCallback((region:typeof initialRegion)=>{
    const next={latitude:region.latitudeDelta,longitude:region.longitudeDelta};
    setSpan(old=>zoomChanged(old,next) ? next : old);
  },[]);
  const manual=useRef('');
  const locations = React.useMemo(()=>nearby(rows,userLocation?.coords || null),[rows,userLocation]);
  const pins=React.useMemo(()=>pinGroups(locations,span,width,Dimensions.get('window').height*0.58),[locations,span]);
  const refreshData = async () => {
    setFailed(false);
    setLoading(true);
    try {
      if (!db) throw Error("Firebase");
      const snapshot = await getDocs(collection(db,'locations'));
      setRows(snapshot.docs.map(d=>({...d.data(),id:d.id})));
    } catch (error) {
      recordFailure('locations',error);
      setRows([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const locate=React.useCallback(async (explicit=false)=>{
    const ticket=++request.current;
    manual.current='';
    touched.current=false;
    try {
      let result=await Location.getForegroundPermissionsAsync();
      if(ticket!==request.current) return;
      if(result.status==='undetermined' || (explicit && result.canAskAgain && !result.granted))
        result=await Location.requestForegroundPermissionsAsync();
      if(ticket!==request.current) return;
      if(!result.granted) {
        setUserLocation(null);
        if(explicit) Alert.alert('Konum izni kapalı','Adreslerden seçim yapabilir veya ayarlardan izin verebilirsin.',[
          {text:'Kapat'},{text:'Ayarlar',onPress:()=>void Linking.openSettings()}]);
        return;
      }
      const cached=explicit ? null : await Location.getLastKnownPositionAsync({maxAge:15000,requiredAccuracy:75}).catch(()=>null);
      if(ticket!==request.current) return;
      const here=cached ?? await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      if(ticket===request.current) setUserLocation(here);
    } catch {
      if(ticket!==request.current) return;
      setUserLocation(null);
      if(explicit) Alert.alert('Konum alınamadı','Adres listesinden seçim yapabilirsin.');
    } finally {
      if(ticket===request.current) setLocated(ticket);
    }
  },[]);
  useFocusEffect(React.useCallback(()=>{
    void refreshData();
    void locate();
    return ()=>{ request.current++; setGroup([]); };
  },[locate]));

  useEffect(()=>{
    if(located!==request.current || !focused || !locations.length || (!ready && Platform.OS==='ios')) return;
    const index=Math.max(0,locations.findIndex(l=>l.id===manual.current));
    setSelectedIndex(index);
    flatListRef.current?.scrollToOffset({offset:index*width,animated:false});
    const first=locations[index];
    if(!first.valid || touched.current || manual.current) return;
    const point={latitude:first.latitude,longitude:first.longitude};
    if(userLocation && !manual.current && first.distanceVal>0.25) {
      const {latitude,longitude}=userLocation.coords;
      mapRef.current?.fitToCoordinates([point,{latitude,longitude}],{animated:false,edgePadding:{top:42,bottom:42,left:46,right:46}});
    } else mapRef.current?.animateToRegion({...point,latitudeDelta:0.009,longitudeDelta:0.009},180);
  },[locations,ready,focused,userLocation,located]);

  const snapToLocation = React.useCallback((index: number) => {
    const loc = locations[index];
    if (!loc || !mapRef.current) return;
    manual.current=loc.id;
    if (!loc.valid) { setSelectedIndex(index); return; }

    mapRef.current.animateToRegion({
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 220);
    setSelectedIndex(index);
  },[locations]);

  const openPin=React.useCallback(({pin,members}:PinGroup)=>{
    if(members.length>1) return setGroup(members.map(m=>m.id));
    const index=locations.indexOf(pin);
    if(index<0) return;
    flatListRef.current?.scrollToOffset({offset:index*width,animated:false});
    snapToLocation(index);
  },[locations,snapToLocation]);

  const onMomentumScrollEnd = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / width);
    if (index !== selectedIndex && index >= 0 && index < locations.length) {
      snapToLocation(index);
    }
  };

  function openMaps(url:string) {
    Linking.openURL(url).catch(()=>Alert.alert('Yol tarifi açılamadı.'));
  }

  const renderCard = React.useCallback(({ item }: { item: any }) => (
    <View style={styles.cardContainer}>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => {
          router.push({
            pathname: '/(tabs)',
            params: { selectedLocationId: item.id, selectedLocationName: item.name }
          });
        }}
      >
        <View style={styles.cardContent}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardAddress} numberOfLines={2}>{item.address}</Text>
            </View>
            {!!item.distance && <View style={styles.distBadge}>
              <Text style={styles.distText}>{item.distance}</Text>
            </View>}
          </View>

          <View style={styles.cardFooter}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[styles.statusDot, { backgroundColor: item.status === 'active' ? '#4CAF50' : '#FFC107' }]} />
              <Text style={{ fontSize: 12, color: '#555' }}>{access(item).label}</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => openMaps(item.url)}>
                <Navigation size={18} color="#4F772D" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.selectBtn}
                onPress={() => {
                  router.push({
                    pathname: '/(tabs)',
                    params: { selectedLocationId: item.id, selectedLocationName: item.name }
                  });
                }}
              >
                <Text style={styles.selectBtnText}>Seç</Text>
                <Zap size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  ),[router]);

  // The Android build has no paid Maps SDK key. Reuse the web map and
  // route directly to Google Maps from each native venue row.
  const [showList,setShowList]=useState(false);
  const [term,setTerm]=useState('');
  const [filters,filter]=useState<string[]>([]);
  const [details,expand]=useState('');
  const {market}=useCart();
  const fav=useFavorites(auth?.currentUser?.uid,'venues');
  const [clock,tick]=useState(Date.now);
  React.useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(timer);},[]);
  if (Platform.OS !== 'ios'||showList) {
    const match=locations.map(item=>{
      const row=rows.find(r=>r.id===item.id)!;
      const info=access(row,clock);
      const inventory=saleInventory(row,clock);
      const available=market.products.filter(p=>inventory[p.id]>0);
      return {...item,info,row,available};
    }).filter(({name,address,row,info,available})=>
      normalized([name,address,row.floor,row.district,...available.map(p=>p.name)].join(' ')).includes(normalized(term.trim())) &&
      filters.every(f=>f==='Açık'?info.open:f==='24 saat'?row.alwaysOpen===true&&info.open:f==='Favoriler'?fav.ids.includes(row.id):f==='Stok var'?available.length>0:row.restricted===true));
    return (
    <SafeAreaView edges={['top','left','right']} style={styles.listPage}>
      <View style={styles.listTop}>
        <Text style={styles.headerTitle}>BeeBul</Text>
        <TouchableOpacity accessibilityLabel="Yakınımdakileri sırala" style={styles.myLocBtn} onPress={()=>void locate(true)}>
          <LocateFixed size={22} color="#132A13"/>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.mapLink} onPress={()=>Platform.OS==="ios"?setShowList(false):openBrowserAsync('https://www.beecupco.com/beebul')
        .catch(()=>Alert.alert('Harita açılamadı.'))}>
        <Navigation color="#ECF39E" size={20}/>
        <Text style={styles.selectBtnText}>Haritayı aç</Text>
      </TouchableOpacity>
      <TextInput placeholder="Otomat, semt veya ürün ara" accessibilityLabel="Otomat, semt veya ürün ara" value={term} onChangeText={setTerm}
        style={{borderRadius:14,padding:14,color:'#12392B',backgroundColor:'#EDF3EA'}}/>
      <View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6,paddingVertical:10}}>
        {['Açık','Stok var','Favoriler','24 saat','Kısıtlı erişim'].map(f=><TouchableOpacity key={f} accessibilityState={{selected:filters.includes(f)}}
          onPress={()=>filter(old=>old.includes(f)?old.filter(v=>v!==f):[...old,f])}
          style={{padding:13,borderRadius:18,backgroundColor:filters.includes(f)?'#FFDF8B':'#EDF3EA'}}><Text style={{color:'#12392B'}}>{f}</Text></TouchableOpacity>)}
      </ScrollView></View>
      <FlatList data={match} keyExtractor={item=>item.id} refreshing={loading} onRefresh={refreshData}
        ListEmptyComponent={loading ? <ActivityIndicator color="#4F772D"/> :
          <Text style={styles.cardAddress}>{failed ? 'Konumlar yüklenemedi. Yenilemek için aşağı çek.' : 'Eşleşen otomat yok. Aramayı veya filtreleri değiştir.'}</Text>}
        renderItem={({item})=><View style={styles.listCard}>
          <View style={styles.listRow}>
            <Text style={[styles.cardTitle,{flex:1}]}>{item.name}</Text>
            {!!item.distance && <Text style={styles.distText}>{item.distance}</Text>}
          </View>
          <Text style={styles.cardAddress}>{[item.address,String(item.row.floor||''),item.row.restricted?'Kısıtlı erişim':''].filter(Boolean).join(' · ')}</Text>
          <Text style={{color:'#164635'}}>{item.info.label}{item.available.length?' · '+item.available.length+' çeşit':''}</Text>
          <View style={{flexDirection:'row',justifyContent:'space-between'}}>
            <TouchableOpacity style={{paddingVertical:14}} onPress={()=>expand(details===item.id?'':item.id)}><Text>{details===item.id?'Gizle':'Saatler ve stok'}</Text></TouchableOpacity>
            <TouchableOpacity style={{paddingVertical:14}} onPress={()=>fav.toggle(item.id)}><Text>{fav.ids.includes(item.id)?'♥ Favoriden çıkar':'♡ Favoriye ekle'}</Text></TouchableOpacity>
          </View>
          {details===item.id && <View style={{gap:5,paddingBottom:12}}>
            {days.map((d,i)=><Text key={d}>{d} · {item.info.schedule[i]||'Belirtilmedi'}</Text>)}
            <Text style={{fontWeight:'700'}}>{item.available.map(p=>p.name).join(', ')||'Stok bilgisi yok'}</Text>
          </View>}
          <View style={styles.listRow}>
            <TouchableOpacity style={styles.routeBtn} onPress={()=>openMaps(item.url)}>
              <Navigation size={18} color="#36551F"/><Text style={styles.distText}>Yol tarifi</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectBtn} onPress={()=>router.push({
              pathname:'/(tabs)',params:{selectedLocationId:item.id,selectedLocationName:item.name}
            })}><Text style={styles.selectBtnText}>Seç</Text></TouchableOpacity>
          </View>
        </View>}/>
    </SafeAreaView>
  );
  }

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4F772D" />
        </View>
      )}

      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        onMapReady={()=>setReady(true)}
        rotateEnabled={false}
        pitchEnabled={false}
        onTouchStart={onMapTouch}
        onRegionChangeComplete={updateZoom}
        showsUserLocation={focused && !!userLocation}
        showsMyLocationButton={false}
        initialRegion={initialRegion}
        mapPadding={padding}
      >
        {pins.map(g=><VenuePin key={g.pin.id} group={g} active={g.members.includes(locations[selectedIndex])} open={openPin}/>)}
      </MapView>

      {/* Top Header */}
      <SafeAreaView style={styles.topHeader} pointerEvents="box-none">
        <TouchableOpacity style={styles.headerGlass} onPress={()=>{setReady(false);setShowList(true)}}>
          <Text style={styles.headerTitle}>BeeBul · Liste ve ara</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.myLocBtn}
          accessibilityLabel="En yakın açık otomatı göster"
          onPress={()=>void locate(true)}
        >
          <LocateFixed size={24} color="#132A13" />
        </TouchableOpacity>
      </SafeAreaView>

      <Modal visible={group.length>0} transparent animationType="fade" onRequestClose={()=>setGroup([])}>
        <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#0005'}}>
          <TouchableOpacity style={{flex:1}} accessibilityLabel="Kapat" onPress={()=>setGroup([])}/>
          <SafeAreaView edges={['bottom']} style={{maxHeight:'70%',backgroundColor:'white',padding:20,borderTopLeftRadius:24,borderTopRightRadius:24}}>
            <View style={styles.listRow}>
              <Text style={styles.headerTitle}>Bu bölgedeki otomatlar</Text>
              <TouchableOpacity hitSlop={12} onPress={()=>setGroup([])}><Text style={styles.distText}>Kapat</Text></TouchableOpacity>
            </View>
            <ScrollView>{locations.map((l,index)=>group.includes(l.id) && (
              <TouchableOpacity key={l.id} style={{paddingVertical:16,borderBottomWidth:1,borderColor:'#eee'}} onPress={()=>{
                setGroup([]);
                flatListRef.current?.scrollToOffset({offset:index*width,animated:false});
                snapToLocation(index);
              }}>
                <Text style={styles.cardTitle}>{l.name}</Text>
                <Text style={styles.cardAddress}>{[l.address,l.distance,access(l).label].filter(Boolean).join(' · ')}</Text>
              </TouchableOpacity>
            ))}</ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
      <View style={styles.bottomContainer}>
        <FlatList
          ListEmptyComponent={!loading ? <TouchableOpacity style={styles.listCard} onPress={refreshData}>
            <Text style={styles.cardAddress}>{failed ? 'Konumlar yüklenemedi. Yeniden dene.' : 'Listede kayıtlı konum yok.'}</Text>
          </TouchableOpacity> : undefined}
          getItemLayout={(_,index)=>({length:width,offset:width*index,index})}
          ref={flatListRef}
          data={locations}
          renderItem={renderCard}
          horizontal
          initialNumToRender={2}
          windowSize={3}
          pagingEnabled
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 0 }}
          onMomentumScrollEnd={onMomentumScrollEnd}
          keyExtractor={item => item.id}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  listPage:{flex:1,backgroundColor:'#F7F9F4',paddingHorizontal:18},
  listTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:18},
  listRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  listCard:{backgroundColor:'white',padding:18,borderRadius:20,marginBottom:14,borderWidth:1,borderColor:'#E4EADD'},
  mapLink:{backgroundColor:'#132A13',borderRadius:16,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:9,padding:16,marginBottom:22},
  routeBtn:{minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:4},
  container: { flex: 1, backgroundColor: '#F0F0F0' },
  map: { width: '100%', height: '100%' },
  loadingOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 999 },

  topHeader: { position: 'absolute', top: 0, left: 0, right: 0, padding: 20, flexDirection: 'row', justifyContent: 'space-between' },
  headerGlass: { backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, elevation: 5 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#132A13' },

  myLocBtn: { width: 44, height: 44, backgroundColor: '#fff', borderRadius: 22, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.15, elevation: 5 },

  bottomContainer: { position: 'absolute', bottom: 36, left: 0, right: 0 }, // Higher up

  cardContainer: { width: width, alignItems: 'center', justifyContent: 'flex-end' },
  card: {
    width: width * 0.85, // Narrower card
    backgroundColor: '#fff',
    borderRadius: 30, // More rounded
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10
  },

  cardContent: { padding: 20 },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#132A13', marginBottom: 4 },
  cardAddress: { fontSize: 13, color: '#777', marginBottom: 15, height: 'auto' },

  distBadge: { backgroundColor: '#F0F5ED', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, height: 28 },
  distText: { color: '#4F772D', fontWeight: 'bold', fontSize: 12 },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },

  iconBtn: { width: 44, height: 44, backgroundColor: '#F9F9F9', borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  selectBtn: { backgroundColor: '#4F772D', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  marker: { padding: 6, backgroundColor: '#fff', borderRadius: 20, borderWidth: 2, borderColor: '#fff', shadowColor: '#000', elevation: 5 },
  markerActive: { borderColor: '#4F772D', transform: [{ scale: 1.2 }] },
  markerIcon: { width: 24, height: 24, resizeMode: 'contain' }
});