import Storage from '@react-native-async-storage/async-storage';
import {useEffect} from 'react';
import {AppState} from 'react-native';
import * as Notifications from 'expo-notifications';
import {auth} from '../firebase';
import {returned} from './catalogue';
import {alertKey} from './discovery';

export function useRestock(uid:string|undefined,site:string|undefined,inventory:Record<string,number>|undefined,favorites:string[]){
  useEffect(()=>{
    if(!uid||!site||!inventory)return;
    let live=true;
    const valid=()=>live && auth?.currentUser?.uid===uid && AppState.currentState==='active';
    async function check(account:string,venue:string,ids:string[]){
      const key=alertKey(account,'stock.'+venue);
      const previous=JSON.parse(await Storage.getItem(key)??'null');
      if(!valid())return;
      const changed=returned(Array.isArray(previous)?previous:null,ids,favorites);
      if(changed.length && await Storage.getItem(alertKey(account,'stock'))==='1' &&
        (await Notifications.getPermissionsAsync()).granted && valid()){
        await Notifications.scheduleNotificationAsync({content:{title:'BeeCup',body:'Favorilerinden bir ürün seçtiğin otomatta yeniden stokta.'},trigger:{channelId:'bee-rewards'}});
      }
      if(valid())await Storage.setItem(key,JSON.stringify(ids));
    }
    const refresh=()=>void check(uid,site,Object.keys(inventory)).catch(()=>{});
    refresh();
    const listener=AppState.addEventListener('change',s=>{if(s==='active')refresh();});
    return ()=>{live=false;listener.remove()};
  },[uid,site,inventory,favorites]);
}
