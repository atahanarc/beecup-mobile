import React,{useState} from 'react';
import {View,Text,TouchableOpacity,TextInput,StyleSheet,Share,Alert} from 'react-native';
import {auth} from '../firebase';
import {useInvite} from '../services/useInvite';

export default function Invitations({uid}:{uid:string}){
  const {summary,message,busy,run,text}=useInvite(auth,uid,process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN);
  const [code,edit]=useState('');
  const [expanded,show]=useState(false);
  return <View style={{paddingHorizontal:22,paddingVertical:12,gap:10}}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>{
      show(!expanded);if(!expanded) void run();
    }} style={{paddingVertical:12}}>
      <Text style={s.title}>Davet et ve 5 yıldız kazan   {expanded?'−':'+'}</Text>
    </TouchableOpacity>
    {expanded && <>
      {summary && <>
        <Text style={s.body}>İkiniz de telefonunuzu SMS ile doğruladıktan sonra yeni üye olan arkadaşın e-postasını doğrulayıp kodunu kullandığında ikiniz de 5 yıldız kazanırsınız. Arkadaşının üyelik hediyesiyle birlikte toplam 10 yıldızı olur.</Text>
        <Text selectable style={s.title}>Kodun · {summary.code}</Text>
        <Text style={s.body}>Kabul edilen davetler · {summary.count}</Text>
      </>}
      <TouchableOpacity accessibilityRole="button" style={s.button} onPress={async()=>{
        try{await Share.share({message:text});}catch{Alert.alert('Paylaşım açılamadı.');}
      }}><Text style={s.label}>{summary?'Kodumu paylaş':'Menü bağlantısını paylaş'}</Text></TouchableOpacity>
      {summary && !summary.accepted && <>
        <Text style={s.body}>Sana gelen bir kod varsa bir kez kullanabilirsin. Kod üyeliğinden önce oluşturulmuş olmalı.</Text>
        <TextInput style={s.input} accessibilityLabel="Davet kodu" placeholder="Davet kodu" autoCapitalize="characters"
          value={code} onChangeText={edit} autoCorrect={false} maxLength={12}/>
        <TouchableOpacity accessibilityRole="button" disabled={busy} style={s.button} onPress={()=>run(code)}>
          <Text style={s.label}>Daveti kabul et</Text>
        </TouchableOpacity>
      </>}
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>run()} style={{paddingVertical:12}}>
        <Text style={s.body}>{busy?'Kontrol ediliyor…':'Davetleri yenile'}</Text>
      </TouchableOpacity>
      {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
    </>}
  </View>;
}
const s=StyleSheet.create({
  title:{fontSize:17,fontWeight:'700',color:'#173C29'},
  body:{fontSize:15,lineHeight:22,color:'#365336'},
  input:{borderWidth:1,borderColor:'#879882',padding:14,borderRadius:14,fontSize:17,color:'#173C29'},
  button:{backgroundColor:'#315D30',borderRadius:16,padding:15},
  label:{color:'white',fontWeight:'700',textAlign:'center'},
});
