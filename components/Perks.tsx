import React from 'react';
import {Text,View,TextInput,TouchableOpacity} from 'react-native';

import {auth} from '../firebase';
import {usePerks} from '../services/usePerks';

export default function Perks({uid}:{uid:string}){
  const p=usePerks(auth,uid,process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN);
  return <View style={{gap:12}}>
    {!!p.summary && <Text style={{lineHeight:22,color:'#193C29'}}>{p.summary}</Text>}
    {p.action==='saveBirthDate' && <TextInput accessibilityLabel="Doğum tarihi" placeholder="GG.AA.YYYY" maxLength={10}
      style={{backgroundColor:'white',padding:14,borderRadius:14,color:'#193C29'}} value={p.date} editable={!p.busy} onChangeText={p.edit}/>}
    {!!p.message && <Text accessibilityLiveRegion="polite">{p.message}</Text>}
    <TouchableOpacity accessibilityRole="button" disabled={p.busy} onPress={()=>p.run(p.action)} style={{padding:15,borderRadius:22,backgroundColor:'#315D30'}}>
      <Text style={{textAlign:'center',color:'white',fontWeight:'700'}}>{p.label}</Text>
    </TouchableOpacity>
  </View>;
}
