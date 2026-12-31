import React,{useEffect,useState} from 'react';
import {View,Text,Pressable,Alert} from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import {useCart} from '../context/CartContext';
import {db} from '../firebase';
import {useStarHistory} from '../services/useStarHistory';
import {inWindow} from '../services/catalogue';
import {alertKey} from '../services/discovery';

export default function Inbox({uid}:{uid:string}){
  const {market}=useCart();
  const {rows,message}=useStarHistory(db,uid);
  const [more,expand]=useState(false);
  const [seen,set]=useState<string[]>([]);
  const key=alertKey(uid,'inbox');
  useEffect(()=>{
    let live=true;
    Storage.getItem(key).then(raw=>{const ids=JSON.parse(raw||'[]');if(live&&Array.isArray(ids))set(ids);}).catch(()=>{});
    return ()=>{live=false};
  },[key]);
  const all=[
    ...market.products.filter(p=>p.announcement&&inWindow(p)).map(p=>({id:JSON.stringify([p.id,p.announcement,p.starts]),title:p.name,body:p.announcement})),
    ...rows.map(r=>({id:r.id,title:r.title,body:(r.delta>0?'+':'')+r.delta+' yıldız · '+r.date}))
  ];
  const fresh=all.filter(m=>!seen.includes(m.id));
  return <View style={{gap:10,backgroundColor:'white',borderRadius:22,padding:18}}>
    <Text style={{color:'#153F30',fontSize:18,fontWeight:'800'}}>Gelen kutusu · {fresh.length} yeni</Text>
    {all.length===0 && <Text>{message||'Henüz bildirimin yok.'}</Text>}
    {all.slice(0,more?all.length:5).map(m=><View key={m.id} style={{gap:3,paddingVertical:5}}>
      <Text style={{color:'#153F30',fontWeight:seen.includes(m.id)?'400':'800'}}>{seen.includes(m.id)?'':'●  '}{m.title}</Text>
      <Text style={{color:'#526556'}}>{m.body}</Text>
    </View>)}
    {all.length>5 && <Pressable onPress={()=>expand(!more)}><Text>{more?'Daralt':'Tümünü göster'}</Text></Pressable>}
    {fresh.length>0 && <Pressable style={{paddingVertical:12}} onPress={async()=>{
      const ids=[...new Set([...all.map(m=>m.id),...seen])].slice(0,150);
      try{await Storage.setItem(key,JSON.stringify(ids));set(ids)}catch{Alert.alert('Okundu bilgisi kaydedilemedi.')}
    }}><Text style={{fontWeight:'700',color:'#164635'}}>Tümünü okundu olarak işaretle</Text></Pressable>}
  </View>;
}
