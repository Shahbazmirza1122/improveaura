
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product } from '../data/products';

export interface SelectedColor {
  name: string;
  hex: string;
  image?: string;
}

export interface CartItem extends Product {
  quantity: number;
  selectedColor?: SelectedColor;
  selectedSize?: string;
  selectedMaterial?: string;
}

/** Two cart entries for the same product but different color/size/material are separate line items. */
export const cartItemKey = (item: { id: string; selectedColor?: SelectedColor; selectedSize?: string; selectedMaterial?: string }): string =>
  `${item.id}__${item.selectedColor?.name ?? ''}__${item.selectedSize ?? ''}__${item.selectedMaterial ?? ''}`;

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, variant?: { color?: SelectedColor; size?: string; material?: string; price?: string; sku?: string }) => void;
  removeFromCart: (itemKey: string) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('jaadu_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('jaadu_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product, variant?: { color?: SelectedColor; size?: string; material?: string; price?: string; sku?: string }) => {
    const selectedColor = variant?.color;
    const selectedSize = variant?.size;
    const selectedMaterial = variant?.material;
    const key = cartItemKey({ id: product.id, selectedColor, selectedSize, selectedMaterial });
    setCart(prev => {
      const existing = prev.find(item => cartItemKey(item) === key);
      if (existing) {
        return prev.map(item =>
          cartItemKey(item) === key
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          price: variant?.price ?? product.price,
          sku: variant?.sku ?? product.sku,
          quantity: 1,
          selectedColor,
          selectedSize,
          selectedMaterial,
        },
      ];
    });
  };

  const removeFromCart = (itemKey: string) => {
    setCart(prev => prev.filter(item => cartItemKey(item) !== itemKey));
  };

  const updateQuantity = (itemKey: string, quantity: number) => {
    if (quantity < 1) return;
    setCart(prev => prev.map(item =>
      cartItemKey(item) === itemKey ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((total, item) => {
    const price = parseFloat(item.price.replace('$', ''));
    return total + (price * item.quantity);
  }, 0);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
