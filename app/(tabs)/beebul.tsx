import { useRouter } from 'expo-router';
import { MapPin, Navigation, Package, Zap } from 'lucide-react-native';
import React from 'react';
import { FlatList, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Otomat Verileri
const LOCATIONS = [ 
    { id: 1, name: "Kanyon AVM", status: "active", stock: "Yüksek", distance: "200m", address: "Levent, Büyükdere Cd. No:185" }, 
    { id: 2, name: "Zorlu PSM", status: "low", stock: "Azaldı", distance: "1.2km", address: "Levazım, Koru Sokağı No:2" }, 
    { id: 3, name: "Maslak 42", status: "active", stock: "Yüksek", distance: "3.5km", address: "Ahi Evran Cd. No:6" }, 
    { id: 4, name: "Kolektif House", status: "active", stock: "Yüksek", distance: "500m", address: "Levent, Sanayi Mhl." }, 
    { id: 5, name: "Vadistanbul", status: "maintenance", stock: "Bakımda", distance: "6km", address: "Ayazağa, Cendere Cd." }
];

export default function BeeBulScreen() {
  const router = useRouter();

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => {
            // Seçilen dolabı ana sayfaya parametre olarak gönder (BeeSeç Mantığı)
            router.push({ pathname: "/(tabs)", params: { selectedLocation: item.name } });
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
            <Text style={styles.infoText}>{item.distance}</Text>
        </View>
        <View style={styles.infoItem}>
            <Package size={14} color="#666" />
            <Text style={styles.infoText}>Stok: <Text style={{fontWeight:'bold'}}>{item.stock}</Text></Text>
        </View>
        <TouchableOpacity style={styles.selectBtn}>
            <Text style={styles.selectBtnText}>Bu Dolabı Seç</Text>
            <Zap size={16} color="#fff" fill="#fff" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4"/>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>BeeBul</Text>
        <Text style={styles.headerSub}>Sana en yakın lezzet noktası</Text>
      </View>
      <FlatList 
        data={LOCATIONS}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  header: { padding: 20, paddingTop: 40, backgroundColor: '#fff' },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#132A13' },
  headerSub: { fontSize: 14, color: '#888', marginTop: 5 },
  list: { padding: 20 },
  
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 15, shadowColor: "#000", shadowOffset: {width:0, height:4}, shadowOpacity:0.05, shadowRadius:8, elevation:3 },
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