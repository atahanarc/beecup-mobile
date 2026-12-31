import { CameraView,useCameraPermissions } from 'expo-camera';
import { useIsFocused,useRouter } from 'expo-router';
import { doc,onSnapshot } from 'firebase/firestore';
import { Flashlight,ScanLine } from 'lucide-react-native';
import React,{useEffect,useRef,useState} from 'react';
import { ActivityIndicator,AppState,Linking,ScrollView,StyleSheet,Text,TouchableOpacity,View } from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {watchSaleInventory} from '../../services/catalogue';
import {useCart} from '../../context/CartContext';
import {db} from '../../firebase';
import {decodeMachine,resolveMachine} from '../../services/machine';
import {recordFailure} from '../../services/diagnostics';

export default function QRScreen(){
  const focused=useIsFocused();
  const [foreground,setForeground]=useState(AppState.currentState==='active');
  useEffect(()=>{
    const sub=AppState.addEventListener('change',s=>setForeground(s==='active'));
    return ()=>sub.remove();
  },[]);
  return focused && foreground ? <Scanner/> : null;
}

function Scanner(){
  const router=useRouter();
  const {cart,count}=useCart();
  const [stock,setStock]=useState<Record<string,number>>({});
  const [permission,requestPermission,refresh]=useCameraPermissions();
  const [torch,setTorch]=useState(false);
  const [id,setId]=useState('');
  const [result,setResult]=useState<ReturnType<typeof resolveMachine>>();
  const locked=useRef(false);
  const leaving=useRef(false);
  useEffect(()=>{
    if(!id || !db) return;
    let active=true;
    let cancelExpiry:(()=>void)|undefined;
    const timer=setTimeout(()=>{
      if(active) setResult({error:'Otomata ulaşılamadı. İnternet bağlantını kontrol et.'});
    },9000);
    const stop=onSnapshot(doc(db,'locations',id),{includeMetadataChanges:true},snap=>{
      if(!active) return;
      cancelExpiry?.();
      const confirmed=!snap.metadata.fromCache && !snap.metadata.hasPendingWrites;
      if(!confirmed) {
        setResult(old=>old?.machine ? resolveMachine(id,undefined,false) : old);
        return;
      }
      clearTimeout(timer);
      cancelExpiry=watchSaleInventory(snap.data(),setStock);
      setResult(resolveMachine(id,snap.data(),true));
    },error=>{
      if(!active) return;
      cancelExpiry?.();
      clearTimeout(timer);
      recordFailure('locations',error);
      setResult({error:'Otomat bilgisi doğrulanamadı. Tekrar dene.'});
    });
    return ()=>{active=false;cancelExpiry?.();clearTimeout(timer);stop();};
  },[id]);
  const scan=({data}:{data:string})=>{
    if(locked.current) return;
    locked.current=true;
    setTorch(false);
    const key=decodeMachine(data);
    if(!key) setResult({error:'Bu kod bir BeeCup otomatına ait değil.'});
    else if(!db) setResult({error:'Otomat servisine ulaşılamadı.'});
    else setId(key);
  };
  const reset=()=>{
    locked.current=false;
    setResult(undefined);
    setId('');
  };
  const machine=result?.machine;
  const missing=cart.filter(line=>line.quantity>(stock[line.id] ?? 0));
  const confirm=()=>{
    if(!machine || leaving.current) return;
    leaving.current=true;
    router.navigate({pathname:'/(tabs)',params:{selectedLocationId:machine.id,selectedLocationName:machine.name}});
  };
  const scanning=permission?.granted && !id && !result;
  const settings=permission && !permission.granted && !permission.canAskAgain;
  return <View style={styles.root}>
    {scanning && <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torch}
      barcodeScannerSettings={{barcodeTypes:['qr']}} onBarcodeScanned={scan}
      onMountError={()=>setResult({error:'Kamera açılamadı. Kamera iznini kontrol et.'})}/>}
    <SafeAreaView style={styles.flex} edges={['top','left','right']}>
      {scanning ? <View style={styles.overlay}>
        <View style={styles.banner}>
          <Text style={styles.heading}>Otomatı tara</Text>
          <Text style={styles.hint}>BeeCup etiketindeki QR kodu çerçeveye al.</Text>
        </View>
        <View style={styles.frame}><ScanLine size={48} color="#ffffff88"/></View>
        <TouchableOpacity accessibilityLabel={torch?'Feneri kapat':'Feneri aç'} style={styles.light} onPress={()=>setTorch(t=>!t)}>
          <Flashlight size={25} color={torch?'#ECF39E':'white'}/>
        </TouchableOpacity>
      </View> : <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>BEECUP   /   OTOMAT</Text>
          {!permission || (id && !result) ? <View>
            <ActivityIndicator color="#4F772D"/>
            <Text style={styles.body}>{id?'Otomat kontrol ediliyor…':'Kamera hazırlanıyor…'}</Text>
          </View> : !permission.granted ? <>
            <Text style={styles.title}>Kamera izni gerekiyor</Text>
            <Text style={styles.body}>Otomatın üzerindeki QR kodu okumak için kameranı kullanıyoruz.</Text>
            <TouchableOpacity style={styles.primary} onPress={()=>settings ? void Linking.openSettings().then(()=>refresh()) : void requestPermission()}>
              <Text style={styles.action}>{settings?'Ayarları aç':'Kameraya izin ver'}</Text>
            </TouchableOpacity>
          </> : <>
            <Text style={styles.title}>{machine?.name || 'Otomat seçilemedi'}</Text>
            {!!machine?.address && <Text style={styles.address}>{machine.address}</Text>}
            <Text style={styles.body}>{result?.error || (count
              ? 'Bu otomatı seçersen sepetindeki ürünler yeni stokla karşılaştırılacak. Ödeme alınmaz.'
              : 'Önündeki otomat bu mu? Seçtiğinde güncel menüsü açılacak. Ödeme alınmaz.')}</Text>
            {machine && missing.length>0 && <View style={styles.warning}>
              <Text style={styles.warnTitle}>Sepetinde stoğu yetersiz ürünler var</Text>
              {missing.map(item=><Text key={item.id} style={styles.warnLine}>{item.name} · {item.quantity} adet istedin, {stock[item.id] ?? 0} adet var</Text>)}
            </View>}
            {machine && <TouchableOpacity style={styles.primary} onPress={confirm}><Text style={styles.action}>Seç ve menüyü aç</Text></TouchableOpacity>}
            <TouchableOpacity onPress={reset} style={styles.secondary}><Text style={styles.link}>Tekrar tara</Text></TouchableOpacity>
          </>}
          <TouchableOpacity style={styles.secondary} onPress={()=>router.navigate('/(tabs)/beebul')}>
            <Text style={styles.link}>BeeBul’dan otomat seç</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>}
    </SafeAreaView>
  </View>;
}
const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:'#132A13'},flex:{flex:1},
  overlay:{flex:1,alignItems:'center',justifyContent:'space-around',padding:20},
  banner:{backgroundColor:'#102610DD',borderRadius:22,padding:18},
  heading:{color:'white',textAlign:'center',fontWeight:'800',fontSize:24},
  hint:{color:'white',textAlign:'center',marginTop:6},
  frame:{width:'76%',maxWidth:300,aspectRatio:1,borderWidth:3,borderColor:'#ECF39E',borderRadius:30,alignItems:'center',justifyContent:'center'},
  light:{backgroundColor:'#102610CC',padding:16,borderRadius:32},
  content:{flexGrow:1,justifyContent:'center',padding:20},
  card:{backgroundColor:'#fff',padding:24,borderRadius:28},
  eyebrow:{color:'#4F772D',fontWeight:'800',fontSize:12,letterSpacing:1,marginBottom:16},
  title:{color:'#132A13',fontSize:25,fontWeight:'900'},
  address:{color:'#4F772D',fontSize:16,marginTop:6},
  body:{color:'#475448',lineHeight:23,fontSize:16,marginVertical:16},
  warning:{padding:14,backgroundColor:'#FFF6E6',borderRadius:14,marginBottom:16},
  warnTitle:{color:'#753808',fontWeight:'700'},
  warnLine:{color:'#753808',marginTop:6},
  primary:{backgroundColor:'#4F772D',padding:16,borderRadius:18},
  action:{color:'white',fontWeight:'700',textAlign:'center',fontSize:16},
  secondary:{padding:14},link:{textAlign:'center',fontWeight:'700',color:'#36571F'}
});
