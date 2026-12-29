import React, { createContext, useContext, useState } from 'react';

// Başlangıç tipi tanımlaması
const CartContext = createContext<any>(null);

export const CartProvider = ({ children }: any) => {
  const [cart, setCart] = useState<any[]>([]);

  const addToCart = (product: any) => {
    // Ürün zaten sepette mi kontrol et? Varsa adet artır, yoksa ekle mantığı eklenebilir.
    // Şimdilik direkt ekliyoruz.
    const item = { ...product, cartId: Math.random().toString() };
    setCart((prev:any[]) => [...prev, item]);
  };

  const removeFromCart = (cartId: string) => {
    setCart((prev:any[])=>prev.filter(item => item.cartId !== cartId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const totalAmount = cart.reduce((sum, item) => sum + Math.round(Number(item.price)*100), 0) / 100;

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, totalAmount }}>
      {children}
    </CartContext.Provider>
  );
};

// Hata önleyici Hook
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    // Eğer Provider sarmalamadıysa burada hata fırlatır
    throw new Error("useCart must be used within a CartProvider"); 
  }
  return context;
};