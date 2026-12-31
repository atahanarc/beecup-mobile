import React,{useRef,useEffect,useState} from 'react';
import {CameraView,useCameraPermissions} from 'expo-camera';
import Storage from '@react-native-async-storage/async-storage';
import {Text,View,Image,TouchableOpacity,Alert,Modal} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {auth} from '../firebase';
export function Avatar({uid,name}:{uid:string;name:string}){
  const [photo,set]=useState<string|null>(null);
  const [visible,show]=useState(false);
  const [permission,ask]=useCameraPermissions();
  const camera=useRef<CameraView>(null);
  const key='bee.avatar.'+uid;
  useEffect(()=>{Storage.getItem(key).then(set).catch(()=>{});},[key]);
  async function change(remove=false){
    try{
      if(remove){await Storage.removeItem(key);set(null);return}
      if(!permission?.granted&&!(await ask()).granted)return Alert.alert('Fotoğraf için kamera izni gerekiyor.');
      show(true);
    }catch{Alert.alert('Fotoğraf değiştirilemedi.')}
  }
  async function take(){
    try{
      const result=await camera.current?.takePictureAsync({quality:0.25,base64:true});
      if(!result?.base64||result.base64.length>1500000)throw Error();
      if(auth?.currentUser?.uid!==uid)return;
      const uri='data:image/jpeg;base64,'+result.base64;
      await Storage.setItem(key,uri);set(uri);show(false);
    }catch{Alert.alert('Fotoğraf kaydedilemedi. Lütfen tekrar dene.')}
  }
  return <View>
    <TouchableOpacity accessibilityLabel="Profil fotoğrafını değiştir" style={{backgroundColor:'#FFDF8B',width:56,height:56,borderRadius:20,alignItems:'center',justifyContent:'center',overflow:'hidden'}}
      onPress={()=>Alert.alert('Profil fotoğrafı','Fotoğraf yalnızca bu cihazda saklanır.',[
        {text:'Fotoğraf çek',onPress:()=>change()},{text:'Kaldır',onPress:()=>change(true)},{text:'Vazgeç'}])}>
      {photo?<Image source={{uri:photo}} style={{width:56,height:56}}/>:<Text style={{fontSize:24,color:'#173F30',fontWeight:'800'}}>{name[0]?.toLocaleUpperCase('tr-TR')||'B'}</Text>}
    </TouchableOpacity>
    <Modal visible={visible} onRequestClose={()=>show(false)}>
      {visible && <SafeAreaView style={{flex:1}}>
        <CameraView ref={camera} facing="front" style={{flex:1}}/>
        <View style={{flexDirection:'row',justifyContent:'space-around'}}>
          <TouchableOpacity style={{padding:22}} onPress={()=>show(false)}><Text>Vazgeç</Text></TouchableOpacity>
          <TouchableOpacity style={{padding:22}} onPress={take}><Text>Çek ve kaydet</Text></TouchableOpacity>
        </View>
      </SafeAreaView>}
    </Modal>
  </View>
}
