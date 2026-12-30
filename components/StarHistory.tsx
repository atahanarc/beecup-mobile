import React,{useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {db} from '../firebase';
import {useStarHistory} from '../services/useStarHistory';

export default function StarHistory({uid}:{uid:string}){
  const [open,toggle]=useState(false);
  return <View>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>toggle(!open)}>
      <Text style={s.button}>{open?'Hareketleri gizle':'Yıldız hareketlerim'}</Text>
    </TouchableOpacity>
    {open && <Entries uid={uid}/>}
  </View>;
}
function Entries({uid}:{uid:string}){
  const {message,rows,again,newer,older}=useStarHistory(db,uid);
  return <View>
    {!!message && <Text style={s.note}>{message}</Text>}
    {rows.map(row=><View key={row.id} style={s.row}>
      <View style={{flex:1}}>
        <Text style={s.label}>{row.title}</Text>
        <Text style={s.note}>{row.date}</Text>
      </View>
      <Text style={[s.label,{color:row.delta>0?'#386021':'#8D401C'}]}>{row.delta>0?'+':''}{row.delta} ★</Text>
    </View>)}
    <View style={s.row}>
      {again && <TouchableOpacity onPress={again}><Text style={s.button}>Tekrar dene</Text></TouchableOpacity>}
      {newer && <TouchableOpacity onPress={newer}><Text style={s.button}>Daha yeni</Text></TouchableOpacity>}
      {older && <TouchableOpacity onPress={older}><Text style={s.button}>Daha eski</Text></TouchableOpacity>}
    </View>
  </View>;
}
const s=StyleSheet.create({
  button:{paddingVertical:13,color:'#36571F',fontWeight:'700',fontSize:16},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,borderTopColor:'#D3E2CC',borderTopWidth:1,paddingVertical:10},
  label:{fontSize:15,fontWeight:'600',color:'#132A13'},note:{fontSize:13,color:'#546250',marginTop:4}
});
