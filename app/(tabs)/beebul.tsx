import {recordFailure} from '../../services/diagnostics';
import * as Location from 'expo-location';
import { openBrowserAsync } from 'expo-web-browser';
import { sortLocations } from '../../services/locations';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { LocateFixed, Navigation, Zap } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../firebase';

const { width } = Dimensions.get('window');
export default function BeeBulScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const flatListRef = useRef<FlatList>(null);

  const [rows, setRows] = useState<({id:string} & Record<string,unknown>)[]>([]);
  const [failed,setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const locations = React.useMemo(()=>sortLocations(rows,userLocation?.coords || null),[rows,userLocation]);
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

  async function locate() {
    try {
      const result = await Location.requestForegroundPermissionsAsync();
      if (result.status !== 'granted') {
        Alert.alert('Konum izni kapalı','Adresleri kullanarak yol tarifi alabilirsin.');
        return;
      }
      const here = await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      setUserLocation(here);
    } catch { Alert.alert('Konum alınamadı','Adres listesinden seçim yapabilirsin.'); }
  }

  useEffect(() => { void refreshData(); }, []);
  useEffect(()=>{
    if (!locations.length) return;
    setSelectedIndex(0);
    flatListRef.current?.scrollToOffset({offset:0,animated:false});
    const first = locations.find(row=>row.valid);
    if (first) mapRef.current?.animateToRegion({
      latitude:first.latitude, longitude:first.longitude, latitudeDelta:0.012,longitudeDelta:0.012
    });
  },[locations]);

  const snapToLocation = (index: number, data = locations) => {
    const loc = data[index];
    if (!loc || !mapRef.current) return;
    if (!loc.valid) { setSelectedIndex(index); return; }

    mapRef.current.animateToRegion({
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 1000); // 1s duration for smooth slide
    setSelectedIndex(index);
  };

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

  // The Android build has no paid Maps SDK key. Reuse the web map and
  // route directly to Google Maps from each native venue row.
  if (Platform.OS !== 'ios') return (
    <SafeAreaView edges={['top','left','right']} style={styles.listPage}>
      <View style={styles.listTop}>
        <Text style={styles.headerTitle}>BeeBul</Text>
        <TouchableOpacity accessibilityLabel="Yakınımdakileri sırala" style={styles.myLocBtn} onPress={locate}>
          <LocateFixed size={22} color="#132A13"/>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.mapLink} onPress={()=>openBrowserAsync('https://www.beecupco.com/beebul')
        .catch(()=>Alert.alert('Harita açılamadı.'))}>
        <Navigation color="#ECF39E" size={20}/>
        <Text style={styles.selectBtnText}>Haritayı aç</Text>
      </TouchableOpacity>
      <FlatList data={locations} keyExtractor={item=>item.id} refreshing={loading} onRefresh={refreshData}
        ListEmptyComponent={loading ? <ActivityIndicator color="#4F772D"/> :
          <Text style={styles.cardAddress}>{failed ? 'Konumlar yüklenemedi. Yenilemek için aşağı çek.' : 'Listede kayıtlı konum yok.'}</Text>}
        renderItem={({item})=><View style={styles.listCard}>
          <View style={styles.listRow}>
            <Text style={[styles.cardTitle,{flex:1}]}>{item.name}</Text>
            {!!item.distance && <Text style={styles.distText}>{item.distance}</Text>}
          </View>
          <Text style={styles.cardAddress}>{item.address}</Text>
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

  const renderCard = ({ item }: { item: any }) => (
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
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1000' }}
          style={styles.cardImage}
        />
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
              <Text style={{ fontSize: 12, color: '#555' }}>{item.status === 'active' ? 'Açık' : item.status === 'maintenance' ? 'Bakımda' : 'Kapalı'}</Text>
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
  );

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
        showsUserLocation={!!userLocation}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: 41.0082,
          longitude: 28.9784, // Istanbul Default
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }}
        mapPadding={{ top: 100, right: 0, bottom: 340, left: 0 }}
      >
        {locations.map((loc, index) => loc.valid && (
          <Marker
            key={loc.id}
            coordinate={{ latitude: Number(loc.latitude), longitude: Number(loc.longitude) }}
            title={loc.name}
            description={loc.address}
            onPress={() => {
              // Scroll list to this item
              flatListRef.current?.scrollToIndex({ index, animated: true });
              snapToLocation(index);
            }}
          >
            <View style={[styles.marker, selectedIndex === index && styles.markerActive]}>
              <Image source={require('../../assets/images/icon.png.png')} style={styles.markerIcon} />
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Top Header */}
      <SafeAreaView style={styles.topHeader} pointerEvents="box-none">
        <View style={styles.headerGlass}>
          <Text style={styles.headerTitle}>BeeBul 📍</Text>
        </View>
        <TouchableOpacity
          style={styles.myLocBtn}
          onPress={() => {
            if (userLocation && mapRef.current) {
              mapRef.current.animateToRegion({
                latitude: userLocation.coords.latitude,
                longitude: userLocation.coords.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01
              })
            } else {
              void locate();
            }
          }}
        >
          <LocateFixed size={24} color="#132A13" />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Bottom List */}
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
          pagingEnabled
          snapToInterval={width}
          snapToAlignment="start"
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

  bottomContainer: { position: 'absolute', bottom: 40, left: 0, right: 0 }, // Higher up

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
  cardImage: { width: '100%', height: 130, borderTopLeftRadius: 30, borderTopRightRadius: 30 }, // Image follows radius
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