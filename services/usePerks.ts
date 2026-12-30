import {useState,useEffect} from 'react';
import type {Auth} from 'firebase/auth';
import {promoRequest,promoError} from './usePromo';

type Details={
  membership?:{name:string;orders:number;next:string|null;remaining:number};
  badges:{name:string;unit:string;count:number;goal:number}[];
  birthday:{stars:number;state:'off'|'missing'|'waiting'|'claimed'|'ready'};
};
export function usePerks(auth:Auth|null|undefined,uid:string,origin:string|undefined){
  const [data,set]=useState<Details>();
  const [busy,wait]=useState(false);
  const [message,note]=useState('');
  const [date,edit]=useState('');
  async function run(action='perks'){
    if(busy)return;
    const birthDate=date.trim().split('.').reverse().join('-');
    if(action==='saveBirthDate' && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate))return note('Tarihi GG.AA.YYYY biçiminde yaz.');
    wait(true);note('');
    try{
      const result=await promoRequest(auth,uid,origin,action==='saveBirthDate'?{action,birthDate}:{action});
      set(result);
      if(action==='birthday')note(result.birthday.stars+' yıldız hesabına eklendi!');
      if(action==='saveBirthDate'){edit('');note('Doğum tarihin kaydedildi.');}
    }catch(e){
      if(action!=='perks')set(undefined);
      note(e instanceof Error && e.message==='date'?'Doğum tarihini kontrol et.':promoError(e));
    }finally{wait(false);}
  }
  useEffect(()=>{void run();},[]);
  const b=data?.birthday;
  const summary=!b || b.state==='off'?'':b.state==='claimed'?'Bu yılki doğum günü hediyeni aldın.':
    b.state==='missing'?'Doğum gününde '+b.stars+' yıldız kazan. Tarihini yalnızca bir kez kaydedebilirsin.':
    b.state==='ready'?'İyi ki doğdun! Bugün '+b.stars+' yıldız seni bekliyor.':
    'Doğum gününde buraya gel, '+b.stars+' yıldızını al. 29 Şubat doğumlular Şubat’ın 28 gün sürdüğü yıllarda 28 Şubat’ta alabilir.';
  const level=data?.membership;
  const progress=level?(level.next?level.next+' seviyesine '+level.remaining+' ücretli teslimat kaldı.':'En üst seviyedesin.')+' Seviyene özel kampanyaları ana sayfada görebilirsin.':'';
  return {level,progress,data,busy,message,date,edit,summary,run,
    action:b?.state==='missing'?'saveBirthDate':b?.state==='ready'?'birthday':'perks',
    label:busy?'Kontrol ediliyor…':b?.state==='missing'?'Tarihi kaydet':b?.state==='ready'?'Hediyemi al':'Yenile'};
}
