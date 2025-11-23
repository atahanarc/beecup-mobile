import { CameraView, useCameraPermissions } from 'expo-camera';
import { CreditCard, Flashlight, RefreshCw, ScanLine } from 'lucide-react-native';
import React, { useState } from 'react';
import { Dimensions, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

export default function QRScreen() {
  const [mode, setMode] = useState<'scan' | 'show'>('scan'); 
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);

  if (!permission) return <View style={styles.container} />;
  if (!permission.granted) {
    return (
      <View style={styles.permContainer}>
        <Text style={styles.permText}>Ödeme yapmak için kamera izni gerekiyor.</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}><Text style={styles.permBtnText}>İzin Ver</Text></TouchableOpacity>
      </View>
    );
  }

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    setScanned(true);
    alert(`💳 ÖDEME BAŞARILI!\n\nOtomat: ${data}\nTutar: ₺185.00\n\nAfiyet olsun!`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* ÜST SEKME (SADECE 2 SEÇENEK) */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity style={[styles.toggleBtn, mode === 'scan' && styles.toggleBtnActive]} onPress={() => {setMode('scan'); setScanned(false);}}>
          <ScanLine size={18} color={mode === 'scan' ? '#4F772D' : '#fff'} />
          <Text style={[styles.toggleText, mode === 'scan' && styles.toggleTextActive]}>Ödeme Yap (Tara)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.toggleBtn, mode === 'show' && styles.toggleBtnActive]} onPress={() => setMode('show')}>
          <CreditCard size={18} color={mode === 'show' ? '#4F772D' : '#fff'} />
          <Text style={[styles.toggleText, mode === 'show' && styles.toggleTextActive]}>Cüzdan (Göster)</Text>
        </TouchableOpacity>
      </View>

      {mode === 'scan' ? (
        <CameraView
          style={styles.camera}
          facing="back"
          enableTorch={torch}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        >
          <View style={styles.overlay}>
            <View style={styles.topMessage}>
              <Text style={styles.scanTitle}>Ödeme Yap</Text>
              <Text style={styles.scanSubtitle}>Otomat ekranındaki QR kodu okutun</Text>
            </View>
            
            <View style={styles.focusAreaContainer}>
                <View style={styles.focusArea}>
                    {!scanned && <ScanLine size={100} color="rgba(255,255,255,0.2)" />}
                    {/* Köşeler */}
                    <View style={[styles.corner, {top:0, left:0, borderTopWidth:4, borderLeftWidth:4}]} />
                    <View style={[styles.corner, {top:0, right:0, borderTopWidth:4, borderRightWidth:4}]} />
                    <View style={[styles.corner, {bottom:0, left:0, borderBottomWidth:4, borderLeftWidth:4}]} />
                    <View style={[styles.corner, {bottom:0, right:0, borderBottomWidth:4, borderRightWidth:4}]} />
                </View>
            </View>

            <View style={styles.controls}>
               <TouchableOpacity style={styles.roundBtn} onPress={() => setTorch(!torch)}>
                  <Flashlight size={24} color={torch ? "#FFD700" : "#fff"} />
               </TouchableOpacity>
               {scanned && (
                 <TouchableOpacity style={styles.resetBtn} onPress={() => setScanned(false)}>
                    <Text style={styles.resetText}>Tekrar Okut</Text>
                 </TouchableOpacity>
               )}
            </View>
          </View>
        </CameraView>
      ) : (
        <View style={styles.showContainer}>
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>BeeCup ID</Text>
                    <RefreshCw size={20} color="#4F772D" />
                </View>
                <View style={styles.qrWrapper}>
                    <QRCode value="USER_ID_123" size={200} color="#132A13" backgroundColor="white" />
                </View>
                <Text style={styles.cardFooterText}>Otomatın okuyucusuna tutun</Text>
            </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#132A13' },
  permContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  permText: { fontSize: 16, marginBottom: 20 },
  permBtn: { backgroundColor: '#4F772D', padding: 15, borderRadius: 10 },
  permBtnText: { color: '#fff', fontWeight: 'bold' },
  toggleContainer: { flexDirection: 'row', marginTop: 60, marginHorizontal: 20, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 15, padding: 4, zIndex: 10 },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12, gap: 8 },
  toggleBtnActive: { backgroundColor: '#fff' },
  toggleText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  toggleTextActive: { color: '#4F772D', fontWeight: 'bold' },
  camera: { flex: 1, marginTop: 20 },
  overlay: { flex: 1, justifyContent: 'space-between', paddingVertical: 40 },
  topMessage: { alignItems: 'center', marginTop: 20 },
  scanTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  scanSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 5 },
  focusAreaContainer: { alignItems: 'center', justifyContent: 'center' },
  focusArea: { width: 260, height: 260, justifyContent: 'center', alignItems: 'center' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: '#4F772D' },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20 },
  roundBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fff' },
  resetBtn: { backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25 },
  resetText: { color: '#4F772D', fontWeight: 'bold' },
  showContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { backgroundColor: '#fff', width: '100%', padding: 30, borderRadius: 24, alignItems: 'center', shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30, alignSelf: 'flex-start' },
  cardTitle: { fontSize: 20, fontWeight: '900', color: '#132A13' },
  qrWrapper: { padding: 10, borderWidth: 1, borderColor: '#eee', borderRadius: 10 },
  cardFooterText: { marginTop: 20, color: '#888', fontSize: 14 },
});