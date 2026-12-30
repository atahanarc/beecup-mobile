const labels = {
  reserved:'Ödeme bekleniyor',
  redeemed:'Yıldızlar kullanıldı · Teslim bekleniyor',
  stars_returned:'Yıldızlar iade edildi',
  paid:'Ödeme alındı · Teslim bekleniyor',
  delivered:'Teslim edildi',
  expired:'Rezervasyon süresi doldu',
  cancelled:'İptal edildi',
  review:'Teslimat kontrol ediliyor',
  refund_pending:'İade bekleniyor',
  refunded:'İade işlemi tamamlandı',
};
export type CustomerOrder = {
  starCost?:number; id:string; machineName:string; state:string; amountCents:number;
  createdAt:number; updatedAt:number; expiresAt:number;
  items:{id:string; name:string; quantity:number; unitCents:number}[];
};
export function orderStatus(order:Pick<CustomerOrder,'state'|'expiresAt'|'starCost'>,now:number){
  if(order.starCost && order.state==='reserved') return now>=order.expiresAt?'Ödül rezervasyon süresi doldu':'Ödül onayı bekleniyor';
  if(order.state==='reserved' && now>=order.expiresAt) return 'Süre doldu · Ödeme durumu bekleniyor';
  return Object.hasOwn(labels,order.state) ? labels[order.state as keyof typeof labels] : 'Durum doğrulanamadı';
}
