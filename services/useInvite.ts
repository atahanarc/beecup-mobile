import {useEffect,useRef,useState} from 'react';
import type {Auth} from 'firebase/auth';

const messages:Record<string,string>={
  sms_required:'Yıldız kazanmak için SMS doğrulaması gerekiyor. Bu özellik henüz açılmadı.',
  session:'Oturumunu kontrol edip tekrar dene.',
  verify:'Davet için önce e-posta adresini doğrula.',
  invalid:'Kod geçersiz veya hesabından sonra oluşturulmuş.',
  used:'Daha önce başka bir davet kabul ettin.',
};
const failure='Davet hizmetine ulaşılamadı. Tekrar dene.';
export function useInvite(auth:Auth|undefined|null,uid:string,origin:string|undefined){
  const [summary,setSummary]=useState<{code:string;count:number;accepted:boolean}>();
  const [message,note]=useState('');
  const [busy,wait]=useState(false);
  const active=useRef(false);
  useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  async function run(code?:string){
    const account=auth?.currentUser;
    if(busy || !account || account.uid!==uid) return;
    if(origin!=='' && (!origin || !/^https:\/\/(www\.)?beecupco\.com$/.test(origin))) return note(failure);
    if(code!==undefined && !/^[a-f0-9]{12}$/i.test(code.trim())) return note('12 karakterli davet kodunu gir.');
    wait(true);note('');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    try{
      await account.reload();
      const token=await account.getIdToken(true);
      if(auth?.currentUser!==account || !active.current) return;
      const response=await fetch(origin+'/api/invites',{method:'POST',redirect:'error',signal:controller.signal,
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action:code===undefined?'summary':'accept',code})});
      const data=await response.json();
      if(!active.current || auth?.currentUser!==account) return;
      if(response.ok && data.status==='ok' && /^[A-F0-9]{12}$/.test(data.code) &&
        Number.isSafeInteger(data.count) && data.count>=0) setSummary(data);
      else if(response.ok && data.status==='accepted'){
        setSummary(old=>old && {...old,accepted:true});note(data.bonus===5?'Davet kabul edildi. İkinize de 5 yıldız eklendi.':'Davet kabul edildi.');
      }else note(Object.hasOwn(messages,data.status)?messages[data.status]:failure);
    }catch{if(active.current)note(failure);}
    finally{clearTimeout(timer);if(active.current)wait(false);}
  }
  const text='BeeCup menüsünü keşfet! https://www.beecupco.com/menu'+
    (summary?' Yeni üye ol, e-postanı doğrula ve profilindeki davet bölümüne kodumu gir. İkimiz de 5 yıldız kazanalım! Kodum '+summary.code:'');
  return {summary,message,busy,run,text};
}
