import type {Product} from './catalogue';

export function suggest(products:Product[],available:Product[],favorites:string[],recent:string[]){
  const liked=new Set(favorites);
  const bought=new Set(recent);
  const categories=new Set(products.filter(p=>liked.has(p.id)||bought.has(p.id)).map(p=>p.cat));
  const score=(p:Product)=>liked.has(p.id)?4:bought.has(p.id)?3:categories.has(p.cat)?2:0;
  return available.filter(p=>score(p)>0).sort((a,b)=>score(b)-score(a)).slice(0,6);
}

export function unseen(deals:{code:string;end:number}[],seen:string[],now:number){
  return deals.filter(d=>d.end>now && !seen.includes(d.code)).map(d=>d.code);
}
export const alertKey=(uid:string,kind:string)=>'bee.alerts.'+uid+'.'+kind;
