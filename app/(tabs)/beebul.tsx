import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { LocateFixed, Navigation, Zap } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../firebase';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width;
const CARD_SPACING = 0;

// Haversine Formülü (İki nokta arası mesafe)
const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Dünya yarıçapı (km)
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return d;
};

export default function BeeBulScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const flatListRef = useRef<FlatList>(null);

  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const refreshData = async () => {
    try {
      // 1. Konum İzni
      let { status } = await Location.requestForegroundPermissionsAsync();
      let currentUserLocation = null;
      if (status === 'granted') {
        currentUserLocation = await Location.getCurrentPositionAsync({});
        setUserLocation(currentUserLocation);
      } else {
        Alert.alert("Konum İzni", "Size en yakın şubeyi göstermek için konuma ihtiyacımız var.");
      }

      // 2. Veritabanından Lokasyonlar
      const querySnapshot = await getDocs(collection(db, "locations"));
      let locs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // 3. Mesafe Hesapla
      if (currentUserLocation) {
        locs = locs.map((loc: any) => {
          const lat = parseFloat(loc.latitude || loc.lat);
          const lon = parseFloat(loc.longitude || loc.lng || loc.long);
          if (!isNaN(lat) && !isNaN(lon)) {
            const dist = getDistanceFromLatLonInKm(
              currentUserLocation.coords.latitude,
              currentUserLocation.coords.longitude,
              lat,
              lon
            );
            return {
              ...loc,
              latitude: lat,
              longitude: lon,
              distanceVal: dist,
              distance: dist < 1 ? `${(dist * 1000).toFixed(0)}m` : `${dist.toFixed(1)}km`
            };
          }
          return { ...loc, latitude: 0, longitude: 0 };
        });
        locs.sort((a: any, b: any) => (a.distanceVal || 99999) - (b.distanceVal || 99999));
      }

      setLocations(locs);

      // İlk yüklemede haritayı ortala
      if (locs.length > 0 && mapRef.current) {
        // setTimeout to allow map to load
        setTimeout(() => {
          snapToLocation(0, locs);
        }, 1000);
      }

    } catch (error) {
      console.error("Hata:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const snapToLocation = (index: number, data = locations) => {
    const loc = data[index];
    if (!loc || !mapRef.current) return;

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

  const openMaps = (lat: number, lng: number, label: string) => {
    const scheme = Platform.select({ ios: 'maps:0,0?q=', android: 'geo:0,0?q=' });
    const latLng = `${lat},${lng}`;
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`
    });
    if (url) Linking.openURL(url);
  };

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
            <View style={styles.distBadge}>
              <Text style={styles.distText}>{item.distance}</Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[styles.statusDot, { backgroundColor: item.status === 'active' ? '#4CAF50' : '#FFC107' }]} />
              <Text style={{ fontSize: 12, color: '#555' }}>{item.status === 'active' ? 'Açık' : 'Kapalı'}</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => openMaps(item.latitude, item.longitude, item.name)}>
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
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        showsUserLocation={true}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: 41.0082,
          longitude: 28.9784, // Istanbul Default
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }}
        mapPadding={{ top: 100, right: 0, bottom: 340, left: 0 }}
      >
        {locations.map((loc, index) => (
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
              refreshData();
            }
          }}
        >
          <LocateFixed size={24} color="#132A13" />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Bottom List */}
      <View style={styles.bottomContainer}>
        <FlatList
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
  container: { flex: 1, backgroundColor: '#F0F0F0' },
  map: { width: '100%', height: '100%' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 999 },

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