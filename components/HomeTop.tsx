import {LinearGradient} from 'expo-linear-gradient';
import React,{useEffect,useState} from 'react';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import Svg,{Polygon} from 'react-native-svg';
import {Bell,ChevronRight,MapPin,X} from 'lucide-react-native';
import {useRouter} from 'expo-router';
import {doc,onSnapshot} from 'firebase/firestore';
import {auth,db} from '../firebase';
import {rewardSummary,walletText} from '../services/rewards';
import {greeting} from '../services/home';

export function Comb({filled}:{filled:number}){
  return <Svg width={92} height={54} viewBox="0 0 92 54">
    {Array.from({length:15},(_,i)=><Polygon key={i} points="8,0 15,4 15,12 8,16 1,12 1,4"
      transform={`translate(${i%5*16+(i>=5 && i<10?8:0)} ${Math.floor(i/5)*14+5})`}
      fill={i<filled?'#FFD16A':'#FFFFFF35'}/>)}
  </Svg>;
}

type Props={uid?:string;location?:string;stock:string;reset:()=>void};
export default function HomeTop({uid,location,stock,reset}:Props){
  const router=useRouter();
  const [profile,set]=useState<{fullName?:unknown;points?:unknown;balance?:unknown}>();
  const [hour,tick]=useState(new Date().getHours());
  useEffect(()=>{
    const timer=setInterval(()=>tick(new Date().getHours()),60000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    if(!uid || !db)return;
    return onSnapshot(doc(db,'users',uid),{includeMetadataChanges:true},snap=>{
      set(snap.metadata.fromCache || snap.metadata.hasPendingWrites?undefined:snap.data());
    },()=>set(undefined));
  },[uid]);
  const reward=rewardSummary(profile?.points);
  const go=(mode:string)=>router.push({pathname:'/(tabs)/profile',params:{mode}});
  return <View style={{paddingHorizontal:18,paddingTop:4,gap:10}}>
    <View style={s.row}>
      <Text numberOfLines={1} style={s.title}>{greeting(hour,profile?.fullName || (uid?auth?.currentUser?.displayName:null))}</Text>
      <TouchableOpacity accessibilityLabel="Bildirim ayarları" accessibilityRole="button" style={s.icon} onPress={()=>router.push('/notifications')}>
        <Bell size={21} color="#173821"/>
      </TouchableOpacity>
    </View>
    <LinearGradient colors={['#103B31','#225744','#34694B']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.card}>
      <View pointerEvents="none" style={s.glow}/>
      {uid && !reward?<TouchableOpacity style={[s.row,{minHeight:44}]} onPress={()=>router.push('/(tabs)/profile')}>
        <Text style={[s.caption,{flex:1}]}>BeeCup Cüzdan</Text><Text style={s.light}>Hesabıma git  →</Text>
      </TouchableOpacity>:uid?<TouchableOpacity accessibilityRole="button" accessibilityHint="Hesabımı açar" style={[s.row,{minHeight:44}]} onPress={()=>router.push('/(tabs)/profile')}>
        <View style={{flex:1,gap:4}}>
          <Text style={s.caption}>BeeCup Cüzdan</Text>
           {walletText(profile?.balance)!=='—' && <Text style={s.amount}>{walletText(profile?.balance)}</Text>}
          <Text style={s.light}>{reward?reward.available?reward.available+' ürün hediyen hazır': 'Hediyene '+reward.missing+' yıldız kaldı':'Hesabımı görüntüle'}</Text>
        </View>
        <View style={{alignItems:'center'}}>
          <Comb filled={reward?.remainder || (reward?.available?15:0)}/>
          <Text style={s.caption}>{reward?reward.points+' yıldız':'—'}</Text>
        </View>
        <ChevronRight size={18} color="#FFDC84"/>
      </TouchableOpacity>:<>
        <View style={s.row}>
          <View style={{flex:1,gap:5}}>
            <Text style={s.amount}>BeeCup</Text>
            <Text style={s.light}>Katıl, 5 yıldız kazan. 15 yıldızla dilediğin ürünü seç.</Text>
          </View>
          <Comb filled={5}/>
        </View>
        <View style={[s.row,{marginTop:12}]}>
          {['Katıl','Giriş yap'].map((text,i)=><TouchableOpacity key={text} accessibilityRole="button" style={[s.button,i===0 && {backgroundColor:'#FFD16A'}]} onPress={()=>go(i?'login':'register')}>
            <Text style={{fontWeight:'700',color:i?'white':'#193B24'}}>{text}</Text>
          </TouchableOpacity>)}
        </View>
      </>}
    </LinearGradient>
    <View style={[s.row,s.location]}>
      <TouchableOpacity accessibilityRole="button" style={[s.row,{flex:1,paddingVertical:12}]} onPress={()=>router.push('/(tabs)/beebul')}>
        <MapPin color="#416530" size={21}/>
        <View style={{flex:1,gap:3}}>
          <Text style={{fontSize:16,color:'#193B24',fontWeight:'700'}}>{location || 'BeeBul ile otomat seç'}</Text>
          <Text style={{color:'#496044',fontSize:13}}>{location?stock:'Yakınındaki otomatların stoklarını gör'}</Text>
        </View>
        <ChevronRight size={18} color="#416530" style={{marginRight:8}}/>
      </TouchableOpacity>
      {location && <TouchableOpacity style={s.icon} accessibilityRole="button" accessibilityLabel="Otomat seçimini kaldır" onPress={reset}><X size={18} color="#193B24"/></TouchableOpacity>}
    </View>
  </View>;
}
const s=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:8},
  title:{flex:1,fontSize:23,fontWeight:'800',letterSpacing:-0.6,color:'#173821'},
  icon:{backgroundColor:'#fff',borderRadius:22,width:44,height:44,alignItems:'center',justifyContent:'center'},
  card:{paddingHorizontal:18,paddingVertical:15,borderRadius:23,overflow:'hidden'},
  glow:{position:'absolute',width:230,height:230,borderRadius:115,right:-56,top:-65,borderWidth:25,borderColor:'#FFFFFF09',backgroundColor:'#FFFFFF06'},
  location:{paddingLeft:12,backgroundColor:'#E7F0E7',borderRadius:16},
  amount:{color:'white',fontSize:27,letterSpacing:-0.7,fontWeight:'800',fontVariant:['tabular-nums']},
  light:{color:'#EFF5E2',fontSize:13,lineHeight:18},
  caption:{color:'#FFDC84',fontSize:13,fontWeight:'700'},
  button:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:16,minHeight:44,backgroundColor:'#FFFFFF20'}
});
