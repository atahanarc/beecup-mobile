const labels = {
  reserved:'Ödeme bekleniyor',
  paid:'Ödeme alındı · Teslim bekleniyor',
  delivered:'Teslim edildi',
  expired:'Rezervasyon süresi doldu',
  cancelled:'İptal edildi',
  review:'Teslimat kontrol ediliyor',
  refund_pending:'İade bekleniyor',
  refunded:'İade işlemi tamamlandı',
};
export type CustomerOrder = {
  id:string; machineName:string; state:string; amountCents:number;
  createdAt:number; updatedAt:number; expiresAt:number;
  items:{id:string; name:string; quantity:number; unitCents:number}[];
};
export function orderStatus(order:Pick<CustomerOrder,'state'|'expiresAt'>,now:number){
  if(order.state==='reserved' && now>=order.expiresAt) return 'Süre doldu · Ödeme durumu bekleniyor';
  return Object.hasOwn(labels,order.state) ? labels[order.state as keyof typeof labels] : 'Durum doğrulanamadı';
}
