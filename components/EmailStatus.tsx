import React,{useEffect} from 'react';
import {AppState,View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {type User} from 'firebase/auth';
import {useVerification} from '../services/useVerification';

export default function EmailStatus({account,onVerified}:{account:User;onVerified:()=>void}){
  const {busy,verified,seconds,run,message}=useVerification(account);
  const previous=React.useRef(verified);
  useEffect(()=>{
    if(verified && !previous.current) onVerified();
    previous.current=verified;
  },[verified,onVerified]);
  useEffect(()=>{
    if(verified) return;
    const sub=AppState.addEventListener('change',status=>{
      if(status==='active') void run('resume');
    });
    return ()=>sub.remove();
  },[run,verified]);
  if(verified) return <Text style={styles.done}>✓ E-posta doğrulandı</Text>;
  return <View style={styles.box}>
    <Text style={styles.title}>E-postanı doğrula</Text>
    <Text accessibilityLiveRegion="polite" style={styles.note}>{message || 'E-postana gelen bağlantıyı aç. Ardından buradan kontrol edebilirsin.'}</Text>
    <View style={styles.actions}>
      <TouchableOpacity accessibilityRole="button" disabled={busy || seconds>0} onPress={()=>run('send')}>
        <Text style={[styles.action,(busy || seconds>0) && styles.disabled]}>{seconds ? 'Tekrar gönder ('+seconds+' sn)' : 'Bağlantı gönder'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>run('check')}>
        <Text style={styles.action}>{busy?'İşlem sürüyor…':'Kontrol et'}</Text>
      </TouchableOpacity>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  box:{backgroundColor:'white',borderRadius:18,marginHorizontal:20,marginBottom:12,padding:16},
  title:{fontWeight:'700',fontSize:17,color:'#132A13'},
  note:{color:'#465646',lineHeight:21,marginTop:6},
  actions:{flexDirection:'row',flexWrap:'wrap',columnGap:20},
  action:{color:'#36571F',fontWeight:'700',paddingVertical:14},
  disabled:{color:'#686F65'},done:{color:'#36571F',marginHorizontal:24,marginBottom:14}
});
