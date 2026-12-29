// import DateTimePicker from '@react-native-community/datetimepicker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowDownRight, ArrowUpRight,
  Calendar,
  CheckCircle,
  ChevronRight,
  Eye, EyeOff,
  FileText,
  Lock,
  LogOut, Mail,
  Smartphone as PhoneIcon,
  Recycle,
  Settings,
  User, Wallet, X
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert,
  KeyboardAvoidingView,
  Modal, Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { LocaleConfig, Calendar as RNCalendar } from 'react-native-calendars';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../firebase';

// --- Locale Config ---
LocaleConfig.locales['tr'] = {
  monthNames: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  monthNamesShort: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  dayNames: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  dayNamesShort: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  today: 'Bugün'
};
LocaleConfig.defaultLocale = 'tr';


// --- Constants & Types ---
const LEGAL_TEXTS: any = {
  kvkk: { title: "KVKK Aydınlatma Metni", content: "Kişisel verileriniz 6698 sayılı kanun kapsamında..." },
  privacy: { title: "Gizlilik Politikası", content: "Verileriniz SSL sertifikası ile korunmaktadır..." },
  terms: { title: "Kullanım Koşulları", content: "BeeCup hizmetlerini kullanarak..." }
};

type AuthMode = 'LOGIN' | 'REGISTER' | 'FORGOT_PASSWORD';

// --- Helper Components ---

const CustomInput = ({
  icon, placeholder, value, onChangeText, secureTextEntry, isPassword, togglePass, showPass, keyboardType
}: any) => (
  <View style={styles.inputContainer}>
    {icon}
    <TextInput
      placeholder={placeholder}
      placeholderTextColor="#aaa"
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType || 'default'}
      autoCapitalize="none"
    />
    {isPassword && (
      <TouchableOpacity onPress={togglePass}>
        {showPass ? <EyeOff size={20} color="#999" /> : <Eye size={20} color="#999" />}
      </TouchableOpacity>
    )}
  </View>
);

