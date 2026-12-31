import React,{useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {picks} from '../services/home';
import {useFavorites} from '../services/useFavorites';

export function FoodPreferences({uid}:{uid:string}){
  const {ids,toggle}=useFavorites(uid,'nutrition');
  const [open,set]=useState(false);
  return <View style={{paddingHorizontal:14}}>
    <TouchableOpacity accessibilityState={{expanded:open}} onPress={()=>set(!open)} style={{paddingVertical:16}}>
      <Text style={{fontSize:16,fontWeight:'600',color:'#164635'}}>Beslenme tercihlerim  {open?'−':'+'}</Text>
    </TouchableOpacity>
    {open && <>
      <Text style={{color:'#4B6458'}}>Bu cihazda “Sana özel” listesini seçtiğin tüm koşullara göre süzeriz. Alerjenler için ambalajı kontrol et.</Text>
      {picks.map(({label})=><TouchableOpacity key={label} accessibilityRole="checkbox" accessibilityState={{checked:ids.includes(label)}}
        style={{paddingVertical:14}} onPress={()=>toggle(label)}>
        <Text style={{fontWeight:'600',color:'#164635'}}>{ids.includes(label)?'✓':'○'}  {label}</Text>
      </TouchableOpacity>)}
    </>}
  </View>;
}
