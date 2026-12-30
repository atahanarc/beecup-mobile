import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect,useState,useRef} from 'react';
import {Alert} from 'react-native';

export function useFavorites(uid?:string){
  const key='beecup.favorites.'+(uid?'user.'+uid:'guest');
  const [saved,set]=useState<{key:string;ids:string[]}>();
  const writing=useRef(false);
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(key).then(value=>{
      const ids=value?JSON.parse(value):[];
      if(live)set({key,ids:Array.isArray(ids)?ids.filter(v=>typeof v==='string'):[]});
    }).catch(()=>{if(live)Alert.alert('Favoriler okunamadı.');});
    return ()=>{live=false;};
  },[key]);
  const ids=saved?.key===key?saved.ids:[];
  async function toggle(id:string){
    if(writing.current || saved?.key!==key)return;
    const next=ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
    writing.current=true;
    try{
      await AsyncStorage.setItem(key,JSON.stringify(next));
      set(old=>old?.key===key?{key,ids:next}:old);
    }catch{Alert.alert('Favoriler kaydedilemedi.');}
    finally{writing.current=false;}
  }
  return {ids,toggle};
}
