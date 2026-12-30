import {useRouter} from 'expo-router';
import {ArrowLeft,MapPin} from 'lucide-react-native';
import React,{useState} from 'react';
import {Text,View,ScrollView,TouchableOpacity,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useCart} from '../context/CartContext';
import {auth,db} from '../firebase';
import {onAuthStateChanged} from 'firebase/auth';
import {doc,onSnapshot} from 'firebase/firestore';
import {review,rewardReview} from '../services/cart';

const money=(cents:number)=>'₺'+(cents/100).toLocaleString('tr-TR',{minimumFractionDigits:2});
export default function Review(){
  const router=useRouter();
  const {market,cart}=useCart();
  const latest=review(cart,market);
  const [initial]=useState(()=>JSON.stringify(latest));
  const changed=!latest || JSON.stringify(latest)!==initial;
  const [points,setPoints]=useState(0);
  const [chosen,choose]=useState('');
  React.useEffect(()=>{
    const store=db;
    if(!auth || !store) return;
    let stop:()=>void=()=>{};
    const unsubscribe=onAuthStateChanged(auth,user=>{
      stop();
      setPoints(0);
      choose('');
      if(user) stop=onSnapshot(doc(store,'users',user.uid),{includeMetadataChanges:true},snap=>{
        if(auth?.currentUser?.uid!==user.uid) return;
        const value=snap.data()?.points;
        setPoints(!snap.metadata.fromCache && Number.isSafeInteger(value)?value:0);
      },()=>setPoints(0));
    });
    return ()=>{unsubscribe();stop();};
  },[]);
  const gift=changed?null:rewardReview(latest,chosen,points);
  const back=()=>router.canGoBack()?router.back():router.replace('/(tabs)/cart');
  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.body}>
      <TouchableOpacity onPress={back} accessibilityLabel="Sepete dön" style={styles.back}>
        <ArrowLeft size={22} color="#132A13"/><Text style={styles.label}>Sepetim</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Sipariş özeti</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <MapPin color="#4F772D" size={22}/>
          <Text style={[styles.label,styles.flex]}>{market.location || 'Otomat seçilmedi'}</Text>
        </View>
        {changed ? <Text style={styles.warning}>Sepet, fiyat veya stok bilgisi değişti ya da doğrulanamadı. Sepetini yeniden kontrol et.</Text> :
          <>
            {cart.map(line=><View key={line.id} style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.label}>{line.name}</Text>
                <Text style={styles.note}>{line.quantity} × {money(Math.round(line.product!.price*100))}</Text>
                {points>=15 && <TouchableOpacity accessibilityRole="button"
                  accessibilityState={{selected:gift!==null && chosen===line.id}}
                  onPress={()=>choose(chosen===line.id?'':line.id)} style={{paddingVertical:12}}>
                  <Text style={{color:'#436727',fontWeight:'700'}}>{chosen===line.id?'Seçimi kaldır':'15 yıldızla 1 adet seç'}</Text>
                </TouchableOpacity>}
              </View>
              <Text style={styles.label}>{money(line.cents)}</Text>
            </View>)}
            <View style={styles.row}><Text style={[styles.total,styles.flex]}>Sepet toplamı</Text>
              <Text style={styles.total}>{money(latest.amountCents)}</Text></View>
            {gift && <View style={{paddingBottom:18,gap:6}}>
              <Text style={styles.label}>Ödül · {cart.find(line=>line.id===chosen)?.name} × 1</Text>
              <Text style={styles.total}>15 yıldız · 0 TL</Text>
              <Text style={styles.note}>Ödül ayrı bir işlem olarak alınır. Sepet toplamı değişmez.</Text>
            </View>}
          </>}
      </View>
      <Text style={styles.note}>Ödeme ve ödül teslimi henüz açık değil. Yıldız harcanmaz. Bu ekranda stok ayrılmaz ve sipariş oluşturulmaz.</Text>
      <TouchableOpacity style={styles.button} onPress={back}><Text style={styles.action}>Sepete dön</Text></TouchableOpacity>
    </ScrollView>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#F7F9F4'},body:{padding:20,gap:20},
  back:{flexDirection:'row',gap:10,alignItems:'center',minHeight:44},
  title:{color:'#132A13',fontSize:30,fontWeight:'900'},
  card:{backgroundColor:'white',borderRadius:24,paddingHorizontal:18},
  row:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:18,borderBottomColor:'#EDF1E8',borderBottomWidth:1},
  flex:{flex:1},label:{color:'#132A13',fontSize:16,fontWeight:'700'},
  note:{color:'#546250',fontSize:15,lineHeight:22,marginTop:4},
  warning:{color:'#853D12',fontSize:16,lineHeight:24,marginVertical:16},
  total:{fontSize:21,fontWeight:'800',color:'#36571F'},
  button:{backgroundColor:'#4F772D',borderRadius:18,padding:18},
  action:{color:'white',fontWeight:'700',textAlign:'center',fontSize:16}
});
