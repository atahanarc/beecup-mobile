import {notifyMember} from '../services/memberAlerts';
import React,{useState,useCallback} from 'react';
import {useFocusEffect} from 'expo-router';
import {AppState,Alert,ScrollView,Text,TouchableOpacity,useWindowDimensions} from 'react-native';
import {auth} from '../firebase';
import {promoRequest,promoError} from '../services/usePromo';

type Deal={code:string;stars:number;end:number};
const origin=process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN;
export default function Offers({uid}:{uid:string}){
  const [rows,set]=useState<Deal[]>([]);
  const [busy,wait]=useState(false);
  const {width}=useWindowDimensions();
  useFocusEffect(useCallback(()=>{
    let live=true;
    let running=false;
    async function refresh(){
      if(running || AppState.currentState!=='active')return;
      running=true;
      try{
        const data=await promoRequest(auth,uid,origin,{action:'featured'});
        if(live){
          set(data.items);
          void notifyMember(uid,data.items,()=>live).catch(()=>{});
        }
      }catch{if(live)set([]);}finally{running=false;}
    }
    void refresh();
    const sub=AppState.addEventListener('change',v=>{if(v==='active')void refresh();});
    const timer=setInterval(refresh,120000);
    return ()=>{live=false;sub.remove();clearInterval(timer);};
  },[uid]));
  async function claim(code:string){
    if(busy)return;
    wait(true);
    try{
      const result=await promoRequest(auth,uid,origin,{action:'redeem',code});
      set(old=>old.filter(row=>row.code!==code));
      Alert.alert(result.stars+' yıldız kazandın!');
    }catch(e){Alert.alert(promoError(e));}finally{wait(false);}
  }
  if(!rows.length)return null;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:18,gap:10,paddingTop:12}}>
    {rows.map(row=><TouchableOpacity accessibilityRole="button" key={row.code} disabled={busy}
      style={{width:width-(rows.length>1?64:36),padding:16,borderRadius:18,backgroundColor:'#FFE3A0',gap:4}}
      onPress={()=>claim(row.code)}>
      <Text style={{fontSize:17,fontWeight:'800',color:'#193B24'}}>{row.stars} yıldızı al →</Text>
      <Text style={{color:'#4B421F'}}>{row.code} · {new Date(row.end).toLocaleString('tr-TR')} tarihine kadar, kontenjanla sınırlı</Text>
    </TouchableOpacity>)}
  </ScrollView>;
}
