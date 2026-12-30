import Perks from './Perks';
import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ChevronRight, Star, X} from 'lucide-react-native';
import {rewardSummary, walletText} from '../services/rewards';
import {Entries} from './StarHistory';

const tabs = ['Ödüllerim', 'Rozetlerim', 'Hareketler', 'Kurallar'];
function Jar({fill}: {fill:number}) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    let active=true;
    function update(reduced:boolean){
      if(!active) return;
      value.stopAnimation();
      if(reduced) value.setValue(fill);
      else Animated.timing(value,{toValue:fill,duration:480,useNativeDriver:true}).start();
    }
    AccessibilityInfo.isReduceMotionEnabled().then(update,()=>update(true));
    const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',update);
    return ()=>{active=false;listener.remove();value.stopAnimation();};
  },[fill,value]);
  return <View style={{alignItems:'center'}} accessible={false}>
    <View style={s.lid}/>
    <View style={s.jar}>
      <Animated.View style={[StyleSheet.absoluteFill,{backgroundColor:'#F7BF4E',transform:[{translateY:value.interpolate({inputRange:[0,1],outputRange:[68,0]})}]}]}/>
      <Star color="#18392B" fill="#FFF6DC" size={26}/>
    </View>
  </View>;
}

type Props={uid:string;points:unknown;balance:unknown;cached:boolean};
export default function Rewards({uid,points,balance,cached}:Props){
  const [visible,show]=useState(false);
  const [tab,select]=useState(0);
  const summary=rewardSummary(points);
  const card=<View style={s.card}>
    <View style={s.row}>
      <View style={{flex:1,gap:5}}>
        <Text style={s.kicker}>BeeCup Rewards</Text>
        <Text style={s.total}>{summary ? summary.points+' yıldız' : '—'}</Text>
        <Text style={s.light}>{!summary?'Yıldız bilgisi alınamadı':summary.available
          ? summary.available+' ikram hakkın var'
          : 'İlk ikramına '+summary.missing+' yıldız kaldı'}</Text>
      </View>
      {summary && <Jar fill={summary.available ? 1 : summary.remainder/15}/>}
    </View>
    {cached && <Text style={s.kicker}>Son kayıt gösteriliyor. Güncelleme bekleniyor.</Text>}
    <View style={[s.row,{borderTopColor:'#47725A',borderTopWidth:1,paddingTop:14}]}>
      <Text style={[s.light,{flex:1}]}>Cüzdanım</Text>
      <Text style={[s.light,{fontWeight:'800',flexShrink:1}]}>{walletText(balance)}</Text>
      {!visible && <ChevronRight size={20} color="white"/>}
    </View>
  </View>;
  return <View style={{marginHorizontal:18,marginVertical:10}}>
    <TouchableOpacity accessibilityRole="button" accessibilityHint="Ödülleri ve yıldız hareketlerini açar" onPress={()=>{select(0);show(true);}}>
      {card}
      <Text style={s.link}>Ödüllerim ve yıldız hareketlerim   →</Text>
    </TouchableOpacity>
    <Modal visible={visible} animationType="slide" onRequestClose={()=>show(false)}>
      <SafeAreaView style={{flex:1,backgroundColor:'#F6F8F2'}}>
        <View style={[s.row,{paddingHorizontal:18,paddingVertical:10}]}>
          <Text style={[s.heading,{flex:1}]}>BeeCup Rewards</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Kapat" style={{padding:12}} onPress={()=>show(false)}><X color="#173D2B"/></TouchableOpacity>
        </View>
        <View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:6}}>
          {tabs.map((name,i)=><TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:tab===i}} key={name} onPress={()=>select(i)} style={[s.tab,tab===i && {backgroundColor:'#244D31'}]}>
            <Text style={{fontWeight:'700',color:tab===i?'white':'#325126'}}>{name}</Text>
          </TouchableOpacity>)}
        </ScrollView></View>
        {visible && <ScrollView key={tab} contentContainerStyle={{padding:18,gap:16}}>
          {tab===0 && <>
            {card}
            {summary && <View style={s.sheet}>
              <Text style={s.heading}>{summary.available?'Sonraki ikramın':'İlk ikramın'} · {summary.remainder}/15</Text>
              <View style={{height:9,borderRadius:6,backgroundColor:'#E2EAD9'}}>
                <View style={{height:9,borderRadius:6,backgroundColor:'#597D35',width:(summary.remainder/15*100)+'%' as `${number}%`}}/>
              </View>
              <Text style={s.copy}>{summary.missing} yıldız daha topladığında bir ikram {summary.available?'daha ':''}kazanırsın.</Text>
            </View>}
            <Text style={s.copy}>15 yıldızla seçtiğin otomatta stokta olan herhangi bir ürünü alabilirsin. Fiyat sınırı yok.</Text>
            <Text style={s.copy}>Bakiye yükleme ve ikram teslimi henüz kullanıma açılmadı.</Text>
          </>}
          {tab===1 && <Perks uid={uid}/>}
          {tab===2 && <View style={s.sheet}><Text style={s.heading}>Yıldız hareketlerim</Text><Entries uid={uid}/></View>}
          {tab===3 && <View style={s.sheet}>
            <Text style={s.heading}>Nasıl yıldız kazanırım?</Text>
            <Text style={s.copy}>Üye olduğunda 5 yıldız, ilk başarılı bakiye yüklemende 10 yıldız kazanırsın. Her yükleme en az 400 TL olmalı.</Text>
            <Text style={s.copy}>Yeni üye olan arkadaşın e-postasını doğrulayıp davet kodunu kullandığında ikiniz de 5 yıldız kazanırsınız.</Text>
            <Text style={s.copy}>Teslim edilen her ücretli sipariş sana 1 yıldız kazandırır. Ürün sayısı bunu değiştirmez.</Text>
            <Text style={s.heading}>İkramımı nasıl kullanırım?</Text>
            <Text style={s.copy}>Bir ürün için 15 yıldız kullanırsın. İkram siparişi yıldız kazandırmaz. Teslim edilemediği doğrulanırsa yıldızların geri gelir.</Text>
          </View>}
        </ScrollView>}
      </SafeAreaView>
    </Modal>
  </View>;
}
const s=StyleSheet.create({
  card:{borderRadius:24,backgroundColor:'#163D2B',padding:20,gap:16},
  row:{flexDirection:'row',alignItems:'center',gap:12},
  lid:{width:58,height:12,borderRadius:4,backgroundColor:'#C6DF92',marginBottom:3},
  jar:{width:64,height:72,borderRadius:14,borderWidth:2,borderColor:'#E7F1D7',backgroundColor:'#5D796B',overflow:'hidden',alignItems:'center',justifyContent:'center'},
  total:{fontSize:30,fontWeight:'800',color:'white'},
  kicker:{fontSize:15,fontWeight:'700',color:'#FADE97'},
  light:{fontSize:16,color:'white'},
  link:{color:'#365C26',fontSize:15,fontWeight:'700',paddingVertical:12,paddingHorizontal:4},
  heading:{fontSize:20,fontWeight:'800',color:'#153825'},
  copy:{color:'#334F39',fontSize:16,lineHeight:24},
  sheet:{backgroundColor:'white',padding:18,borderRadius:20,gap:14},
  tab:{paddingVertical:14,paddingHorizontal:13,borderRadius:24,backgroundColor:'#E7EDDE'},
});
