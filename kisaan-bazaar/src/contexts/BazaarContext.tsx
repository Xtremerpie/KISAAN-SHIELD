'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { CartItemEntry, ProductListing, SupportedLang, UserRole } from '@/lib/types';

export interface BazaarUser {
  id: string;
  email?: string;
  fullName: string;
  state: string;
  district: string;
  villageCity?: string;
  preferredLanguage: SupportedLang;
  roles: UserRole[];
  sellerProfileId?: string | null;
  isDemoAccount?: boolean;
}

interface BazaarContextValue {
  lang: SupportedLang;
  setLang: (l: SupportedLang) => void;
  user: BazaarUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  enterDevDemoUser: (role: 'buyer' | 'seller') => void;
  cart: CartItemEntry[];
  addToCart: (product: ProductListing, qty: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  favourites: string[];
  toggleFavourite: (productId: string) => void;
}

const BazaarContext = createContext<BazaarContextValue | undefined>(undefined);

export function BazaarProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SupportedLang>('en');
  const [user, setUser] = useState<BazaarUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItemEntry[]>([]);
  const [favourites, setFavourites] = useState<string[]>([]);

  useEffect(() => {
    const savedLang = localStorage.getItem('kb_lang') as SupportedLang | null;
    if (savedLang === 'en' || savedLang === 'hi' || savedLang === 'pa') {
      setLangState(savedLang);
    }
    try {
      const savedCart = localStorage.getItem('kb_cart');
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedFav = localStorage.getItem('kb_favourites');
      if (savedFav) setFavourites(JSON.parse(savedFav));
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const refreshUser = async () => {
    setAuthLoading(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        const devDemo = sessionStorage.getItem('kb_dev_demo_role') as 'buyer' | 'seller' | null;
        if (devDemo) {
          setUser({
            id: devDemo === 'seller' ? '00000000-0000-0000-0000-00000000d001' : '00000000-0000-0000-0000-00000000d002',
            fullName: devDemo === 'seller' ? 'Dev Sample Farmer' : 'Dev Sample Buyer',
            state: 'Punjab',
            district: 'Ludhiana',
            preferredLanguage: lang,
            roles: devDemo === 'seller' ? ['seller', 'buyer'] : ['buyer'],
            sellerProfileId: devDemo === 'seller' ? '00000000-0000-0000-0000-00000000s001' : null,
            isDemoAccount: true,
          });
        } else {
          setUser(null);
        }
        return;
      }

      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        setUser(null);
        return;
      }

      const uid = authData.user.id;
      const [{ data: profile }, { data: rolesRows }, { data: sellerRow }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid),
        supabase.from('seller_profiles').select('id').eq('user_id', uid).maybeSingle(),
      ]);

      const roles: UserRole[] = (rolesRows ?? []).map((r: { role: string }) => r.role as UserRole);
      if (roles.length === 0) roles.push('buyer');

      setUser({
        id: uid,
        email: authData.user.email,
        fullName: profile?.full_name ?? (authData.user.user_metadata?.full_name as string) ?? 'User',
        state: profile?.state ?? 'Punjab',
        district: profile?.district ?? 'Ludhiana',
        villageCity: profile?.village_city ?? undefined,
        preferredLanguage: (profile?.preferred_language as SupportedLang) ?? 'en',
        roles,
        sellerProfileId: sellerRow?.id ?? null,
        isDemoAccount: false,
      });
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    const supabase = createClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      refreshUser();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const setLang = (l: SupportedLang) => {
    setLangState(l);
    localStorage.setItem('kb_lang', l);
  };

  const enterDevDemoUser = (role: 'buyer' | 'seller') => {
    if (isSupabaseConfigured) return;
    sessionStorage.setItem('kb_dev_demo_role', role);
    refreshUser();
  };

  const signOut = async () => {
    sessionStorage.removeItem('kb_dev_demo_role');
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };

  const persistCart = (next: CartItemEntry[]) => {
    setCart(next);
    localStorage.setItem('kb_cart', JSON.stringify(next));
  };

  const addToCart = (product: ProductListing, qty: number) => {
    const safeQty = Math.max(product.min_order_qty, Math.min(product.available_qty, qty));
    const existing = cart.find((c) => c.product.id === product.id);
    if (existing) {
      persistCart(
        cart.map((c) =>
          c.product.id === product.id
            ? { ...c, quantity: Math.min(product.available_qty, c.quantity + safeQty) }
            : c
        )
      );
    } else {
      persistCart([...cart, { product, quantity: safeQty }]);
    }
  };

  const updateCartQty = (productId: string, qty: number) => {
    persistCart(
      cart.map((c) => {
        if (c.product.id !== productId) return c;
        const clamped = Math.max(c.product.min_order_qty, Math.min(c.product.available_qty, qty));
        return { ...c, quantity: clamped };
      })
    );
  };

  const removeFromCart = (productId: string) => {
    persistCart(cart.filter((c) => c.product.id !== productId));
  };

  const clearCart = () => persistCart([]);

  const toggleFavourite = (productId: string) => {
    const next = favourites.includes(productId)
      ? favourites.filter((id) => id !== productId)
      : [...favourites, productId];
    setFavourites(next);
    localStorage.setItem('kb_favourites', JSON.stringify(next));
  };

  return (
    <BazaarContext.Provider
      value={{
        lang,
        setLang,
        user,
        authLoading,
        refreshUser,
        signOut,
        enterDevDemoUser,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        favourites,
        toggleFavourite,
      }}
    >
      {children}
    </BazaarContext.Provider>
  );
}

export function useBazaar() {
  const ctx = useContext(BazaarContext);
  if (!ctx) throw new Error('useBazaar must be used within BazaarProvider');
  return ctx;
}
