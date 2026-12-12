
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { Session } from '@supabase/supabase-js';
import { fetchCoinBalance } from '../lib/coins';

export interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signup: (name: string, email: string, password: string) => Promise<{ data: any; error: any }>;
  requestPasswordReset: (email: string) => Promise<{ data: any; error: any }>;
  updatePassword: (newPassword: string) => Promise<{ data: any; error: any }>;
  logout: () => Promise<void>;
  loading: boolean;
  purchasedProductIds: string[];
  refreshPurchasedProducts: () => Promise<void>;
  coinBalance: number;
  refreshCoinBalance: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasedProductIds, setPurchasedProductIds] = useState<string[]>([]);
  const [coinBalance, setCoinBalance] = useState<number>(0);

  useEffect(() => {
    // Check active session on startup
    const getSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
            console.warn("Session check error (likely offline):", error.message);
            // Don't throw, just let user be logged out
        } else {
            setSession(session);
            setUser(session?.user ? mapSupabaseUser(session.user) : null);
        }
      } catch (e) {
        console.warn('Unexpected error recovering session:', e);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    // Listen for changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const mapSupabaseUser = (sbUser: any): User => {
    return {
      id: sbUser.id,
      name: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0] || 'User',
      email: sbUser.email || '',
    };
  };

  const refreshPurchasedProducts = async () => {
    if (!user) {
      setPurchasedProductIds([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('items')
        .eq('user_id', user.id);

      if (error) {
        console.warn("Error fetching purchases for context:", error);
        return;
      }

      if (data) {
        const ids: string[] = [];
        data.forEach((order: any) => {
          if (order.items && Array.isArray(order.items)) {
            order.items.forEach((item: any) => {
              if (item && item.id && !item.isMeta) {
                ids.push(String(item.id));
              }
            });
          }
        });
        setPurchasedProductIds([...new Set(ids)]);
      }
    } catch (err) {
      console.warn("Failed to fetch purchases in auth context", err);
    }
  };

  const refreshCoinBalance = async () => {
    if (!user) {
      setCoinBalance(0);
      return;
    }
    const balance = await fetchCoinBalance(user.id);
    setCoinBalance(balance);
  };

  useEffect(() => {
    refreshPurchasedProducts();
    refreshCoinBalance();
  }, [user]);

  const login = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { data, error };
    } catch (err: any) {
      // Return structured error for UI to handle
      return { 
        data: null, 
        error: { message: err.message || 'Failed to connect to authentication server.' } 
      };
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Without this, Supabase falls back to the dashboard's configured
          // "Site URL", which may be stale or point somewhere this SPA
          // isn't served from — the confirmation link then lands on a dead
          // page instead of back in the app. Pin it to our own /login route,
          // the same way requestPasswordReset below pins its redirect.
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: name,
          },
        },
      });
      return { data, error };
    } catch (err: any) {
      return { 
        data: null, 
        error: { message: err.message || 'Failed to connect to authentication server.' } 
      };
    }
  };

  const requestPasswordReset = async (email: string) => {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { data, error };
    } catch (err: any) {
      return {
        data: null,
        error: { message: err.message || 'Failed to connect to authentication server.' }
      };
    }
  };

  const updatePassword = async (newPassword: string) => {
    try {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      return { data, error };
    } catch (err: any) {
      return {
        data: null,
        error: { message: err.message || 'Failed to connect to authentication server.' }
      };
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Error signing out:', err);
    } finally {
      setUser(null);
      setSession(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, isAuthenticated: !!user, login, signup, requestPasswordReset, updatePassword, logout, loading, purchasedProductIds, refreshPurchasedProducts, coinBalance, refreshCoinBalance }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
