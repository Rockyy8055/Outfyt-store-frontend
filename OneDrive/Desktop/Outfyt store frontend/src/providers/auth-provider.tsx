import { PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { AuthChangeEvent, Session, User } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';
import { updateStoreOnlineStatus } from '../services/store-presence-service';

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: (options?: { storeId?: string }) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }: { data: { session: Session | null } }) => {
        if (!isMounted) return;
        setSession(currentSession);
      })
      .finally(() => {
        if (!isMounted) return;
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, nextSession: Session | null) => {
        setSession(nextSession);
      }
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(
    async (options?: { storeId?: string }) => {
      const storeId = options?.storeId;

      if (storeId) {
        try {
          await updateStoreOnlineStatus(storeId, false);
        } catch (error) {
          console.error('Failed to mark store offline before sign out:', error);
        }
      }

      await supabase.auth.signOut();
      router.replace('/(auth)/login');
    },
    [router]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signOut
    }),
    [session, loading, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
