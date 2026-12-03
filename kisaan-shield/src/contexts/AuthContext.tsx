import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../lib/database.types';
import {
  DEMO_PROFILE,
  fetchUserProfile,
  getCurrentSessionUser,
  signOutUser,
} from '../services/auth.service';

interface AuthContextValue {
  user: UserProfile | null;
  isDemoSession: boolean;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  enterDemoUser: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_SESSION_KEY = 'ks_demo_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === 'true' ? DEMO_PROFILE : null;
  });
  const [isDemoSession, setIsDemoSession] = useState(() => {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === 'true';
  });
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    setLoading(true);
    try {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }
      const sessionUser = await getCurrentSessionUser();
      if (sessionUser) {
        const profile = await fetchUserProfile(sessionUser.id);
        setUser(
          profile ?? {
            id: sessionUser.id,
            full_name: (sessionUser.user_metadata?.full_name as string) || 'Kisaan User',
            preferred_language: 'en',
            state: 'Punjab',
            district: 'Ludhiana',
            roles: ['farmer'],
            is_demo: false,
          }
        );
        setIsDemoSession(false);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
    if (!isSupabaseConfigured || !supabase) return;

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id);
        setUser(
          profile ?? {
            id: session.user.id,
            full_name: (session.user.user_metadata?.full_name as string) || 'Kisaan User',
            preferred_language: 'en',
            state: 'Punjab',
            district: 'Ludhiana',
            roles: ['farmer'],
            is_demo: false,
          }
        );
        setIsDemoSession(false);
      } else {
        setUser(null);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  const enterDemoUser = () => {
    sessionStorage.setItem(DEMO_SESSION_KEY, 'true');
    setUser(DEMO_PROFILE);
    setIsDemoSession(true);
  };

  const logout = async () => {
    if (isDemoSession) {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
      setIsDemoSession(false);
      return;
    }
    await signOutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemoSession,
        loading,
        refreshProfile: loadSession,
        enterDemoUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