const PasswordRule = ({ label, passed }: { label: string, passed: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
    <CheckCircle size={14} color={passed ? "#4F772D" : "#ddd"} />
    <Text style={{ marginLeft: 6, color: passed ? "#4F772D" : "#999", fontSize: 12 }}>{label}</Text>
  </View>
);

// --- Main Screen ---

// ... imports
import { useLocalSearchParams } from 'expo-router';

// ...

export default function ProfileScreen() {
  const params = useLocalSearchParams(); // Params access
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null); // Firestore Data
  const [loading, setLoading] = useState(true);

  // Auth State
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');

  // Handle params mode
  useEffect(() => {
    if (params.mode === 'login') {
      setAuthMode('LOGIN');
    } else if (params.mode === 'register') {
      setAuthMode('REGISTER');
    }
  }, [params.mode]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(''); // Şimdi ad soyad birleşik alıyoruz basitleştirmek için veya ayırabiliriz
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState(new Date());
  const [calendarVisible, setCalendarVisible] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Agreements
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeKvkk, setAgreeKvkk] = useState(false);
  const [allowSms, setAllowSms] = useState(false);
  const [allowEmail, setAllowEmail] = useState(false);

  // Modals
  const [activeModal, setActiveModal] = useState<string | null>(null); // 'recycle', 'cards', 'legal' ...
  const [recycleMode, setRecycleMode] = useState<'scan' | 'show'>('scan');
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  // Edit Profile State
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);

  // Activity State (Dummy Data for now)
  const [transactions, setTransactions] = useState([
    { id: '1', title: 'Bakiye Yükleme', date: '10 Şub 2026', amount: '+50.00', type: 'credit' },
    { id: '2', title: 'Kahve Siparişi', date: '08 Şub 2026', amount: '-75.00', type: 'debit' },
    { id: '3', title: 'Kavanoz İade', date: '05 Şub 2026', amount: '+10.00', type: 'credit' },
  ]);

  useEffect(() => {
    if (!auth || !db) { setLoading(false); return; }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Fetch extra user data
        const docRef = doc(db, "users", currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) setUserData(docSnap.data());
        else setUserData({ balance: 0, points: 0 });
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // --- Password Validation Logic ---
  const isMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = isMinLength && hasUpper && hasLower && hasNumber;

  // --- Actions ---

  const handleShare = async () => {
    try {
      await Share.share({
        message: 'BeeCup ile doğayı koru, kahveni kap! Hemen indir: https://beecup.app',
      });
    } catch (error: any) {
      console.log(error.message);
    }
  };



  const handleUpdateProfile = async () => {
    if (!user) return;
    setUpdateLoading(true);
    try {
      await updateProfile(user, { displayName: editFullName });
      await setDoc(doc(db, "users", user.uid), { fullName: editFullName, phone: editPhone }, { merge: true });
      setUser({ ...user, displayName: editFullName }); // Local update
      setActiveModal(null);
      Alert.alert('Başarılı', 'Profil bilgileriniz güncellendi.');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setUpdateLoading(false);
    }
  };

  const openEditProfile = () => {
    setEditFullName(user?.displayName || '');
    setEditPhone(userData?.phone || '');
    setActiveModal('settings');
  };

  const handleLogin = async () => {
    if (!auth || !db) { Alert.alert("Firebase bağlantısı kurulamadı."); return; }
    if (!email || !password) return setErrorMsg("Lütfen tüm alanları doldurun.");
    setAuthLoading(true);
    setErrorMsg(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      setErrorMsg("Giriş yapılamadı. Bilgilerinizi kontrol edin.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!auth || !db) { Alert.alert("Firebase bağlantısı kurulamadı."); return; }
    if (!email || !password || !fullName || !phone) return setErrorMsg("Lütfen zorunlu alanları doldurun.");
    if (!isPasswordValid) return setErrorMsg("Şifreniz kurallara uymuyor.");
    if (!agreeTerms || !agreeKvkk) return setErrorMsg("Üyelik sözleşmelerini kabul etmelisiniz.");

    setAuthLoading(true);
    setErrorMsg(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: fullName });

      // Save extended profile
      await setDoc(doc(db, "users", userCredential.user.uid), {
        fullName,
        email,
        phone,
        birthDate: birthDate.toISOString(),
        allowSms,
        allowEmail,
        points: 50, // Hoşgeldin puanı
        balance: 0,
        createdAt: new Date().toISOString()
      });

      setUser({ ...userCredential.user, displayName: fullName });
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await signOut(auth); setUser(null); setUserData(null); } catch (e) { }
  };

  // --- Views ---

  const renderAuthScreen = () => (
    <ScrollView contentContainerStyle={styles.scrollAuth} showsVerticalScrollIndicator={false}>
      <View style={{ alignItems: 'flex-start', marginBottom: 30, marginTop: 20 }}>
        <Text style={styles.authTitle}>{authMode === 'LOGIN' ? 'Giriş Yap' : 'BeeCup\'a Katıl'}</Text>
        <Text style={styles.authSub}>{authMode === 'LOGIN' ? 'Yıldız ayrıcalıklarından faydalanmak için giriş yap.' : 'Sağlıklı lezzetler ve ödüller dünyasına adım at.'}</Text>
      </View>

      {errorMsg && (
        <View style={styles.errorCard}>
          <AlertCircle color="#D32F2F" size={20} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      {authMode === 'LOGIN' ? (
        <View style={styles.formContainer}>
          <CustomInput icon={<Mail size={20} color="#4F772D" />} placeholder="E-Posta Adresi" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <CustomInput
            icon={<Lock size={20} color="#4F772D" />}
            placeholder="Şifre"
            value={password} onChangeText={setPassword}
            secureTextEntry={!showPassword} isPassword togglePass={() => setShowPassword(!showPassword)} showPass={showPassword}
          />
          <TouchableOpacity style={{ alignSelf: 'flex-end', marginBottom: 10 }}>
            <Text style={{ color: '#4F772D', fontWeight: '600', fontSize: 13 }}>Şifremi Unuttum?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primeBtn} onPress={handleLogin} disabled={authLoading}>
            {authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Giriş Yap</Text>}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.formContainer}>
          <CustomInput icon={<User size={20} color="#4F772D" />} placeholder="Ad Soyad" value={fullName} onChangeText={setFullName} />
          <CustomInput icon={<Mail size={20} color="#4F772D" />} placeholder="E-Posta" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <CustomInput icon={<PhoneIcon size={20} color="#4F772D" />} placeholder="Cep Telefonu (5XX...)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

          {/* Date Picker Trigger */}
          <View style={styles.inputContainer}>
            <Calendar size={20} color="#4F772D" />
            <TouchableOpacity style={{ flex: 1, height: '100%', justifyContent: 'center' }} onPress={() => setCalendarVisible(true)}>
              <Text style={[styles.input, { textAlignVertical: 'center', paddingTop: 0 }]}>
                {birthDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Text>
            </TouchableOpacity>
          </View>

          <CustomInput
            icon={<Lock size={20} color="#4F772D" />}
            placeholder="Şifre Oluştur"
            value={password} onChangeText={setPassword}
            secureTextEntry={!showPassword} isPassword togglePass={() => setShowPassword(!showPassword)} showPass={showPassword}
          />

          <View style={styles.passwordRules}>
            <PasswordRule label="En az 8 karakter" passed={isMinLength} />
            <PasswordRule label="Büyük harf içerir" passed={hasUpper} />
            <PasswordRule label="Küçük harf içerir" passed={hasLower} />
            <PasswordRule label="Rakam içerir" passed={hasNumber} />
          </View>

          <View style={styles.checkboxContainer}>
            <TouchableOpacity onPress={() => setAgreeTerms(!agreeTerms)} style={styles.checkboxRow}>
              <View style={[styles.checkbox, agreeTerms && styles.checked]}>{agreeTerms && <CheckCircle size={14} color="#fff" />}</View>
              <Text style={styles.checkboxLabel}><Text style={{ fontWeight: 'bold' }}>Kullanım Koşulları</Text>'nı okudum, onaylıyorum.</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAgreeKvkk(!agreeKvkk)} style={styles.checkboxRow}>
              <View style={[styles.checkbox, agreeKvkk && styles.checked]}>{agreeKvkk && <CheckCircle size={14} color="#fff" />}</View>
              <Text style={styles.checkboxLabel}><Text style={{ fontWeight: 'bold' }}>Aydınlatma Metni</Text>'ni okudum, onaylıyorum.</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.primeBtn, { backgroundColor: isPasswordValid ? '#132A13' : '#999' }]} onPress={handleRegister} disabled={authLoading || !isPasswordValid}>
            {authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Hemen Katıl</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* Toggle Mode */}
      <View style={{ flex: 1 }} />
      <TouchableOpacity style={styles.modeToggleBtn} onPress={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}>
        <Text style={{ color: '#666', fontSize: 14 }}>
          {authMode === 'LOGIN' ? 'BeeCup hesabın yok mu? ' : 'Zaten hesabın var mı? '}
          <Text style={{ fontWeight: 'bold', color: '#132A13' }}>{authMode === 'LOGIN' ? 'Hemen Katıl' : 'Giriş Yap'}</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderDashboard = () => (
    <ScrollView contentContainerStyle={styles.dashboardScroll} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>{user?.displayName?.charAt(0).toUpperCase() || 'U'}</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={styles.profileName}>{user?.displayName || 'BeeCup Üyesi'}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <Text style={{ fontSize: 13, color: '#4F772D', fontWeight: 'bold' }}>{userData?.points || 0} Yıldız</Text>
            <Text style={{ fontSize: 13, color: '#ccc', marginHorizontal: 5 }}>|</Text>
            <Text style={{ fontSize: 13, color: '#333' }}>₺{userData?.balance?.toFixed(2) || '0.00'}</Text>
          </View>
        </View>
      </View>

      {/* Menu Section: Hesabım */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Hesabım</Text>

        <TouchableOpacity style={styles.menuItem} onPress={openEditProfile}>
          <View style={styles.menuIconBox}><Settings size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Hesap Ayarları</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity style={styles.menuItem} onPress={() => setActiveModal('activity')}>
          <View style={styles.menuIconBox}><FileText size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Hesap Hareketleri</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity style={styles.menuItem} onPress={handleShare}>
          <View style={styles.menuIconBox}><Mail size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Arkadaşını Davet Et</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Menu Section: Kartlarım */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>BeeCup Card</Text>

        <TouchableOpacity style={styles.menuItem} onPress={() => setActiveModal('cards')}>
          <View style={styles.menuIconBox}><Wallet size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Bakiye Yükle</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity style={styles.menuItem} onPress={() => setActiveModal('auto_reload')}>
          <View style={styles.menuIconBox}><Recycle size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Otomatik Yükleme</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Menu Section: Diğer */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Diğer</Text>

        <TouchableOpacity style={styles.menuItem} onPress={() => setActiveModal('legal')}>
          <View style={styles.menuIconBox}><FileText size={20} color="#333" /></View>
          <Text style={styles.menuItemText}>Yasal Metinler</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
          <View style={styles.menuIconBox}><LogOut size={20} color="#E63946" /></View>
          <Text style={[styles.menuItemText, { color: '#E63946' }]}>Çıkış Yap</Text>
          <ChevronRight size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      <Text style={styles.version}>v1.2.0 • BeeCup Mobile</Text>
    </ScrollView>
  );

  // --- Common Modals (Recycle, Legal, etc.) ---
  const renderModals = () => (
    <>
      <Modal visible={activeModal === 'recycle'} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#132A13' }}>
          <View style={styles.modalHeaderDark}>
            <Text style={styles.modalTitleDark}>Kavanoz İade</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)}><X color="#fff" size={24} /></TouchableOpacity>
          </View>
          {/* Previous Recycle Logic Here (Simplified) */}
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <View style={styles.qrContainer}>
              {permission?.granted ? (
                <CameraView style={{ flex: 1 }} onBarcodeScanned={scanned ? undefined : ({ data }) => { setScanned(true); Alert.alert('Başarılı', '+50 Puan!'); }} barcodeScannerSettings={{ barcodeTypes: ["qr"] }} />
              ) : <Text style={{ color: '#fff' }}>Kamera izni gerekiyor</Text>}
            </View>
            <Text style={{ color: '#ccc', marginTop: 20 }}>Kutudaki QR kodu okutun</Text>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Cards / Balance Modal */}
      <Modal visible={activeModal === 'cards'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>Bakiye Yükle</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}><X size={24} color="#000" /></TouchableOpacity>
            </View>
            <Text style={{ marginBottom: 20, color: '#666' }}>Kredi kartı ile güvenli bakiye yükleme ekranı (Simülasyon)</Text>
            <TouchableOpacity style={styles.primeBtn} onPress={() => { Alert.alert('Başarılı', 'Bakiye yüklendi!'); setActiveModal(null); }}>
              <Text style={styles.primeBtnText}>₺50 Yükle</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Legal Modal */}
      <Modal visible={activeModal === 'legal'} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderColor: '#eee', flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.modalTitle}>Yasal Metinler</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)}><X size={24} color="#000" /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Kullanım Koşulları</Text>
            <Text style={{ color: '#666', lineHeight: 22 }}>{LEGAL_TEXTS.terms.content}</Text>
            <View style={{ height: 20 }} />
            <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>KVKK Aydınlatma Metni</Text>
            <Text style={{ color: '#666', lineHeight: 22 }}>{LEGAL_TEXTS.kvkk.content}</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={calendarVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { padding: 0 }]}>
            <View style={{ padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.modalTitle}>Doğum Tarihi Seç</Text>
              <TouchableOpacity onPress={() => setCalendarVisible(false)}><X size={24} color="#000" /></TouchableOpacity>
            </View>
            <RNCalendar
              current={birthDate.toISOString().split('T')[0]}
              onDayPress={(day: any) => {
                setBirthDate(new Date(day.timestamp));
                setCalendarVisible(false);
              }}
              monthFormat={'MMMM yyyy'}
              theme={{
                selectedDayBackgroundColor: '#4F772D',
                todayTextColor: '#4F772D',
                arrowColor: '#4F772D',
              }}
            />
          </View>
        </View>
      </Modal>

      {/* -- ADDED MODALS BELOW -- */}

      {/* Edit Profile Modal */}
      <Modal visible={activeModal === 'settings'} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderColor: '#eee', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.modalTitle}>Hesap Ayarları</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)}><Text style={{ color: '#4F772D', fontWeight: 'bold' }}>Vazgeç</Text></TouchableOpacity>
          </View>
          <View style={{ padding: 20, gap: 15 }}>
            <View>
              <Text style={{ marginBottom: 5, color: '#666', fontSize: 13 }}>Ad Soyad</Text>
              <TextInput style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16 }} value={editFullName} onChangeText={setEditFullName} />
            </View>
            <View>
              <Text style={{ marginBottom: 5, color: '#666', fontSize: 13 }}>Telefon</Text>
              <TextInput style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16 }} value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
            </View>
            <TouchableOpacity style={[styles.primeBtn, { marginTop: 20 }]} onPress={handleUpdateProfile} disabled={updateLoading}>
              {updateLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Kaydet</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Account Activity Modal */}
      <Modal visible={activeModal === 'activity'} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderColor: '#eee', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.modalTitle}>Hesap Hareketleri</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)}><X size={24} color="#000" /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 0 }}>
            {transactions.map((item) => (
              <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: item.type === 'credit' ? '#E8F5E9' : '#FFEBEE', justifyContent: 'center', alignItems: 'center', marginRight: 15 }}>
                  {item.type === 'credit' ? <ArrowDownRight size={20} color="#4F772D" /> : <ArrowUpRight size={20} color="#D32F2F" />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>{item.title}</Text>
                  <Text style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{item.date}</Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: item.type === 'credit' ? '#4F772D' : '#D32F2F' }}>{item.amount} ₺</Text>
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Auto Reload Modal (Reusing Recycle Logic temporarily or just a placeholder) */}
      <Modal visible={activeModal === 'auto_reload'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>Otomatik Yükleme</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}><X size={24} color="#000" /></TouchableOpacity>
            </View>
            <Recycle size={48} color="#4F772D" style={{ alignSelf: 'center', marginBottom: 20 }} />
            <Text style={{ textAlign: 'center', marginBottom: 20, color: '#666', lineHeight: 22 }}>
              Otomatik yükleme ile bakiyeniz belirlediğiniz limitin altına düştüğünde kredi kartınızdan otomatik bakiye yüklenir.
            </Text>
            <TouchableOpacity style={styles.primeBtn} onPress={() => { Alert.alert('Başarılı', 'Otomatik yükleme talimatı alındı.'); setActiveModal(null); }}>
              <Text style={styles.primeBtnText}>Talimat Oluştur</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </>
  );


  if (loading) return <View style={styles.center}><ActivityIndicator color="#4F772D" size="large" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {!user ? renderAuthScreen() : renderDashboard()}
      </KeyboardAvoidingView>
      {renderModals()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F9F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollAuth: { flexGrow: 1, padding: 30, justifyContent: 'center' },

  // Auth Styles (Redesigned)
  brandTitle: { fontSize: 32, fontWeight: '900', color: '#132A13', textAlign: 'left' }, // Kept if needed elsewhere, but mostly replaced by authTitle

  authTitle: { fontSize: 32, fontWeight: '900', color: '#132A13', marginBottom: 10 },
  authSub: { fontSize: 16, color: '#666', lineHeight: 22 },

  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', borderRadius: 12, paddingHorizontal: 15, height: 56, marginBottom: 5, borderWidth: 1, borderColor: '#eee' },
  input: { flex: 1, marginLeft: 12, fontSize: 16, color: '#333', height: '100%' },

  formContainer: { gap: 15 },

  modeToggleBtn: { marginTop: 30, padding: 15, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#eee', width: '100%' },

  passwordRules: { marginLeft: 5, marginTop: -5, marginBottom: 10 },

  checkboxContainer: { marginVertical: 10, gap: 12 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  checked: { backgroundColor: '#4F772D', borderColor: '#4F772D' },
  checkboxLabel: { flex: 1, fontSize: 13, color: '#555', lineHeight: 18 },

  sectionHeaderSm: { fontSize: 14, fontWeight: 'bold', color: '#132A13', marginTop: 15, marginBottom: 5 },

  primeBtn: { backgroundColor: '#4F772D', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, shadowColor: '#4F772D', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  primeBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  errorCard: { flexDirection: 'row', backgroundColor: '#FFEBEE', padding: 12, borderRadius: 12, marginBottom: 20, alignItems: 'center', gap: 10 },
  errorText: { color: '#D32F2F', flex: 1 },

  socialCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', justifyContent: 'center', alignItems: 'center' },

  // Dashboard Styles (Redesigned)
  dashboardScroll: { paddingBottom: 100, backgroundColor: '#F9F9F9' },

  profileHeader: { flexDirection: 'row', alignItems: 'center', padding: 25, paddingTop: 60, backgroundColor: '#fff', marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  avatarContainer: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center', marginRight: 20, borderWidth: 1, borderColor: '#ddd' },
  avatarText: { fontSize: 28, fontWeight: 'bold', color: '#888' },
  profileName: { fontSize: 20, fontWeight: 'bold', color: '#132A13' }, // Dark Green
  profileEmail: { fontSize: 13, color: '#888', marginTop: 2 },

  sectionContainer: { marginTop: 10, backgroundColor: '#fff', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#4F772D', marginHorizontal: 20, marginTop: 20, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },

  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20, backgroundColor: '#fff' },
  menuIconBox: { width: 30, alignItems: 'center', marginRight: 15 },
  menuItemText: { flex: 1, fontSize: 16, color: '#333' },
  separator: { height: 1, backgroundColor: '#f5f5f5', marginLeft: 65 }, // Indented separator

  version: { textAlign: 'center', color: '#ccc', fontSize: 11, marginTop: 40, marginBottom: 40 },

  // Retain Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 24, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },

  menuContainer: { backgroundColor: '#fff', borderRadius: 20, padding: 5, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  menuGroup: {},
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  menuRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuRowText: { fontSize: 15, fontWeight: '600', color: '#333' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginLeft: 50 },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#fff', marginTop: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  logoutText: { color: '#E53935', fontWeight: 'bold', fontSize: 16 },

  modalHeaderDark: { backgroundColor: '#132A13', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalTitleDark: { fontSize: 18, fontWeight: 'bold', color: '#ECF39E' },
  qrContainer: { alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: '#fff' },
});