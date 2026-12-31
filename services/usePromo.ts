import {useState} from 'react';
import type {Auth} from 'firebase/auth';

const messages:Record<string,string>={
  sms_required:'Yıldız kazanmak için SMS doğrulaması gerekiyor. Bu özellik henüz açılmadı.',
  session:'Tekrar giriş yap.', verify:'Önce e-posta adresini doğrula.',
  denied:'Bu işlem için yetkin yok.',invalid:'Kodu ve kampanya bilgilerini kontrol et.',
  exists:'Bu kod zaten kayıtlı.',used:'Bu kodu daha önce kullandın.',
  inactive:'Kod geçersiz, süresi dolmuş veya kullanım sınırına ulaşmış.',
  slow:'Çok fazla deneme yaptın. Bir dakika sonra tekrar dene.'
};
export async function promoRequest(auth:Auth|null|undefined,uid:string,origin:string|undefined,body:object){
  const account=auth?.currentUser;
  if(!account || account.uid!==uid)throw Error('session');
  if(origin!=='' && (!origin || !/^https:\/\/(www\.)?beecupco\.com$/.test(origin)))throw Error('config');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const token=await account.getIdToken(true);
    if(auth?.currentUser!==account)throw Error('session');
    const res=await fetch(origin+'/api/promos',{method:'POST',redirect:'error',signal:controller.signal,
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await res.json();
    if(auth?.currentUser!==account)throw Error('session');
    if(!res.ok || result.status!=='ok')throw Error(result.status);
    return result;
  }finally{clearTimeout(timer);}
}
export function promoError(e:unknown){
  return e instanceof Error && Object.hasOwn(messages,e.message)?messages[e.message]:
    'İşlemin sonucuna ulaşamadık. Tekrar denemeden önce cüzdanını kontrol et.';
}
export function usePromo(auth:Auth|null|undefined,uid:string,origin:string|undefined){
  const [busy,setBusy]=useState(false);
  const [message,note]=useState('');
  const [code,edit]=useState('');
  async function redeem(){
    if(busy)return;
    if(!/^[a-zA-Z0-9-]{6,32}$/.test(code.trim()))return note('6–32 karakter gir. A–Z, rakam ve tire kullanabilirsin.');
    setBusy(true);note('');
    try{
      const result=await promoRequest(auth,uid,origin,{action:'redeem',code});
      if(!Number.isSafeInteger(result.stars) || result.stars<=0)throw Error('result');
      edit('');note(result.stars+' yıldız kazandın!');
    }catch(e){note(promoError(e));}finally{setBusy(false);}
  }
  return {code,edit,busy,message,redeem};
}
