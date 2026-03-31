"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { fmt } from "@/lib/utils";

const CART_STORAGE_KEY = "laperla_cart";

export interface CartItem {
  productId?: string;
  slug?: string;
  name: string;
  brand?: string;
  price: number;
  imageUrl?: string;
  quantity: number;
}

export type CartLineInput = {
  productId?: string;
  slug?: string;
  name: string;
  brand?: string;
  price: number;
  imageUrl?: string;
  quantity?: number;
};

interface CartContextType {
  cart: CartItem[];
  addCart: (item: CartLineInput) => void;
  removeCart: (index: number) => void;
  setLineQuantity: (index: number, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  isCartOpen: boolean;
  total: number;
  itemCount: number;
  fmt: (n: number) => string;
  hasCheckoutEligibleLines: boolean;
}

const CartContext = createContext<CartContextType | null>(null);

function normalizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.name !== "string" || typeof o.price !== "number") return null;
  const q = typeof o.quantity === "number" && o.quantity >= 1 ? Math.floor(o.quantity) : 1;
  return {
    productId: typeof o.productId === "string" ? o.productId : undefined,
    slug: typeof o.slug === "string" ? o.slug : undefined,
    brand: typeof o.brand === "string" ? o.brand : undefined,
    name: o.name,
    price: o.price,
    imageUrl: typeof o.imageUrl === "string" ? o.imageUrl : undefined,
    quantity: q,
  };
}

function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const s = localStorage.getItem(CART_STORAGE_KEY);
    if (!s) return [];
    const parsed = JSON.parse(s) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeItem).filter((x): x is CartItem => x != null);
  } catch {
    return [];
  }
}

function saveCart(cart: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    /* ignore */
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cartReady = useRef(false);

  useEffect(() => {
    queueMicrotask(() => {
      setCart(loadCart());
      cartReady.current = true;
    });
  }, []);

  useEffect(() => {
    if (!cartReady.current) return;
    saveCart(cart);
  }, [cart]);

  const addCart = useCallback((item: CartLineInput) => {
    const qty = item.quantity != null && item.quantity >= 1 ? Math.floor(item.quantity) : 1;
    setCart((prev) => {
      if (item.productId) {
        const i = prev.findIndex((l) => l.productId === item.productId);
        if (i >= 0) {
          const next = [...prev];
          next[i] = {
            ...next[i],
            quantity: next[i].quantity + qty,
            price: item.price,
            imageUrl: item.imageUrl ?? next[i].imageUrl,
            brand: item.brand ?? next[i].brand,
          };
          return next;
        }
      }
      return [
        ...prev,
        {
          productId: item.productId,
          slug: item.slug,
          brand: item.brand,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl,
          quantity: qty,
        },
      ];
    });
    setIsCartOpen(true);
  }, []);

  const removeCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const setLineQuantity = useCallback((index: number, quantity: number) => {
    const q = Math.floor(quantity);
    if (q < 1) {
      setCart((prev) => prev.filter((_, i) => i !== index));
      return;
    }
    setCart((prev) => {
      const next = [...prev];
      if (next[index]) next[index] = { ...next[index], quantity: q };
      return next;
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const hasCheckoutEligibleLines = cart.length > 0 && cart.every((l) => !!l.productId);

  return (
    <CartContext.Provider
      value={{
        cart,
        addCart,
        removeCart,
        setLineQuantity,
        clearCart,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        isCartOpen,
        total,
        itemCount,
        fmt,
        hasCheckoutEligibleLines,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
