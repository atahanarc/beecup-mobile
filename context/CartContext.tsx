import React, { createContext, useContext, useState } from 'react';
import { repeatOrder, addUnits, adjust, summarize, type Line, type Market } from '../services/cart';

function useBasket() {
  const [lines,setLines]=useState<Line[]>([]);
  const [market,setMarket]=useState<Market>({products:[],issue:'Menü kontrol ediliyor…'});
  return {...summarize(lines,market),market,setMarket,
    repeat:(items:{id:string;quantity:number}[])=>setLines(old=>repeatOrder(old,market,items).lines??old),
    addToCart:(id:string,img?:string,units=1)=>setLines(old=>addUnits(old,market,id,units,img)),
    decrease:(id:string)=>setLines(old=>adjust(old,market,id,-1)),
    removeFromCart:(id:string)=>setLines(old=>old.filter(line=>line.id!==id)),
    clearCart:()=>setLines([])};
}
const CartContext=createContext<ReturnType<typeof useBasket>|null>(null);
export function CartProvider({children}:React.PropsWithChildren) {
  const value=useBasket();
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart(){
  const value=useContext(CartContext);
  if(!value) throw Error('Missing CartProvider');
  return value;
}
