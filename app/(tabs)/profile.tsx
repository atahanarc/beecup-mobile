import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';

import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { AlertCircle, CreditCard, FileText, History, Instagram, Leaf, Lock, LogOut, Mail, PackageCheck, Plus, QrCode, Recycle, Smartphone, User, Wallet, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../firebase'; // Merkezi config



const LEGAL_TEXTS: any = {
  kvkk: { title: "KVKK Aydınlatma Metni", content: "Kişisel verileriniz..." },
  privacy: { title: "Gizlilik Politikası", content: "Verileriniz güvendedir..." },
  terms: { title: "Kullanım Koşulları", content: "Hizmet şartları..." }
};

export default function ProfileScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [legalModalVisible, setLegalModalVisible] = useState(false);
  const [activeLegalType, setActiveLegalType] = useState('kvkk');
  const [recycleModalVisible, setRecycleModalVisible] = useState(false);
  const [cardsModalVisible, setCardsModalVisible] = useState(false);
  const [howItWorksVisible, setHowItWorksVisible] = useState(false);

  const [recycleMode, setRecycleMode] = useState<'scan' | 'show'>('scan');
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => { setErrorMsg(null); }, [email, password, isLoginMode]);

  const handleLogin = async () => {
    if (!email || !password) return setErrorMsg("Lütfen bilgileri girin.");
    setAuthLoading(true);
    try { await signInWithEmailAndPassword(auth, email, password); }
    catch (error: any) { setErrorMsg("Giriş başarısız."); }
    finally { setAuthLoading(false); }
  };

  const handleRegister = async () => {
    if (!email || !password || !fullName) return setErrorMsg("Tüm alanları doldurun.");
    setAuthLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: fullName });
      await setDoc(doc(db, "users", userCredential.user.uid), { fullName, email, points: 50, balance: 0 });
      setUser({ ...userCredential.user, displayName: fullName });
    } catch (error: any) { setErrorMsg(error.message); }
    finally { setAuthLoading(false); }
  };

  const handleLogout = async () => { try { await signOut(auth); setEmail(''); setPassword(''); setFullName(''); } catch (e) { console.error(e); } };
  const handleRecycleScan = ({ data }: { data: string }) => { setScanned(true); Alert.alert("Harika! ♻️", "Kutu açıldı. +50 Puan!", [{ text: "Tamam", onPress: () => setRecycleModalVisible(false) }]); };
  const openLegal = (type: string) => { setActiveLegalType(type); setLegalModalVisible(true); };
  const openInstagram = () => { Linking.openURL('https://www.instagram.com/beecupco/'); };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#4F772D" /></View>;

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.authLogo}>BeeCup.</Text>
            <Text style={styles.authSub}>{isLoginMode ? "Lezzetli dünyaya giriş yap 👋" : "Hemen üye ol, puanları topla 🚀"}</Text>
            {errorMsg && <View style={styles.errorBox}><AlertCircle size={20} color="#C62828" /><Text style={styles.errorText}>{errorMsg}</Text></View>}
            <View style={styles.form}>
              {!isLoginMode && <View style={styles.inputContainer}><User size={20} color="#999" /><TextInput placeholder="Adın Soyadın" placeholderTextColor="#aaa" style={styles.input} value={fullName} onChangeText={setFullName} /></View>}
              <View style={styles.inputContainer}><Mail size={20} color="#999" /><TextInput placeholder="ornek@mail.com" placeholderTextColor="#aaa" style={styles.input} autoCapitalize="none" value={email} onChangeText={setEmail} /></View>
              <View style={styles.inputContainer}><Lock size={20} color="#999" /><TextInput placeholder="Şifreniz" placeholderTextColor="#aaa" style={styles.input} secureTextEntry value={password} onChangeText={setPassword} /></View>
              <TouchableOpacity style={styles.authBtn} onPress={isLoginMode ? handleLogin : handleRegister} disabled={authLoading}>{authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.authBtnText}>{isLoginMode ? "Giriş Yap" : "Kayıt Ol"}</Text>}</TouchableOpacity>
              <View style={styles.dividerContainer}><View style={styles.line} /><Text style={styles.orText}>veya</Text><View style={styles.line} /></View>
              <TouchableOpacity style={styles.googleBtn} onPress={() => Alert.alert("Google", "Bu özellik yakında eklenecek! 🚀")} disabled={false}>
                <Image source={{ uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png" }} style={{ width: 20, height: 20 }} />
                <Text style={styles.googleBtnText}>Google ile Devam Et</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.googleBtn, { marginTop: 10, backgroundColor: '#000', borderColor: '#000' }]} onPress={() => Alert.alert("Apple", "Bu özellik bakım aşamasındadır. 🍏")}>
                <Image source={{ uri: "https://upload.wikimedia.org/wikipedia/commons/3/31/Apple_logo_white.svg" }} style={{ width: 16, height: 20 }} resizeMode="contain" />
                <Text style={[styles.googleBtnText, { color: '#fff' }]}>Apple ile Devam Et</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsLoginMode(!isLoginMode)} style={{ marginTop: 25, alignItems: 'center' }}><Text style={{ color: '#666' }}>{isLoginMode ? "Henüz hesabın yok mu? Kayıt Ol" : "Zaten üye misin? Giriş Yap"}</Text></TouchableOpacity>
            </View>
            {!isLoginMode && <TouchableOpacity onPress={() => openLegal('kvkk')} style={{ marginTop: 20 }}><Text style={{ textAlign: 'center', color: '#999', fontSize: 11 }}>Kayıt olarak <Text style={{ textDecorationLine: 'underline' }}>KVKK ve Şartları</Text> kabul etmiş sayılırsınız.</Text></TouchableOpacity>}
          </ScrollView>
        </KeyboardAvoidingView>
        <Modal visible={legalModalVisible} animationType="fade" transparent={true}><View style={styles.modalOverlay}><View style={styles.modalContent}><View style={styles.modalHeader}><Text style={styles.modalTitle}>{LEGAL_TEXTS[activeLegalType]?.title}</Text><TouchableOpacity onPress={() => setLegalModalVisible(false)}><X size={24} color="#000" /></TouchableOpacity></View><ScrollView style={{ maxHeight: 300 }}><Text style={styles.modalText}>{LEGAL_TEXTS[activeLegalType]?.content}</Text></ScrollView></View></View></Modal>
      </SafeAreaView >
    );
  }

  const MenuRow = ({ icon, title, sub, color = "#132A13", onPress }: any) => (
    <TouchableOpacity style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuIconObj}>{icon}</View>
      <View style={styles.menuTextContainer}><Text style={[styles.menuTitle, { color: color }]}>{title}</Text>{sub && <Text style={styles.menuSub}>{sub}</Text>}</View>
      {/* <ChevronRight size={20} color="#ccc" /> */}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* ESKİ TEMİZ HEADER GERİ GELDİ */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}><Text style={styles.avatarText}>{user.displayName?.charAt(0).toUpperCase()}</Text></View>
          <View><Text style={styles.name}>Merhaba, {user.displayName}</Text><Text style={styles.email}>{user.email}</Text></View>
        </View>

        <LinearGradient colors={['#132A13', '#2D4A2D']} style={styles.impactCard}>
          <View style={styles.impactRow}>
            <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 }}><Recycle size={16} color="#ECF39E" /><Text style={styles.impactLabel}>BeeCycle Etkisi</Text></View><Text style={styles.impactMain}>50 Bal Puan</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={styles.impactStat}>1 İade</Text><Text style={styles.impactSub}>= 20g Plastik Kurtarıldı</Text></View>
          </View>
          <TouchableOpacity style={styles.recycleBtn} onPress={() => { setRecycleModalVisible(true); requestPermission(); setScanned(false); }}><Recycle size={18} color="#132A13" /><Text style={styles.recycleBtnText}>Kavanoz İade Et & Kazan</Text></TouchableOpacity>
        </LinearGradient>

        {/* YEŞİL ÇERÇEVELİ KARTLAR */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cüzdan & Sipariş</Text>
          <MenuRow icon={<Wallet size={20} color="#4F772D" />} title="Cüzdan Bakiyesi" sub="₺0.00" />
          <MenuRow icon={<History size={20} color="#4F772D" />} title="Geçmiş Siparişler" sub="Henüz sipariş yok" />
          <MenuRow icon={<CreditCard size={20} color="#4F772D" />} title="Kayıtlı Kartlar" onPress={() => setCardsModalVisible(true)} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ayarlar & Destek</Text>
          <MenuRow icon={<Instagram size={20} color="#E1306C" />} title="Instagram'da Takip Et" onPress={openInstagram} />
          <MenuRow icon={<Smartphone size={20} color="#4F772D" />} title="Nasıl Çalışır?" onPress={() => setHowItWorksVisible(true)} />
          <MenuRow icon={<FileText size={20} color="#4F772D" />} title="Kullanım Koşulları" onPress={() => openLegal('terms')} />
          <MenuRow icon={<LogOut size={20} color="#E63946" />} title="Çıkış Yap" color="#E63946" onPress={handleLogout} />
        </View>
      </ScrollView>

      {/* MODALLAR */}
      <Modal visible={recycleModalVisible} animationType="slide" transparent={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#132A13' }}>
          <View style={{ padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>İade Et & Kazan</Text><TouchableOpacity onPress={() => setRecycleModalVisible(false)} style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 20 }}><X color="#fff" size={24} /></TouchableOpacity></View>
          <View style={styles.recycleTabs}><TouchableOpacity style={[styles.rTab, recycleMode === 'scan' && styles.rTabActive]} onPress={() => setRecycleMode('scan')}><Text style={[styles.rTabText, recycleMode === 'scan' && { color: '#132A13' }]}>Kutuyu Okut</Text></TouchableOpacity><TouchableOpacity style={[styles.rTab, recycleMode === 'show' && styles.rTabActive]} onPress={() => setRecycleMode('show')}><Text style={[styles.rTabText, recycleMode === 'show' && { color: '#132A13' }]}>Kutuya Göster</Text></TouchableOpacity></View>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>{recycleMode === 'scan' ? (<View style={{ width: 300, height: 300, borderRadius: 20, overflow: 'hidden', borderWidth: 4, borderColor: '#ECF39E' }}>{permission?.granted ? <CameraView style={{ flex: 1 }} onBarcodeScanned={scanned ? undefined : handleRecycleScan} barcodeScannerSettings={{ barcodeTypes: ["qr"] }} /> : <Text style={{ color: '#fff', textAlign: 'center', marginTop: 100 }}>İzin Yok</Text>}</View>) : (<View style={{ backgroundColor: '#fff', padding: 30, borderRadius: 20, alignItems: 'center' }}><Text style={{ fontSize: 20, fontWeight: '900', color: '#132A13', marginBottom: 20 }}>BeeCup ID</Text><QRCode value={`USER_${user.uid}`} size={200} color="#132A13" /><Text style={{ marginTop: 20, color: '#666' }}>İade kutusuna tut</Text></View>)}</View>
        </SafeAreaView>
      </Modal>

      <Modal visible={cardsModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}><Text style={styles.modalTitle}>Kayıtlı Kartlarım</Text><TouchableOpacity onPress={() => setCardsModalVisible(false)}><X size={24} color="#000" /></TouchableOpacity></View>
            <ScrollView>
              <LinearGradient colors={['#1e3c72', '#2a5298']} style={{ borderRadius: 16, padding: 20, marginBottom: 15, height: 180, justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#fff', fontWeight: 'bold' }}>YAPI KREDİ</Text><Text style={{ color: '#fff', fontWeight: 'bold' }}>VISA</Text></View><Text style={{ color: '#fff', fontSize: 22, letterSpacing: 2 }}>**** **** **** 4281</Text><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#eee', fontSize: 12 }}>{user.displayName?.toUpperCase()}</Text><Text style={{ color: '#eee', fontSize: 12 }}>12/26</Text></View></LinearGradient>
              <TouchableOpacity style={{ borderWidth: 1, borderColor: '#ccc', borderStyle: 'dashed', borderRadius: 16, height: 60, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 10 }}><Plus size={20} color="#666" /><Text style={{ color: '#666', fontWeight: 'bold' }}>Yeni Kart Ekle</Text></TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={howItWorksVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}><Text style={styles.modalTitle}>BeeCup Nasıl Çalışır?</Text><TouchableOpacity onPress={() => setHowItWorksVisible(false)}><X size={24} color="#000" /></TouchableOpacity></View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.stepRow}><View style={styles.stepIcon}><PackageCheck size={24} color="#4F772D" /></View><View style={{ flex: 1 }}><Text style={styles.stepTitle}>1. Seç ve Öde</Text><Text style={styles.stepDesc}>Uygulamadan dilediğin Bowl veya içeceği seç, sepetine ekle ve ödemeni tamamla.</Text></View></View>
              <View style={styles.stepRow}><View style={styles.stepIcon}><QrCode size={24} color="#4F772D" /></View><View style={{ flex: 1 }}><Text style={styles.stepTitle}>2. QR'ı Okut</Text><Text style={styles.stepDesc}>BeeCup akıllı otomatına git. 'QR Okut' butonuna bas ve otomat ekranındaki kodu tara.</Text></View></View>
              <View style={styles.stepRow}><View style={styles.stepIcon}><Leaf size={24} color="#4F772D" /></View><View style={{ flex: 1 }}><Text style={styles.stepTitle}>3. Afiyet Olsun</Text><Text style={styles.stepDesc}>Otomat kapağı açılır, taze yemeğini al ve anın tadını çıkar!</Text></View></View>
              <View style={styles.stepRow}><View style={styles.stepIcon}><Recycle size={24} color="#4F772D" /></View><View style={{ flex: 1 }}><Text style={styles.stepTitle}>4. İade Et & Kazan</Text><Text style={styles.stepDesc}>Boş kavanozunu iade kutusuna getir, 'İade Et' butonunu kullan ve Bal Puan kazan.</Text></View></View>
            </ScrollView>
            <TouchableOpacity onPress={() => setHowItWorksVisible(false)} style={styles.closeBtn}><Text style={styles.closeBtnText}>Anladım, Başlayalım! 🚀</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={legalModalVisible} animationType="fade" transparent={true}><View style={styles.modalOverlay}><View style={styles.modalContent}><View style={styles.modalHeader}><Text style={styles.modalTitle}>{LEGAL_TEXTS[activeLegalType]?.title}</Text><TouchableOpacity onPress={() => setLegalModalVisible(false)}><X size={24} color="#000" /></TouchableOpacity></View><ScrollView style={{ maxHeight: 300 }}><Text style={styles.modalText}>{LEGAL_TEXTS[activeLegalType]?.content}</Text></ScrollView></View></View></Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  authLogo: { fontSize: 36, fontWeight: '900', color: '#4F772D', marginBottom: 5, textAlign: 'center' },
  authSub: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 30 },
  form: { width: '100%' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 15, height: 55, marginBottom: 15, borderWidth: 1, borderColor: '#E0E0E0' },
  input: { flex: 1, marginLeft: 10, fontSize: 16, color: '#333' },
  authBtn: { backgroundColor: '#4F772D', height: 55, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 5, shadowColor: "#4F772D", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  authBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  line: { flex: 1, height: 1, backgroundColor: '#ccc' },
  orText: { marginHorizontal: 10, color: '#888', fontSize: 12 },
  googleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 55, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', gap: 10 },
  googleBtnText: { fontSize: 16, fontWeight: '600', color: '#333' },
  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFEBEE', padding: 12, borderRadius: 12, marginBottom: 20, gap: 8 },
  errorText: { color: '#C62828', fontSize: 14, fontWeight: '600', flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 25, marginTop: 20 },
  avatarContainer: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#D4E7C5', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarText: { fontSize: 24, fontWeight: 'bold', color: '#4F772D' },
  name: { fontSize: 20, fontWeight: 'bold', color: '#132A13' },
  email: { fontSize: 14, color: '#888' },
  impactCard: { borderRadius: 20, padding: 20, marginBottom: 25, shadowColor: "#000", shadowOpacity: 0.2, shadowOffset: { width: 0, height: 5 }, elevation: 8 },
  impactRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 },
  impactLabel: { color: '#ECF39E', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' },
  impactMain: { color: '#fff', fontSize: 28, fontWeight: '900' },
  impactStat: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  impactSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  progressBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, marginBottom: 8 },
  progressBarFill: { height: 6, backgroundColor: '#ECF39E', borderRadius: 3 },
  progressText: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontStyle: 'italic' },
  recycleBtn: { marginTop: 10, backgroundColor: '#ECF39E', paddingVertical: 12, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  recycleBtnText: { color: '#132A13', fontWeight: 'bold', fontSize: 14 },
  recycleTabs: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', padding: 4, marginHorizontal: 20, borderRadius: 12, marginBottom: 30 },
  rTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 10, gap: 6 },
  rTabActive: { backgroundColor: '#fff' },
  rTabText: { color: '#fff', fontWeight: 'bold' },

  // BEYAZ + YEŞİL ÇERÇEVELİ KARTLAR (YENİ)
  section: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 5,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D4E7C5' // Hafif Yeşil Çerçeve
  },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#90A955', marginLeft: 15, marginTop: 10, marginBottom: 5, textTransform: 'uppercase' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  menuIconObj: { width: 40, height: 40, backgroundColor: '#F7F9F4', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuTextContainer: { flex: 1 },
  menuTitle: { fontSize: 16, fontWeight: '600' },
  menuSub: { fontSize: 12, color: '#888', marginTop: 2 },

  version: { textAlign: 'center', color: '#ccc', fontSize: 12, marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 24, padding: 24, maxHeight: '85%', shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 10, elevation: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#132A13' },
  modalText: { fontSize: 14, color: '#666', lineHeight: 22 },
  stepRow: { flexDirection: 'row', gap: 15, marginBottom: 20 },
  stepIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F0F5ED', justifyContent: 'center', alignItems: 'center' },
  stepTitle: { fontSize: 16, fontWeight: 'bold', color: '#132A13', marginBottom: 4 },
  stepDesc: { fontSize: 13, color: '#666', lineHeight: 18 },
  closeBtn: { backgroundColor: '#4F772D', paddingVertical: 15, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  closeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});