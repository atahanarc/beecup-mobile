import Storage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {AppState} from 'react-native';
import {alertKey,unseen} from './discovery';
import {promoRequest} from './usePromo';
import {auth} from '../firebase';

const checking=new Set<string>();
export async function notifyMember(uid:string,deals:{code:string;end:number}[],active:()=>boolean){
  if(checking.has(uid))return;
  checking.add(uid);
  const allowed=async(kind:string)=>(await Storage.getItem(alertKey(uid,kind)))==='1';
  const current=()=>active() && auth?.currentUser?.uid===uid && AppState.currentState==='active';
  try{
    const campaigns=await allowed('offers'),birthday=await allowed('birthday');
    if(!current() || !(campaigns||birthday) || !(await Notifications.getPermissionsAsync()).granted)return;
    async function send(kind:string,body:string){
      if(!await allowed(kind) || !current())return false;
      await Notifications.scheduleNotificationAsync({content:{title:'BeeCup',body},trigger:{channelId:'bee-rewards'}});
      return true;
    }
    if(campaigns && deals.length){
      const key=alertKey(uid,'seen');
      const seen:string[]=JSON.parse(await Storage.getItem(key)??'[]');
      const fresh=unseen(deals,seen,Date.now());
      if(fresh.length && await send('offers','Yeni yıldız fırsatların var. Ana sayfada kampanyalara göz at.'))
        await Storage.setItem(key,JSON.stringify([...seen,...fresh]));
    }
    if(birthday && current()){
      const key=alertKey(uid,'lastBirthday');
      const {birthday:b}=await promoRequest(auth,uid,process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN,{action:'perks'});
      if(b?.state==='ready' && b.year && await Storage.getItem(key)!==b.year &&
        await send('birthday','İyi ki doğdun! Hesabım → Ödüllerim → Rozetlerim bölümünden hediyeni alabilirsin.'))
        await Storage.setItem(key,b.year);
    }
  }finally{checking.delete(uid);}
}
