import {useCart} from '../context/CartContext';
import {repeatOrder} from '../services/cart';
import {router} from 'expo-router';
import {onAuthStateChanged} from 'firebase/auth';
import {collection,limit,onSnapshot,orderBy,query,startAfter,type QueryDocumentSnapshot} from 'firebase/firestore';
import {ArrowLeft} from 'lucide-react-native';
import React,{useState,useEffect} from 'react';
import {ActivityIndicator,FlatList,Pressable,Text,View,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {auth,db} from '../firebase';
import {orderStatus,type CustomerOrder} from '../services/orderStatus';

const money=(amount:number)=>(amount/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
const date=(time:number)=>new Date(time).toLocaleString('tr-TR');
const pageSize=20;

export default function Orders(){
  const [uid,setUid]=useState<string|null>();
  useEffect(()=>auth && onAuthStateChanged(auth,user=>setUid(user?.uid ?? null)),[]);
  return <SafeAreaView style={s.screen}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geri" hitSlop={12}
        onPress={()=>router.canGoBack()?router.back():router.replace('/(tabs)/profile')}>
        <ArrowLeft color="#152e16"/>
      </Pressable>
      <Text style={s.title}>Siparişlerim</Text>
    </View>
    {!auth || !db ? <Text style={s.note}>Hesap bağlantısı kurulamadı.</Text>
      : uid===undefined ? <ActivityIndicator/> : uid ? <History key={uid} uid={uid}/>
      : <Text style={s.note}>Siparişlerini görmek için giriş yap.</Text>}
  </SafeAreaView>;
}

function History({uid}:{uid:string}){
  const {cart,market,repeat}=useCart();
  const [pages,setPages]=useState<QueryDocumentSnapshot[]>([]);
  const [next,setNext]=useState<QueryDocumentSnapshot>();
  const [rows,setRows]=useState<CustomerOrder[]>();
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [open,setOpen]=useState<string>();
  const [cached,setCached]=useState(false);
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),10000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    if(!db) return;
    setError(false);
    setRows(undefined);
    setNext(undefined);
    const anchor=pages[pages.length-1];
    const source=query(collection(db,'users',uid,'orderHistory'),orderBy('createdAt','desc'),
      ...(anchor?[startAfter(anchor)]:[]),limit(pageSize+1));
    return onSnapshot(source,{includeMetadataChanges:true},snapshot=>{
      if(auth?.currentUser?.uid!==uid) return;
      setCached(snapshot.metadata.fromCache);
      setNext(snapshot.size>pageSize?snapshot.docs[pageSize-1]:undefined);
      setRows(snapshot.docs.slice(0,pageSize).map(d=>({...d.data(),id:d.id} as CustomerOrder)));
    },()=>{setRows(undefined);setError(true);});
  },[uid,pages,retry]);
  if(error) return <Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)}>
    <Text style={s.note}>Siparişler yüklenemedi. Tekrar dene</Text>
  </Pressable>;
  if(!rows) return <ActivityIndicator/>;
  return <FlatList key={pages.length} data={rows} contentContainerStyle={s.list}
    ListHeaderComponent={cached?<Text style={s.note}>Sunucuya bağlanılıyor. Bilgiler güncel olmayabilir.</Text>:undefined}
    ListEmptyComponent={cached?undefined:<Text style={s.note}>{pages.length?'Daha eski sipariş yok.':'Henüz siparişin yok.'}</Text>}
    renderItem={({item})=>{
      const expanded=open===item.id;
      const quote=expanded && item.state==="delivered" ? repeatOrder(cart,market,item.items) : null;
      return <View style={s.card}>
        <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setOpen(expanded?undefined:item.id)}>
          <Text style={s.label}>{item.machineName}</Text>
          <Text style={s.muted}>{date(item.createdAt)}</Text>
          <Text style={s.status}>{orderStatus(item,now)}</Text>
          <View style={s.row}><Text style={s.label}>{item.starCost ? item.starCost+' yıldız' : money(item.amountCents)}</Text>
            <Text style={s.action}>{expanded?'Kapat':'Detaylar'}</Text></View>
        </Pressable>
        {expanded && <View style={s.detail}>
          {item.items.map(line=><View key={line.id} style={s.row}>
            <Text style={s.product}>{line.quantity} × {line.name}</Text>
            <Text>{item.starCost ? 'Ödül' : money(line.quantity*line.unitCents)}</Text>
          </View>)}
          {quote && (quote.lines?<View>
            <Text style={s.muted}>{market.location} · Güncel fiyatlarla yeni sepet toplamı {money(Math.round(quote.total*100))}</Text>
            <Pressable accessibilityRole="button" onPress={()=>{
              if(auth?.currentUser?.uid!==uid)return;
              repeat(item.items);
              router.push('/(tabs)/cart');
            }}><Text style={s.action}>Tekrar sepete ekle</Text></Pressable>
          </View>:<Pressable onPress={()=>router.push('/(tabs)/beebul')}>
            <Text style={s.muted}>{quote.error}</Text><Text style={s.action}>BeeBul’u aç</Text>
          </Pressable>)}
          <Text selectable style={s.muted}>Sipariş no · {item.id}</Text>
          <Text style={s.muted}>Son güncelleme · {date(item.updatedAt)}</Text>
          {item.state==='reserved' && <Text style={s.muted}>Rezervasyon bitişi · {date(item.expiresAt)}</Text>}
        </View>}
      </View>;
    }}
    ListFooterComponent={<View style={s.row}>
      {pages.length>0 && <Pressable onPress={()=>setPages(p=>p.slice(0,-1))}><Text style={s.action}>Daha yeni</Text></Pressable>}
      {next && <Pressable onPress={()=>setPages([...pages,next])}><Text style={s.action}>Daha eski</Text></Pressable>}
    </View>}/>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f6f9f4'},
  header:{flexDirection:'row',alignItems:'center',gap:18,padding:22},
  title:{fontWeight:'800',fontSize:25,color:'#152e16'},
  note:{textAlign:'center',padding:20,color:'#466335'},
  list:{paddingHorizontal:18,gap:12,paddingBottom:28},
  card:{backgroundColor:'white',padding:18,borderRadius:20},
  label:{fontSize:18,fontWeight:'700',color:'#152e16'},
  muted:{color:'#596452',marginTop:6},
  status:{color:'#436727',fontWeight:'600',marginVertical:12,fontSize:16},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'},
  action:{paddingVertical:12,fontWeight:'700',color:'#436727'},
  detail:{paddingTop:14,borderTopWidth:1,borderColor:'#e9eee6',gap:8},
  product:{flex:1,color:'#263b20'},
});
