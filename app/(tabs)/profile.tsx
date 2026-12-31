import {useCart} from '../../context/CartContext';
import {FoodPreferences} from '../../components/FoodPreferences';
import {Avatar} from '../../components/Avatar';
import Storage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import Perks from '../../components/Perks';
import {Linking,
  ActivityIndicator, Alert,
  KeyboardAvoidingView,
  Modal, Platform,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import Promo from '../../components/Promo';
import Invitations from '../../components/Invitations';
import {accountError,emailTaken,mobileNumber,phoneHelp,requestClosure,confirmation} from '../../services/account';
import EmailStatus from '../../components/EmailStatus';
import {verification} from '../../services/useVerification';
import Rewards from '../../components/Rewards';
import {recordFailure} from '../../services/diagnostics';
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, runTransaction, onSnapshot, setDoc } from 'firebase/firestore';
import {
  Bell, AlertCircle,
  Calendar,
  CheckCircle,
  ChevronRight,
  Eye, EyeOff,
  FileText,
  Lock,
  LogOut, Mail,
  Smartphone as PhoneIcon,
  Settings,
  User, X
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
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

export default function ProfileScreen() {
  const {market}=useCart();
  const params = useLocalSearchParams(); // Params access
  const [user, setUser] = useState<any>(null);
  const [cached,setCached]=useState(false);
  const [state,mark]=useState('loading');
  const [retry,reload]=useState(0);
  const [birthday,showBirthday]=useState(false);
  const [userData, setUserData] = useState<any>(null); // Firestore Data
  const [loading, setLoading] = useState(Boolean(auth && db));

  const authMode: AuthMode = params.mode === 'register' ? 'REGISTER' : 'LOGIN';
  const [previousMode, setPreviousMode] = useState(authMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(''); // Şimdi ad soyad birleşik alıyoruz basitleştirmek için veya ayırabiliriz
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [calendarVisible, setCalendarVisible] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (previousMode !== authMode) {
    setPreviousMode(authMode);
    setErrorMsg(null);
    setPassword('');
    setShowPassword(false);
  }

  // Agreements
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeKvkk, setAgreeKvkk] = useState(false);
  const [allowSms, setAllowSms] = useState(false);
  const [allowEmail, setAllowEmail] = useState(false);

  // Modals
  const [activeModal, setActiveModal] = useState<'settings'|'legal'|null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    if (!auth || !db) return;
    const store = db;
    let stopProfile: () => void = () => {};
    const stopAuth = onAuthStateChanged(auth, current => {
      stopProfile();mark("loading");showBirthday(false);
      setUserData(null);
      setActiveModal(null);
      setEditFullName('');
      setEditPhone('');
      setUser(current);
      setLoading(false);
      if (!current) return;
      setPassword('');
      stopProfile = onSnapshot(doc(store,'users',current.uid), {includeMetadataChanges:true}, snapshot => {
        if (auth?.currentUser?.uid !== current.uid) return;
        setCached(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites);
        mark(snapshot.exists()?'ready':snapshot.metadata.fromCache?'waiting':'missing');
        setUserData(snapshot.data() ?? null);
      }, error => {
        if (auth?.currentUser?.uid !== current.uid) return;
        mark(error.code==='permission-denied'?'denied':'error');recordFailure('profile',error);
        setUserData(null);
      });
    });
    return () => { stopAuth(); stopProfile(); };
  }, [retry]);

  const refreshProfile=React.useCallback(()=>reload(n=>n+1),[]);
  async function completeProfile(){
    const current=auth?.currentUser;
    if(!db || !current?.email || !current.emailVerified || current.uid!==user?.uid || state!=='missing')return;
    const ref=doc(db,'users',current.uid);

    mark('loading');
    try{
      await runTransaction(db,async tx=>{
        if((await tx.get(ref)).exists())return;
        if(auth?.currentUser?.uid!==current.uid)throw Error('existing');
        tx.set(ref,{email:current.email,fullName:current.displayName?.trim()||'BeeCup Üyesi',
          phone:mobileNumber(current.phoneNumber||'')||'',allowSms:false,allowEmail:false,points:0,balance:0,createdAt:new Date().toISOString()});

      });
      reload(n=>n+1);
    }catch(error){
      if(auth?.currentUser?.uid!==current.uid)return;
      recordFailure('profile',error);
      mark((error as {code?:string})?.code==='permission-denied'?'denied':'missing');
    }
  }

  const resetPassword = async () => {
    if (!auth || !email.trim()) return setErrorMsg('Önce e-posta adresini gir.');
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth,email.trim());
      setErrorMsg(null);
      Alert.alert('Şifre yenileme','Kayıtlı bir adres ise e-postanı kontrol et.');
    } catch (error) {
      recordFailure('profile',error);
      setErrorMsg('İstek tamamlanamadı. Adresi ve bağlantını kontrol et.');
    } finally { setAuthLoading(false); }
  };

  const isMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = isMinLength && hasUpper && hasLower && hasNumber;

  // --- Actions ---

  const handleUpdateProfile = async () => {
    if (!user || !db || !auth?.currentUser || auth.currentUser.uid !== user.uid) return;
    const number=mobileNumber(editPhone);
    if(number===null) return Alert.alert('Geçersiz numara',phoneHelp);
    if(!editFullName.trim()) return Alert.alert('Ad soyad gerekli');
    setUpdateLoading(true);
    try {
      await updateProfile(auth.currentUser, { displayName: editFullName });
      await setDoc(doc(db, "users", user.uid), { fullName: editFullName, phone: number, ...(number ? {} : {allowSms:false}) }, { merge: true });
      setUser({ ...user, displayName: editFullName }); // Local update
      setActiveModal(null);
      Alert.alert('Başarılı', 'Profil bilgileriniz güncellendi.');
    } catch (e: any) {
      recordFailure('profile', e);
      Alert.alert('Profil', accountError(e, 'update'));
    } finally {
      setUpdateLoading(false);
    }
  };

  const openEditProfile = () => {
    if(!userData){ reload(n=>n+1); return; }
    setEditFullName(userData.fullName || user?.displayName || '');
    setEditPhone(userData?.phone ?? user.phoneNumber ?? '');
    setActiveModal('settings');
  };

  const handleLogin = async () => {
    if (!auth || !db) { Alert.alert("BeeCup’a şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene."); return; }
    if (!email || !password) return setErrorMsg("Lütfen tüm alanları doldurun.");
    setAuthLoading(true);
    setErrorMsg(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error: any) {
      setErrorMsg(accountError(error, 'login'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!auth || !db) { Alert.alert("BeeCup’a şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene."); return; }
    if (!email || !password || !fullName || !phone) return setErrorMsg("Lütfen zorunlu alanları doldurun.");
    const number=mobileNumber(phone);
    if(!number) return setErrorMsg(phoneHelp);
    if (!isPasswordValid) return setErrorMsg("Şifreniz kurallara uymuyor.");
    if (!agreeTerms || !agreeKvkk) return setErrorMsg("Üyelik sözleşmelerini kabul etmelisiniz.");

    setAuthLoading(true);
    setErrorMsg(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      void verification(userCredential.user).run('send');
      await updateProfile(userCredential.user, { displayName: fullName });

      // Save extended profile
      await setDoc(doc(db, "users", userCredential.user.uid), {
        fullName,
        email:email.trim(),
        phone:number,
        ...(birthDate ? {birthDate} : {}),
        allowSms,
        allowEmail,
        points: 0,
        balance: 0,
        createdAt: new Date().toISOString()
      });


      setUser({ ...userCredential.user, displayName: fullName });
    } catch (error: any) {
      recordFailure('profile',error);
      setErrorMsg(accountError(error, 'register'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setActiveModal(null); setPassword('');
      setEmail(''); setFullName(''); setPhone(''); setBirthDate('');
      setAgreeTerms(false); setAgreeKvkk(false); setAllowSms(false); setAllowEmail(false);
      setErrorMsg(null); setShowPassword(false);
    }
    catch (error) { recordFailure('profile',error); Alert.alert('Çıkış yapılamadı.'); }
  };

  const [closing,setClosing]=useState(false);
  const askClosure=()=>{
    const account=auth?.currentUser;
    if(!account || account.uid!==user?.uid || closing) return;
    Alert.alert('Hesabın silinsin mi?',confirmation,[
      {text:'Vazgeç',style:'cancel'},
      {text:'Kalıcı olarak sil',style:'destructive',onPress:async()=>{
        const origin=process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN;
        if(!origin || !/^https:\/\/(www\.)?beecupco\.com$/.test(origin))
          return Alert.alert('Silme hizmeti henüz yapılandırılmadı.');
        setClosing(true);
        try{
          const error=await requestClosure(origin+'/api/account',()=>account.getIdToken(true),()=>auth?.currentUser===account);
          if(error) return Alert.alert('Hesap silme',error);
          await Storage.removeItem('bee.avatar.'+account.uid).catch(()=>{});
          if(auth?.currentUser===account) await handleLogout();
          Alert.alert('Hesabın silindi.');
        }finally{setClosing(false);}
      }}
    ]);
  };

  // --- Views ---

  const renderAuthScreen = () => (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollAuth} showsVerticalScrollIndicator={false}>
      <View style={{ alignItems: 'flex-start', marginBottom: 30, marginTop: 20 }}>
        <Text style={styles.authTitle}>{authMode === 'LOGIN' ? 'Giriş Yap' : 'BeeCup\'a Katıl'}</Text>
        <Text style={styles.authSub}>{authMode === 'LOGIN' ? 'Yıldız ayrıcalıklarından faydalanmak için giriş yap.' : 'Sağlıklı lezzetler ve ödüller dünyasına adım at.'}</Text>
      </View>

      {errorMsg && (
        <View style={styles.errorCard}>
          <AlertCircle color="#D32F2F" size={20} />
          <View style={{flex:1}}>
            <Text accessibilityRole="alert" style={styles.errorText}>{errorMsg}</Text>
            {authMode === 'REGISTER' && errorMsg === emailTaken && (
              <TouchableOpacity accessibilityRole="button" onPress={()=>router.setParams({mode:'login'})}
                style={{minHeight:44,justifyContent:'center'}}>
                <Text style={{fontWeight:'700',color:'#174531'}}>Giriş yap</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {authMode === 'LOGIN' ? (
        <View style={styles.formContainer}>
          <CustomInput icon={<Mail size={20} color="#4F772D" />} placeholder="E-Posta Adresi" value={email} onChangeText={(value:string)=>{setEmail(value);setErrorMsg(null);}} keyboardType="email-address" />
          <CustomInput
            icon={<Lock size={20} color="#4F772D" />}
            placeholder="Şifre"
            value={password} onChangeText={setPassword}
            secureTextEntry={!showPassword} isPassword togglePass={() => setShowPassword(!showPassword)} showPass={showPassword}
          />
          <TouchableOpacity disabled={authLoading} onPress={resetPassword} style={{ alignSelf: 'flex-end', marginBottom: 10 }}>
            <Text style={{ color: '#4F772D', fontWeight: '600', fontSize: 13 }}>Şifremi Unuttum?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primeBtn} onPress={handleLogin} disabled={authLoading}>
            {authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Giriş Yap</Text>}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.formContainer}>
          <CustomInput icon={<User size={20} color="#4F772D" />} placeholder="Ad Soyad" value={fullName} onChangeText={setFullName} />
          <CustomInput icon={<Mail size={20} color="#4F772D" />} placeholder="E-Posta" value={email} onChangeText={(value:string)=>{setEmail(value);setErrorMsg(null);}} keyboardType="email-address" />
          <CustomInput icon={<PhoneIcon size={20} color="#4F772D" />} placeholder="Cep Telefonu (5XX...)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

          {/* Date Picker Trigger */}
          <View style={styles.inputContainer}>
            <Calendar size={20} color="#4F772D" />
            <TouchableOpacity style={{ flex: 1, minHeight: 54, justifyContent: 'center' }} onPress={() => setCalendarVisible(true)}>
              <Text style={{color:'#43594D',fontSize:16,marginLeft:12,paddingVertical:8}}>
                {birthDate ? birthDate.split('-').reverse().join('.') : 'Doğum tarihi (isteğe bağlı)'}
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
              <Text style={styles.checkboxLabel}><Text style={{ fontWeight: 'bold' }}>Kullanım Koşulları</Text>’nı okudum, onaylıyorum.</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAgreeKvkk(!agreeKvkk)} style={styles.checkboxRow}>
              <View style={[styles.checkbox, agreeKvkk && styles.checked]}>{agreeKvkk && <CheckCircle size={14} color="#fff" />}</View>
              <Text style={styles.checkboxLabel}><Text style={{ fontWeight: 'bold' }}>Aydınlatma Metni</Text>’ni okudum, onaylıyorum.</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.primeBtn, { backgroundColor: isPasswordValid ? '#153F30' : '#999' }]} onPress={handleRegister} disabled={authLoading || !isPasswordValid}>
            {authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Hemen Katıl</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* Toggle Mode */}
      <View style={{ flex: 1 }} />
      <TouchableOpacity style={styles.modeToggleBtn} disabled={authLoading} onPress={() => router.setParams({mode:authMode === 'LOGIN' ? 'register' : 'login'})}>
        <Text style={{ color: '#666', fontSize: 14 }}>
          {authMode === 'LOGIN' ? 'BeeCup hesabın yok mu? ' : 'Zaten hesabın var mı? '}
          <Text style={{ fontWeight: 'bold', color: '#153F30' }}>{authMode === 'LOGIN' ? 'Hemen Katıl' : 'Giriş Yap'}</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderDashboard = () => (
    <ScrollView key={user.uid} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dashboardScroll} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <Avatar key={user.uid} uid={user.uid} name={userData?.fullName || user.displayName || "BeeCup"}/>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={styles.profileName}>{userData?.fullName || user?.displayName || 'BeeCup Üyesi'}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>

        </View>
      </View>

      {auth?.currentUser && auth.currentUser.uid===user.uid && <EmailStatus onVerified={refreshProfile} key={'email-'+user.uid} account={auth.currentUser}/>}
      {!userData ? <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>BeeCup Cüzdan</Text>
        <Text style={{margin:14}}>{state==='denied'?'Hesap kaydına erişim izni alınamadı. Sorun sürerse destek ekibine ulaş.':state==='missing'?(auth?.currentUser?.emailVerified?'Cüzdanını oluşturmak için kaydını tamamla.':'E-postanı doğruladıktan sonra cüzdanını oluşturabilirsin.'):state==='loading'?'Cüzdanın yükleniyor…':state==='waiting'?'Bağlantı bekleniyor.':'Cüzdanına şu an ulaşamıyoruz.'}</Text>
        {state!=='loading' && (state!=='missing'||auth?.currentUser?.emailVerified) && <TouchableOpacity style={styles.menuItem} onPress={state==='missing'&&auth?.currentUser?.emailVerified?completeProfile:()=>reload(n=>n+1)}>
          <Text style={styles.menuItemText}>{state==='missing'&&auth?.currentUser?.emailVerified?'Kaydımı tamamla':'Yeniden dene'}</Text></TouchableOpacity>}
      </View>:<Rewards key={'rewards-'+user.uid} uid={user.uid} points={userData?.points} balance={userData?.balance} cached={cached && !!userData}/>}


      {/* Menu Section: Hesabım */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Hesabım</Text>

        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/orders')}>
          <View style={styles.menuIconBox}><FileText size={20} color="#164635" /></View>
          <Text style={styles.menuItemText}>Siparişlerim</Text>
          <ChevronRight size={20} color="#658071" />
        </TouchableOpacity>
        <View style={styles.separator} />
        <TouchableOpacity style={styles.menuItem} onPress={openEditProfile}>
          <View style={styles.menuIconBox}><Settings size={20} color="#164635" /></View>
          <Text style={styles.menuItemText}>{userData?'Hesap Ayarları':'Hesap bilgilerini yenile'}</Text>
          <ChevronRight size={20} color="#658071" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity accessibilityRole="button" style={styles.menuItem} onPress={()=>router.push('/notifications')}>
          <View style={styles.menuIconBox}><Bell size={20} color="#164635"/></View>
          <Text style={styles.menuItemText}>Bildirim tercihleri</Text>
          <ChevronRight size={20} color="#658071"/>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionContainer}>
        <TouchableOpacity style={styles.menuItem} onPress={()=>router.push({pathname:'/(tabs)',params:{favorites:String(Date.now()),selectedLocationId:market.locationId,selectedLocationName:market.location}})}><Text style={styles.menuItemText}>Favorilerim</Text></TouchableOpacity>
        <FoodPreferences key={'food-'+user.uid} uid={user.uid}/>
        <TouchableOpacity style={styles.menuItem} onPress={()=>showBirthday(!birthday)}><Text style={styles.menuItemText}>Doğum günü  {birthday?'−':'+'}</Text></TouchableOpacity>
        {birthday && <Perks key={'birthday-'+user.uid} uid={user.uid}/>}
        <TouchableOpacity style={styles.menuItem} onPress={async()=>{
          if(!auth||!user.email)return;
          try{await sendPasswordResetEmail(auth,user.email);Alert.alert('Şifre yenileme bağlantısı e-postana gönderildi.');}
          catch{Alert.alert('Bağlantı gönderilemedi. Lütfen daha sonra dene.');}
        }}><Text style={styles.menuItemText}>Şifremi yenile</Text></TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={()=>Alert.alert('Yardım','Ürün stoklarını nasıl görürüm?\nBeeBul’dan otomat seç. Menü o otomattaki ürünlerle güncellenir.\n\nİkram nasıl kazanılır?\n15 yıldız bir ürün hakkı verir. Ödeme ve ikram teslimi henüz açılmadı.',[{text:'Kapat'},{text:'Destek',onPress:()=>Linking.openURL('mailto:info@beecupco.com').catch(()=>Alert.alert('info@beecupco.com'))}])}><Text style={styles.menuItemText}>Sık sorulan sorular ve destek</Text></TouchableOpacity>
      </View>
      <View style={styles.sectionContainer}>
        <Invitations key={"invite-"+user.uid} uid={user.uid}/>
      </View>
      <View style={{marginTop:12}}>
        <Promo key={"promo-"+user.uid} uid={user.uid}/>
      </View>

      {/* Menu Section: Diğer */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Gizlilik ve oturum</Text>

        <TouchableOpacity style={styles.menuItem} onPress={() => setActiveModal('legal')}>
          <View style={styles.menuIconBox}><FileText size={20} color="#164635" /></View>
          <Text style={styles.menuItemText}>Yasal Metinler</Text>
          <ChevronRight size={20} color="#658071" />
        </TouchableOpacity>

        <View style={styles.separator} />

        <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
          <View style={styles.menuIconBox}><LogOut size={20} color="#E63946" /></View>
          <Text style={[styles.menuItemText, { color: '#E63946' }]}>Çıkış Yap</Text>
          <ChevronRight size={20} color="#658071" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity accessibilityRole="button" disabled={closing} onPress={askClosure} style={{padding:22,alignSelf:"center"}}>
        <Text style={{fontSize:14,color:'#AA3030'}}>{closing?'İşlem sürüyor…':'Hesabımı sil'}</Text>
      </TouchableOpacity>

    </ScrollView>
  );

  // --- Common Modals ---
  const renderModals = () => (
    <>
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
              current={birthDate || undefined}
              onDayPress={(day: any) => {
                setBirthDate(day.dateString);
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
      <Modal onRequestClose={()=>setActiveModal(null)} visible={activeModal === 'settings'} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderColor: '#eee', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.modalTitle}>{userData?'Hesap Ayarları':'Hesap bilgilerini yenile'}</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)}><Text style={{ color: '#4F772D', fontWeight: 'bold' }}>Vazgeç</Text></TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:15}}>
            <View style={{padding:16,borderRadius:16,backgroundColor:'#EDF4EA',gap:5}}>
              <Text style={{fontSize:13,color:'#416350'}}>Hesap e-postan</Text>
              <Text style={{fontWeight:'700',color:'#143F2E'}}>{user?.email}</Text>
              {!!userData?.birthDate && <Text style={{color:'#416350'}}>Doğum tarihin · {String(userData.birthDate)}</Text>}
            </View>
            <View>
              <Text style={{ marginBottom: 5, color: '#666', fontSize: 13 }}>Ad Soyad</Text>
              <TextInput style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 14, padding: 12, fontSize: 16, color:"#143F2E" }} value={editFullName} onChangeText={setEditFullName} />
            </View>
            <View>
              <Text style={{ marginBottom: 5, color: '#666', fontSize: 13 }}>Telefon</Text>
              <TextInput style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 14, padding: 12, fontSize: 16, color:'#143F2E' }} placeholder='05XX XXX XX XX' value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
            </View>
            <TouchableOpacity style={[styles.primeBtn, { marginTop: 20 }]} onPress={handleUpdateProfile} disabled={updateLoading}>
              {updateLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primeBtnText}>Kaydet</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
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
  container: { flex: 1, backgroundColor: '#F7F9F4' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollAuth: { flexGrow: 1, padding: 22, justifyContent: 'center' },

  // Auth Styles (Redesigned)
  brandTitle: { fontSize: 32, fontWeight: '900', color: '#153F30', textAlign: 'left' }, // Kept if needed elsewhere, but mostly replaced by authTitle

  authTitle: { fontSize: 32, fontWeight: '900', color: '#153F30', marginBottom: 10 },
  authSub: { fontSize: 16, color: '#666', lineHeight: 22 },

  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 15, minHeight: 56, marginBottom: 5, borderWidth: 1, borderColor: '#eee' },
  input: { flex: 1, marginLeft: 12, fontSize: 16, color: '#153F30', minHeight: 54, paddingVertical: 10 },

  formContainer: { gap: 15 },

  modeToggleBtn: { marginTop: 30, padding: 15, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#eee', width: '100%' },

  passwordRules: { marginLeft: 5, marginTop: -5, marginBottom: 10 },

  checkboxContainer: { marginVertical: 10, gap: 12 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  checked: { backgroundColor: '#4F772D', borderColor: '#4F772D' },
  checkboxLabel: { flex: 1, fontSize: 13, color: '#555', lineHeight: 18 },

  sectionHeaderSm: { fontSize: 14, fontWeight: 'bold', color: '#153F30', marginTop: 15, marginBottom: 5 },

  primeBtn: { backgroundColor: '#164635', minHeight: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, shadowColor: '#4F772D', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  primeBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  errorCard: { flexDirection: 'row', backgroundColor: '#FFEBEE', padding: 12, borderRadius: 12, marginBottom: 20, alignItems: 'center', gap: 10 },
  errorText: { color: '#A5222D', lineHeight: 20 },

  socialCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', justifyContent: 'center', alignItems: 'center' },

  // Dashboard Styles (Redesigned)
  dashboardScroll: { paddingBottom: 22, backgroundColor: '#F7F9F4' },

  profileHeader: { flexDirection:'row', alignItems:'center', padding:18, gap:14 },
  avatarContainer: { width:54, height:54, borderRadius:18, backgroundColor:'#FFDF8B', justifyContent:'center', alignItems:'center' },
  avatarText: { fontSize:24, fontWeight:'800', color:'#153F30' },
  profileName: { fontSize:22, letterSpacing:-0.5, fontWeight:'800', color:'#153F30' },
  profileEmail: { fontSize:14, color:'#52685B', marginTop:3 },
  sectionContainer: { marginTop:12, marginHorizontal:18, borderRadius:20, backgroundColor:'#fff', overflow:'hidden' },
  sectionTitle: { fontSize:17, fontWeight:'800', color:'#153F30', marginHorizontal:18, marginTop:18, marginBottom:6 },
  menuItem: { flexDirection:'row', alignItems:'center', paddingVertical:11, paddingHorizontal:16, gap:12 },
  menuIconBox: { width:36, height:36, borderRadius:12, backgroundColor:'#EDF4ED', alignItems:'center', justifyContent:'center' },
  menuItemText: { flex:1, fontSize:15, fontWeight:'600', color:'#234732' },
  separator: { height:1, backgroundColor:'#EDF2EB', marginLeft:64 },

  // Retain Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 24, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#153F30' },

  menuContainer: { backgroundColor: '#fff', borderRadius: 20, padding: 5, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  menuGroup: {},
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  menuRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuRowText: { fontSize: 15, fontWeight: '600', color: '#333' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginLeft: 50 },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#fff', marginTop: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  logoutText: { color: '#E53935', fontWeight: 'bold', fontSize: 16 },

  modalHeaderDark: { backgroundColor: '#153F30', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalTitleDark: { fontSize: 18, fontWeight: 'bold', color: '#ECF39E' },
  qrContainer: { alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: '#fff' },
});