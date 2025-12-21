import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { MapPin, Navigation, Package, RefreshCw, Zap } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../firebase';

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
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // <--- New State
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null); // Added as per instruction

  const refreshData = async () => {
    // Don't set global loading true if refreshing, to keep list visible
    try {
      // 1. Konum İzni İste
      let { status } = await Location.requestForegroundPermissionsAsync();

      let currentUserLocation = null;
      if (status !== 'granted') {
        setErrorMsg("Konum izni reddedildi.");
        Alert.alert("İzin Hatası", "Konum izni olmadan sana en yakın otomati bulamayız.");
      } else {
        // 2. Kullanıcı Konumunu Al
        currentUserLocation = await Location.getCurrentPositionAsync({});
        setUserLocation(currentUserLocation);
      }

      // 3. Veritabanından Lokasyonları Çek
      const querySnapshot = await getDocs(collection(db, "locations"));
      let locs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // 4. Mesafeyi Hesapla ve Sırala
      if (currentUserLocation) {
        locs = locs.map((loc: any) => {
          // Helper: Virgülü noktaya çevirip parse et
          const safeParse = (val: any) => {
            if (val === undefined || val === null) return NaN;
            return parseFloat(String(val).replace(',', '.'));
          };

          const lat = safeParse(loc.latitude || loc.lat);
          const lon = safeParse(loc.longitude || loc.lng || loc.long);

          if (!isNaN(lat) && !isNaN(lon)) {
            const dist = getDistanceFromLatLonInKm(
              currentUserLocation.coords.latitude,
              currentUserLocation.coords.longitude,
              lat,
              lon
            );
            return { ...loc, distanceVal: dist, distance: dist < 1 ? `${(dist * 1000).toFixed(0)}m` : `${dist.toFixed(1)}km` };
          }
          return loc;
        });

        // En yakından uzağa sırala
        locs.sort((a: any, b: any) => (a.distanceVal || 99999) - (b.distanceVal || 99999));
      }

      setLocations(locs);
    } catch (error) {
      console.error("Hata:", error);
      setErrorMsg("Veri çekilirken veya konum alınırken bir hata oluştu.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    refreshData();
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={() => {
        // Kartın kendisine basınca da seç
        router.push({
          pathname: '/(tabs)',
          params: {
            selectedLocationId: item.id,
            selectedLocationName: item.name
          }
        });
      }}
    >
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <MapPin size={20} color="#4F772D" />
          <Text style={styles.title}>{item.name}</Text>
        </View>
        <View style={[styles.badge, item.status === 'active' ? styles.badgeGreen : item.status === 'low' ? styles.badgeYellow : styles.badgeRed]}>
          <Text style={[styles.badgeText, item.status === 'active' ? styles.textGreen : item.status === 'low' ? styles.textYellow : styles.textRed]}>
            {item.status === 'active' ? 'Aktif' : item.status === 'low' ? 'Az Stok' : 'Bakımda'}
          </Text>
        </View>
      </View>

      <Text style={styles.address}>{item.address}</Text>

      <View style={styles.footer}>
        <View style={styles.infoItem}>
          <Navigation size={14} color="#666" />
          <Text style={styles.infoText}>{item.distance || '?? km'}</Text>
        </View>
        <View style={styles.infoItem}>
          <Package size={14} color="#666" />
          <Text style={styles.infoText}>Stok: <Text style={{ fontWeight: 'bold' }}>{item.stock || 'Normal'}</Text></Text>
        </View>
        <TouchableOpacity
          style={styles.selectBtn}
          onPress={() => {
            // Butona basınca da seç (yedek)
            router.push({
              pathname: '/(tabs)',
              params: {
                selectedLocationId: item.id,
                selectedLocationName: item.name
              }
            });
          }}
        >
          <Text style={styles.selectBtnText}>Bu Dolabı Seç</Text>
          <Zap size={16} color="#fff" fill="#fff" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.headerTitle}>BeeBul</Text>
            <Text style={styles.headerSub}>Sana en yakın lezzet noktası</Text>
          </View>
          <TouchableOpacity onPress={onRefresh} style={{ padding: 10 }}>
            <RefreshCw size={24} color="#4F772D" />
          </TouchableOpacity>
        </View>
      </View>
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#4F772D" />
        </View>
      ) : (
        <FlatList
          data={locations}
          renderItem={renderItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4F772D"]} />
          }
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#999' }}>Henüz kayıtlı lokasyon yok.</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  header: { padding: 20, paddingTop: 40, backgroundColor: '#fff' },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#132A13' },
  headerSub: { fontSize: 14, color: '#888', marginTop: 5 },
  list: { padding: 20 },

  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  titleRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },

  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeGreen: { backgroundColor: '#E7F5E6' },
  badgeYellow: { backgroundColor: '#FFF8E1' },
  badgeRed: { backgroundColor: '#FDE8E8' },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  textGreen: { color: '#2E7D32' },
  textYellow: { color: '#F57F17' },
  textRed: { color: '#C62828' },

  address: { color: '#666', fontSize: 14, marginBottom: 20, marginLeft: 30 },

  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f5f5f5', paddingTop: 15 },
  infoItem: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  infoText: { color: '#666', fontSize: 13 },

  selectBtn: { backgroundColor: '#4F772D', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 12 },
  selectBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 12 }
});