import React from 'react';
import {View,Text,TextInput,TouchableOpacity} from 'react-native';
import {auth} from '../firebase';
import {usePromo} from '../services/usePromo';

export default function Promo({uid}:{uid:string}){
  const p=usePromo(auth,uid,process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN);
  return <View style={{padding:20,gap:12,backgroundColor:'white',borderRadius:18,marginHorizontal:18}}>
    <Text style={{fontWeight:'700',fontSize:17,color:'#173C29'}}>Promosyon kodu</Text>
    <TextInput accessibilityLabel="Promosyon kodu" autoCorrect={false} autoCapitalize="characters"
      placeholder="Kodunu gir" value={p.code} editable={!p.busy} onChangeText={p.edit}
      onSubmitEditing={p.redeem} style={{borderWidth:1,borderColor:'#9DAC97',borderRadius:14,padding:14,color:'#183C29'}}/>
    <TouchableOpacity accessibilityRole="button" disabled={p.busy} onPress={p.redeem}
      style={{padding:14,backgroundColor:'#315D30',borderRadius:14}}>
      <Text style={{textAlign:'center',fontWeight:'700',color:'white'}}>{p.busy?'Kontrol ediliyor…':'Kodu kullan'}</Text>
    </TouchableOpacity>
    {!!p.message && <Text accessibilityLiveRegion="polite" style={{color:'#234531'}}>{p.message}</Text>}
  </View>;
}
