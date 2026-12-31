import type { Product } from './catalogue';
export type Market = {
  products: Product[];
  location?: string;
  locationId?: string;
  inventory?: Record<string,number>;
  issue?: string;
};
export type Line = { id:string; name:string; img?:string; quantity:number };
export function offer(market:Market, id:string, count:number) {
  const product=market.products.find(p=>p.id===id);
  const stock=market.location ? market.inventory?.[id] ?? 0 : null;
  const issue=market.issue || (!product ? 'Menüde bulunmuyor' :
    stock===0 ? 'Bu otomatta tükendi' :
    stock!==null && count>stock ? 'Stokta yalnızca '+stock+' adet var' : '');
  return {product,stock,issue,canAdd: !issue && (stock===null || count<stock)};
}
export function adjust(lines:Line[],market:Market,id:string,delta:1|-1,img?:string) {
  const line=lines.find(l=>l.id===id);
  const quote=offer(market,id,line?.quantity ?? 0);
  if(delta===1 && !quote.canAdd) return lines;
  if(!line) return delta===1 && quote.product ?
    [...lines,{id,name:quote.product.name,img,quantity:1}] : lines;
  return lines.map(l=>l.id===id ? {...l,quantity:l.quantity+delta} : l).filter(l=>l.quantity>0);
}
export function summarize(lines:Line[],market:Market) {
  const cart=lines.map(line=>{
    const quote=offer(market,line.id,line.quantity);
    const cents=quote.product && !quote.issue ? Math.round(quote.product.price*100)*line.quantity : 0;
    return {...line,...quote,name:quote.product?.name ?? line.name,cents};
  });
  return {cart,count:cart.reduce((n,l)=>n+l.quantity,0),blocked:cart.some(l=>!!l.issue),
    totalAmount:cart.reduce((n,l)=>n+l.cents,0)/100};
}

// Review captures what the customer saw. No stock or price authority is granted to the client.
export function review(lines:Line[], market:Market) {
  const {cart,blocked}=summarize(lines,market);
  if(!market.locationId || !market.location || blocked || !cart.length) return null;
  const items=cart.map(row=>({id:row.id,quantity:row.quantity,unitCents:Math.round(row.product!.price*100)}));
  const amountCents=cart.reduce((sum,row)=>sum+row.cents,0);
  if(!Number.isSafeInteger(amountCents) || amountCents<=0) return null;
  return {machineId:market.locationId,items,amountCents,currency:'TRY'};
}

// Redeem one unit separately. Keep the original price for server revalidation.
export function rewardReview(quote:ReturnType<typeof review>,id:string,points:number){
  const item=quote?.items.find(row=>row.id===id);
  if(!quote || !item || !Number.isSafeInteger(points) || points<15) return null;
  return {...quote,reward:true,items:[{...item,quantity:1}],amountCents:item.unitCents};
}

// A repeat adds whole quantities to the current basket. Never reuse old prices or payment.
export function repeatOrder(lines:Line[],market:Market,items:{id:string;quantity:number}[]){
  if(!market.locationId || !market.location)return {error:'Önce BeeBul’dan bir otomat seç.'};
  if(market.issue)return {error:market.issue};
  const next=lines.slice();
  if(!items.length)return {error:'Sipariş boş.'};
  for(const {id,quantity} of items){
    const index=next.findIndex(l=>l.id===id);
    const total=(next[index]?.quantity??0)+quantity;
    if(!Number.isSafeInteger(quantity)||quantity<1||!Number.isSafeInteger(total))return {error:'Adet geçersiz.'};
    const {product,issue}=offer(market,id,total);
    if(!product || issue)return {error:product?product.name+' · '+issue:'Ürün artık menüde yok.'};
    const line={id,name:product.name,img:product.imgPackaged,quantity:total};
    if(index<0)next.push(line);
    else next[index]=line;
  }
  if(next.length>50 || !review(next,market))return {error:'Önce mevcut sepetini kontrol et.'};
  return {lines:next,total:summarize(next,market).totalAmount};
}


export function addUnits(lines:Line[],market:Market,id:string,units:number,img?:string){
  if(!Number.isSafeInteger(units)||units<1)return lines;
  const current=lines.find(line=>line.id===id);
  const next=(current?.quantity??0)+units;
  if(!Number.isSafeInteger(next))return lines;
  const quote=offer(market,id,next);
  if(quote.issue||!quote.product)return lines;
  return current?lines.map(l=>l.id===id?{...l,quantity:next}:l):
    [...lines,{id,name:quote.product.name,img,quantity:units}];
}
