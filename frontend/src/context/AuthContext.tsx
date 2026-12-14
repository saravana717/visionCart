import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api/client';
import type { CartResponse, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  cart: CartResponse;
  wishlistIds: Set<number>;
  toast: string | null;
  showToast: (msg: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
  refreshCartAndWishlist: () => Promise<void>;
}

const emptyCart: CartResponse = { items: [], totalItems: 0, totalAmount: 0 };

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartResponse>(emptyCart);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  };

  const refreshCartAndWishlist = async () => {
    if (!getToken()) {
      setCart(emptyCart);
      setWishlistIds(new Set());
      return;
    }
    try {
      const [c, w] = await Promise.all([api.getCart(), api.getWishlist()]);
      setCart(c);
      setWishlistIds(new Set(w.map((item) => item.product.id)));
    } catch {
      // ignore if token expired
    }
  };

  useEffect(() => {
    const init = async () => {
      if (getToken()) {
        try {
          const profile = await api.me();
          setUser(profile);
          await refreshCartAndWishlist();
        } catch {
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setToken(res.token);
    setUser(res.user);
    await refreshCartAndWishlist();
  };

  const register = async (fullName: string, email: string, password: string, phone?: string) => {
    const res = await api.register({ fullName, email, password, phone });
    setToken(res.token);
    setUser(res.user);
    await refreshCartAndWishlist();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setCart(emptyCart);
    setWishlistIds(new Set());
    showToast('Signed out');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cart,
        wishlistIds,
        toast,
        showToast,
        login,
        register,
        logout,
        refreshCartAndWishlist,
      }}
    >
      {children}
      {toast && <div className="toast">{toast}</div>}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
