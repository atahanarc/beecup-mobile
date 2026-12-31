import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import {collection,query,orderBy,limit,onSnapshot} from 'firebase/firestore';
import {db} from '../firebase';
import {walletText} from '../services/rewards';

export function Balance({uid,balance}:{uid:string;balance:unknown}){
  const [lines,set]=useState<string[]>(['Kontrol ediliyor…']);
  useEffect(()=>{
    if(!db)return;
    return onSnapshot(query(collection(db,'users',uid,'balanceHistory'),orderBy('createdAt','desc'),limit(25)),{includeMetadataChanges:true},snap=>{
      if(snap.metadata.fromCache)return;
      set(snap.empty?['Henüz bakiye hareketin yok.']:snap.docs.map(d=>{
        const {createdAt,delta}=d.data();
        return (createdAt?.toDate?.().toLocaleDateString('tr-TR')??'')+'   '+(delta<0?'−':'+')+walletText(Math.abs(delta));
      }));
    },()=>set(['Hareketler şu anda yüklenemiyor.']));
  },[uid]);
  return <View style={{gap:12}}>
    <Text style={{fontSize:23,fontWeight:'800',color:'#164635'}}>Bakiye · {walletText(balance)}</Text>
    <Text>İlk yüklemede 10 yıldız kazanırsın. En az 400 TL yükleyebilirsin. Yükleme henüz açılmadı.</Text>
    <Text style={{fontWeight:'700'}}>Son bakiye hareketleri</Text>
    {lines.map((line,i)=><Text key={i}>{line}</Text>)}
  </View>;
}
