import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect,useState,useRef} from 'react';
import {Alert,DeviceEventEmitter} from 'react-native';

export function useFavorites(uid?:string,namespace="favorites"){
  const key='beecup.'+namespace+'.'+(uid?'user.'+uid:'guest');
  const [saved,set]=useState<{key:string;ids:string[]}>();
  const writing=useRef(false);
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(key).then(value=>{
      const ids=value?JSON.parse(value):[];
      if(live)set({key,ids:Array.isArray(ids)?ids.filter(v=>typeof v==='string'):[]});
    }).catch(()=>{if(live)Alert.alert('Favoriler okunamadı.');});
    const listener=DeviceEventEmitter.addListener(key,(ids:string[])=>{live=false;set({key,ids});});
    return ()=>{live=false;listener.remove();};
  },[key]);
  const ids=saved?.key===key?saved.ids:[];
  async function toggle(id:string){
    if(writing.current || saved?.key!==key)return;
    const next=ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
    writing.current=true;
    try{
      await AsyncStorage.setItem(key,JSON.stringify(next));
      DeviceEventEmitter.emit(key,next);
    }catch{Alert.alert('Favoriler kaydedilemedi.');}
    finally{writing.current=false;}
  }
  return {ids,toggle,ready:saved?.key===key};
}
