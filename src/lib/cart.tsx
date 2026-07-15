"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getProduct } from "@/data/catalog";

const STORAGE_KEY = "vesper-case";

export type CartItem = {
  slug: string;
  variantId: string;
  qty: number;
};

type CartContextValue = {
  items: CartItem[];
  add: (slug: string, variantId: string, qty?: number) => void;
  remove: (slug: string, variantId: string) => void;
  setQty: (slug: string, variantId: string, qty: number) => void;
  clear: () => void;
  subtotal: number;
  count: number;
  isOpen: boolean;
  openCase: () => void;
  closeCase: () => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStoredItems(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredItems());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const add = useCallback((slug: string, variantId: string, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find(
        (item) => item.slug === slug && item.variantId === variantId
      );
      if (existing) {
        return prev.map((item) =>
          item.slug === slug && item.variantId === variantId
            ? { ...item, qty: item.qty + qty }
            : item
        );
      }
      return [...prev, { slug, variantId, qty }];
    });
  }, []);

  const remove = useCallback((slug: string, variantId: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.slug === slug && item.variantId === variantId)
      )
    );
  }, []);

  const setQty = useCallback((slug: string, variantId: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) {
        return prev.filter(
          (item) => !(item.slug === slug && item.variantId === variantId)
        );
      }
      return prev.map((item) =>
        item.slug === slug && item.variantId === variantId
          ? { ...item, qty }
          : item
      );
    });
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const openCase = useCallback(() => setIsOpen(true), []);
  const closeCase = useCallback(() => setIsOpen(false), []);

  const subtotal = useMemo(() => {
    return items.reduce((total, item) => {
      const product = getProduct(item.slug);
      if (!product) return total;
      return total + product.price * item.qty;
    }, 0);
  }, [items]);

  const count = useMemo(
    () => items.reduce((total, item) => total + item.qty, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      add,
      remove,
      setQty,
      clear,
      subtotal,
      count,
      isOpen,
      openCase,
      closeCase,
    }),
    [items, add, remove, setQty, clear, subtotal, count, isOpen, openCase, closeCase]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
