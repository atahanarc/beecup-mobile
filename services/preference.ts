// Raw chat, numbers, venue, stock and account details never enter the model prompt.
const vocabulary=new Set('spor antrenman salon gym sonra once yeni ciktim protein yuksek agirlikli bol dusuk kalori hafif az ac cok doymak doyurucu tok tutsun enerji cep uygun ucuz hesapli ekonomik butce pahali olsun oglen ogle aksam sabah kahvalti yemek ogun ara atistirmalik hizli pratik yolda tasinabilir elde yemeklik ferah sicak soguk susadim icecek bowl wrap durum sandvic salata oner ne yesem yiyebilirim istiyorum farkli alternatif tavuk hindi kofte falafel nohut'.split(' '));
export type Goal='protein'|'light'|'budget'|'meal'|'portable'|'drink';
export function preferences(question:string) {
  const q=question.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/alerj|allerg|gluten|laktoz|tansiyon|diyabet|hastali|ilac|hamile|intolerans|haric|olmasin|istemiyorum|\w+(siz|suz)\b|@|https?:|\d{5}/.test(q)) return [];
  if(/stok|kac tane|fiyat|icinde|var mi|\d+\s*(?:kcal|kalori|g\b|gr\b|gram)/.test(q)) return [];
  const terms=q.split(/[^a-z]+/).map(w=>w.replace(/^(spor|antrenman|salon|sonra|ac|protein|butce|oner)(dan|den|undan|um|im|lu|li|si|sinda|sin|ir|iyim|tim|dim|en|in|i)$/,'$1')).filter(w=>vocabulary.has(w));
  return terms.some(w=>!['bowl','salata','wrap','sandvic','tavuk','hindi','kofte','falafel','nohut','ne'].includes(w)) ? terms.slice(0,24) : [];
}

export function pilotUrl(uid?:string) {
  const origin=process.env.EXPO_PUBLIC_ASSISTANT_ORIGIN;
  if(!uid || !origin || !/^https:\/\/(?:www\.beecupco\.com|beecup-[a-z0-9-]+\.vercel\.app)$/.test(origin)) return;
  return origin+'/api/menu';
}

export async function classify(url:string,getToken:()=>Promise<string>,question:string):Promise<Goal|undefined> {
  const terms=preferences(question);
  if(!terms.length) return;
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  try {
    const timeout=new Promise<undefined>(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(undefined)},6500)});
    const request=async()=>{
      const token=await getToken();
      if(controller.signal.aborted) return;
      const r=await fetch(url,{method:'POST',redirect:'error',signal:controller.signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({terms})});
      if(!r.ok) return;
      const data=await r.json();
      if(['protein','light','budget','meal','portable','drink'].includes(data?.goal)) return data.goal as Goal;
    };
    return await Promise.race([request(),timeout]);
  } catch { return; } finally {clearTimeout(timer);}
}
