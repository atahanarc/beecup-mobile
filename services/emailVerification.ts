type Account={emailVerified:boolean;reload():Promise<void>;getIdToken(force:boolean):Promise<string>};
type State={verified:boolean;busy:boolean;message:string;until:number};
export function verificationSession(user:Account,current:()=>boolean,send:()=>Promise<void>,now=Date.now){
  let state:State={verified:user.emailVerified,busy:false,message:'',until:0};
  const listeners=new Set<()=>void>();
  function update(patch:Partial<State>){
    state={...state,...patch};
    listeners.forEach(fn=>fn());
  }
  async function run(action:'send'|'check'|'resume'){
    if(!current() || state.busy || state.verified || (action==='send' && now()<state.until)) return;
    update({busy:true});
    try{
      if(action!=='send') await user.reload();
      if(!current()) return;
      if(user.emailVerified){
        await user.getIdToken(true);
        if(current()) update({verified:true,message:'E-posta adresin doğrulandı.'});
      }else if(action==='send'){
        await send();
        if(current()) update({until:now()+60000,message:'Bağlantı gönderildi. Gelen kutunu ve spam klasörünü kontrol et.'});
      }else if(action==='check'){
        update({message:'Doğrulama henüz görünmüyor. E-postadaki bağlantıyı açıp tekrar kontrol et.'});
      }
    }catch(error){
      if(!current()) return;
      const code=(error as {code?:string})?.code;
      if(code==='auth/too-many-requests') update({until:now()+60000,message:'Çok fazla deneme yapıldı. Bir süre sonra tekrar dene.'});
      else if(code==='auth/network-request-failed') update({message:'Bağlantını kontrol edip yeniden dene.'});
      else update({message:action==='send'?'Bağlantı gönderilemedi. Tekrar dene.':'Doğrulama kontrol edilemedi. Tekrar dene.'});
    }finally{update({busy:false});}
  }
  return {run,read:()=>state,subscribe:(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};}};
}
