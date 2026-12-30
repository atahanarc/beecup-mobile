import type {Product} from './catalogue';

export function greeting(hour:number,name:unknown){
  const first=typeof name==='string'?name.trim().split(/\s+/)[0]:'';
  const hello=hour<5?'İyi geceler':hour<12?'Günaydın':hour<18?'İyi günler':hour<22?'İyi akşamlar':'İyi geceler';
  return first?hello+', '+first:hello;
}
export const picks=[
  {label:'20 g+ protein',match:(p:Product)=>(p.macros?.protein??0)>=20},
  {label:'500 kcal altı',match:(p:Product)=>Number(p.kcal)>0 && Number(p.kcal)<500},
  {label:'Vegan',match:(p:Product)=>p.tags.some(t=>t.toLowerCase()==='vegan')},
];
export function pickMeals(items:Product[],label:string){
  const pick=picks.find(p=>p.label===label);
  return pick?items.filter(pick.match):items;
}
