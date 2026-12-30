import React from 'react';
import {Text,View,TextInput,TouchableOpacity} from 'react-native';
import {Award} from 'lucide-react-native';
import {auth} from '../firebase';
import {usePerks} from '../services/usePerks';

export default function Perks({uid}:{uid:string}){
  const p=usePerks(auth,uid,process.env.EXPO_PUBLIC_ACCOUNT_ORIGIN);
  return <View style={{gap:12}}>
    {p.level && <View style={{backgroundColor:'#FFF1CA',borderRadius:18,padding:16,gap:6}}>
      <Text style={{fontWeight:'800',fontSize:18,color:'#193C29'}}>{p.level.name} · {p.level.orders} ücretli teslimat</Text>
      <Text style={{lineHeight:20,color:'#193C29'}}>{p.progress}</Text>
    </View>}
    {p.data?.badges.map(b=>{
      const earned=b.count>=b.goal;
      return <View key={b.name} style={{padding:16,borderRadius:18,backgroundColor:earned?'#193C29':'white',flexDirection:'row',alignItems:'center',gap:14}}>
        <Award size={32} color={earned?'#F8D26D':'#64735F'}/>
        <View style={{flex:1,gap:5}}>
          <Text style={{fontSize:17,fontWeight:'700',color:earned?'white':'#193C29'}}>{b.name}</Text>
          <Text style={{color:earned?'#E7F4D9':'#50604C'}}>{earned?'Kazandın · ':''}{Math.min(b.count,b.goal)}/{b.goal} {b.unit}</Text>
        </View>
      </View>;
    })}
    {!!p.summary && <Text style={{lineHeight:22,color:'#193C29'}}>{p.summary}</Text>}
    {p.action==='saveBirthDate' && <TextInput accessibilityLabel="Doğum tarihi" placeholder="GG.AA.YYYY" maxLength={10}
      style={{backgroundColor:'white',padding:14,borderRadius:14,color:'#193C29'}} value={p.date} editable={!p.busy} onChangeText={p.edit}/>}
    {!!p.message && <Text accessibilityLiveRegion="polite">{p.message}</Text>}
    <TouchableOpacity accessibilityRole="button" disabled={p.busy} onPress={()=>p.run(p.action)} style={{padding:15,borderRadius:22,backgroundColor:'#315D30'}}>
      <Text style={{textAlign:'center',color:'white',fontWeight:'700'}}>{p.label}</Text>
    </TouchableOpacity>
  </View>;
}
