import {AndroidImportance} from "expo-notifications";
import Inbox from '../components/Inbox';
import Storage from '@react-native-async-storage/async-storage';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '../firebase';
import {alertKey} from '../services/discovery';
import * as Notifications from 'expo-notifications';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, Clock3 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hours, lunchId, lunchRequest, scheduledTime } from '../services/lunch';

type News = { ready(): boolean; enabled(): boolean; setEnabled(on:boolean): Promise<boolean> };
const native = Platform.OS === 'android' ? requireOptionalNativeModule<News>('BeeNews') : null;
const news = native?.ready() ? native : null;
const green = '#132A13';
const track = {false:'#D9DFD5', true:'#4F772D'};

async function ask(channelId:string) {
  if (Platform.OS === 'android') {
    const channel = await Notifications.setNotificationChannelAsync(channelId, {
      name: channelId === lunchId ? 'Öğle molası' : channelId==='bee-rewards'?'BeeCup ödülleri':'Menü haberleri',
      importance: AndroidImportance.DEFAULT,
    });
    if (channel?.importance === AndroidImportance.NONE) return false;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted;
}

export default function NotificationSettings() {
  const router = useRouter();
  const [notice,setNotice] = useState("");
  const changing = React.useRef(false);
  const [uid,user]=useState('');
  const [choices,choose]=useState<Record<string,boolean>>({});
  useEffect(()=>auth && onAuthStateChanged(auth,account=>{
    const id=account?.emailVerified?account.uid:'';
    user(id);choose({});
    if(id)for(const kind of ['birthday','offers','stock']){
      Storage.getItem(alertKey(id,kind)).then(v=>{
        if(auth?.currentUser?.uid===id)choose(old=>({...old,[kind]:v==='1'}));
      }).catch(()=>setNotice('Bildirim tercihleri okunamadı.'));
    }
  }),[]);
  const [time,setTime] = useState('12:00');
  const [on,setOn] = useState(false);
  const [remote,setRemote] = useState(!!news?.enabled());
  const [busy,setBusy] = useState(true);
  const [blocked,setBlocked] = useState(false);
  useEffect(()=>{
    let active = true;
    const refresh = async () => {
      try {
        const requests = await Notifications.getAllScheduledNotificationsAsync();
        const status = await Notifications.getPermissionsAsync();
        const saved = scheduledTime(requests);
        if (active) {
          setOn(saved !== null);
          if (saved) setTime(saved);
          setRemote(!!news?.enabled());
          setBlocked(!status.granted && (!status.canAskAgain || !!saved || !!news?.enabled()));
        }
      } catch {
        if (active) setNotice('Bildirim ayarlarına ulaşılamadı.');
      } finally { if (active) setBusy(false); }
    };
    void refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && !changing.current) void refresh();
    });
    return () => { active = false; sub.remove(); };
  },[]);
  async function change(kind:'lunch'|'news'|'offers'|'birthday'|'stock', enabled:boolean, when = time) {
    if (busy || changing.current) return;
    changing.current = true;
    setBusy(true); setNotice('');
    try {
      if (enabled) {
        if (!await ask(kind === 'lunch' ? lunchId : kind==='news'?'beecup-news':'bee-rewards')) {
          setBlocked(true); return;
        }
        setBlocked(false);
      }
      if(kind==='offers'||kind==='birthday'||kind==='stock'){
        if(!uid || auth?.currentUser?.uid!==uid)return;
        await Storage.setItem(alertKey(uid,kind),enabled?'1':'0');
        if(auth?.currentUser?.uid===uid)choose(old=>({...old,[kind]:enabled}));
      }else if (kind === 'news') {
        if (news) setRemote(await news.setEnabled(enabled));
      } else {
        if (enabled) {
          const request = lunchRequest(when);
          await Notifications.scheduleNotificationAsync({
            ...request, trigger:{...request.trigger, type:Notifications.SchedulableTriggerInputTypes.DAILY}
          });
          setTime(when);
        } else await Notifications.cancelScheduledNotificationAsync(lunchId);
        setOn(enabled);
      }
      setNotice(enabled ? 'Tercihin kaydedildi.' : 'Bildirim kapatıldı.');
    } catch {
      setNotice('Değişiklik kaydedilemedi. Lütfen tekrar dene.');
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }
  return <SafeAreaView style={s.page}>
    <View style={s.nav}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geri" hitSlop={12} onPress={()=>router.back()}><ArrowLeft color={green}/></Pressable>
      <Text style={s.heading}>Bildirimler</Text>
    </View>
    <ScrollView contentContainerStyle={s.stack}>
      {!!uid && <Inbox key={uid} uid={uid}/>}
      <View style={s.card}>
        <View style={s.row}>
          <Clock3 color="#4F772D" size={24}/>
          <Text style={s.name}>Öğle molası</Text>
          <Switch accessibilityLabel="Günlük öğle hatırlatması" disabled={busy} value={on}
            onValueChange={v=>change('lunch',v)} trackColor={track}/>
        </View>
        <Text style={s.body}>Her gün seçtiğin saatte bu telefonda hatırlat. İnternet bağlantısı gerekmez.</Text>
        <View style={s.times}>{hours.map(h=>
          <Pressable accessibilityRole="button" accessibilityState={{selected:h===time,disabled:busy}}
            key={h} disabled={busy} onPress={()=>on ? change('lunch',true,h) : setTime(h)}
            style={[s.pill,h===time && {backgroundColor:green}]}>
            <Text style={[s.time,h===time && {color:'white'}]}>{h}</Text>
          </Pressable>)}</View>
      </View>
      {uid && <View style={s.card}>
        {(['offers','birthday','stock'] as const).map(kind=>{
          const label=kind==='stock'?'Favorim stokta':kind==='offers'?'Yıldız kampanyaları':'Doğum günü hediyesi';
          return <View key={kind} style={s.row}><Text style={s.name}>{label}</Text>
            <Switch accessibilityLabel={label} disabled={busy || choices[kind]===undefined}
              value={!!choices[kind]} onValueChange={v=>change(kind,v)} trackColor={track}/>
          </View>;
        })}
        <Text style={s.body}>Uygulama açıkken fırsatları ve seçtiğin otomatın stoklarını kontrol ederiz. Uygulama kapalıyken bildirim gönderilmez.</Text>
      </View>}
      {news && <View style={s.card}>
        <View style={s.row}>
          <Bell color="#4F772D" size={22}/>
          <Text style={s.name}>Menü haberleri</Text>
          <Switch accessibilityLabel="Menü haberlerini al" disabled={busy} value={remote}
            onValueChange={v=>change('news',v)} trackColor={track}/>
        </View>
        <Text style={s.body}>Yeni ürün duyurularını bu cihazda al. İstediğin zaman kapatabilirsin.</Text>
      </View>}
      {blocked && <Pressable accessibilityRole="button" onPress={()=>Linking.openSettings()} style={s.card}>
        <Text style={s.body}>Bildirim izni kapalı. Telefon ayarlarını aç</Text>
      </Pressable>}
      <Text accessibilityLiveRegion="polite" style={s.body}>{busy ? 'İşleniyor…' : notice}</Text>
    </ScrollView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  page:{flex:1, backgroundColor:'#F7F9F4'},nav:{flexDirection:'row', alignItems:'center',gap:18,padding:22},
  heading:{fontSize:25,fontWeight:'700',color:green},stack:{paddingHorizontal:18,paddingBottom:40,gap:14},
  card:{padding:18,borderRadius:22,backgroundColor:'#FFF',gap:15,borderWidth:1,borderColor:'#E5EADD'},
  row:{flexDirection:'row',alignItems:'center',gap:10},name:{fontSize:18,fontWeight:'700',color:green,flex:1},
  body:{fontSize:15,lineHeight:22,color:'#475746'},times:{flexDirection:'row',flexWrap:'wrap',gap:7},
  pill:{minHeight:44,minWidth:60,flexGrow:1,alignItems:'center',justifyContent:'center',backgroundColor:'#EFF3E8',borderRadius:14,paddingHorizontal:8},
  time:{fontWeight:'600',fontSize:15,color:green},
});
