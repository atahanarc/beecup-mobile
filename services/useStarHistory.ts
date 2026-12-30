import {useEffect,useState} from 'react';
import {collection,limit,onSnapshot,orderBy,query,startAfter,type Firestore,type QueryDocumentSnapshot} from 'firebase/firestore';

const labels:Record<string,string>={
  birthday:'Doğum günü hediyesi',
  promo:'Promosyon kodu',
  inviteSent:'Arkadaş daveti',inviteJoined:'Davetle üyelik',
  welcome:'Üyelik hediyesi',topup:'İlk bakiye yüklemesi',order:'Teslim edilen sipariş',
  redeem:'Ödül kullanımı',return:'Teslim edilemeyen ödülün iadesi',
};
const size=20;
type Row={id:string; title:string; date:string; delta:number};

// Mount with key={uid} so a different account cannot inherit previous page cursors.
export function useStarHistory(db:Firestore|undefined,uid:string){
  const [pages,setPages]=useState<QueryDocumentSnapshot[]>([]);
  const [next,setNext]=useState<QueryDocumentSnapshot>();
  const [rows,setRows]=useState<Row[]>([]);
  const [status,setStatus]=useState<'loading'|'ready'|'error'|'cached'>('loading');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    setRows([]);
    setNext(undefined);
    if(!db || !uid){setStatus('error');return;}
    setStatus('loading');
    const cursor=pages[pages.length-1];
    const feed=query(collection(db,'users',uid,'starHistory'),orderBy('createdAt','desc'),
      ...(cursor?[startAfter(cursor)]:[]),limit(size+1));
    return onSnapshot(feed,{includeMetadataChanges:true},snap=>{
      setRows(snap.docs.slice(0,size).map(d=>{
        const data=d.data();
        return {id:d.id,title:labels[data.kind] ?? 'Yıldız hareketi',delta:data.delta,
          date:data.createdAt?.toDate?.().toLocaleString('tr-TR') ?? 'Kaydediliyor…'};
      }));
      setStatus(snap.metadata.fromCache?'cached':'ready');
      setNext(snap.size>size?snap.docs[size-1]:undefined);
    },()=>{setStatus('error');setRows([]);setNext(undefined);});
  },[db,uid,pages,retry]);
  const message=status==='error'?'Yıldız hareketleri yüklenemedi.':
    status==='loading'?'Yükleniyor…':status==='cached'?'Güncel bilgiler bekleniyor.':
    !rows.length?'Henüz kayıtlı yıldız hareketi yok.':'';
  return {rows,message,again:status==='error'?()=>setRetry(n=>n+1):null,
    newer:pages.length?()=>setPages(pages.slice(0,-1)):null,
    older:next?()=>setPages([...pages,next]):null};
}
