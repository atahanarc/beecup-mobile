export function mobileNumber(input:string){
  const raw=input.trim();
  if(!raw) return '';
  const digits=raw.replace(/[\s()-]/g,'');
  const match=/^(?:[+]?90|0)?(5[0-9]{9})$/.exec(digits);
  return match?'+90'+match[1]:null;
}
export const phoneHelp='Türkiye cep numaranı 05XX XXX XX XX biçiminde gir.';
export const confirmation='Profilin, yıldızların ve uygulamadaki geçmişin silinecek. Sipariş ve ödeme işlem kayıtları saklanır. Bu işlem geri alınamaz.';
const reasons:Record<string,string>={
  balance:'Bakiyen kapanmadan hesap silinemez. Bakiye işlemleri için info@beecupco.com adresine ulaş.',
  orders:'Bekleyen sipariş veya iade var. İşlem sonuçlandıktan sonra tekrar dene.',
  protected:'Bu hesap uygulamadan silinemez.',
  reauth:'Güvenlik için çıkış yapıp tekrar giriş yaptıktan sonra 5 dakika içinde yeniden dene.',
};
export async function requestClosure(endpoint:string,getToken:()=>Promise<string>,sameAccount:()=>boolean){
  const failure='Silme işlemi doğrulanamadı. Hesabını kontrol edip tekrar dene.';
  try{
    const token=await getToken();
    if(!sameAccount()) return 'Oturum değişti. Tekrar giriş yap.';
    const response=await fetch(endpoint,{method:'POST',redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({action:'delete-account'})});
    const data=await response.json();
    if(response.ok && data.status==='deleted') return null;
    return Object.hasOwn(reasons,data.status)?reasons[data.status]:failure;
  }catch{return failure;}
}

export const emailTaken = 'Bu e-posta adresiyle zaten bir BeeCup hesabın var.';
export function accountError(error: unknown, action: 'register' | 'login' | 'update') {
  const code = (error as {code?: unknown} | null)?.code;
  switch (code) {
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dene.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yaptın. Biraz bekleyip tekrar dene.';
    case 'auth/invalid-email':
      return 'E-posta adresini kontrol et.';
    case 'auth/email-already-in-use':
      if (action === 'register') return emailTaken;
      break;
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Şifreni aşağıdaki kurallara göre güncelle.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'E-posta adresini ve şifreni kontrol et.';
  }
  return {
    register: 'Kayıt tamamlanamadı. Lütfen daha sonra tekrar dene.',
    login: 'Giriş yapılamadı. Lütfen daha sonra tekrar dene.',
    update: 'Profilin güncellenemedi. Lütfen daha sonra tekrar dene.',
  }[action];
}
