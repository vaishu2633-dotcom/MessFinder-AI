import React, { useEffect, useState } from 'react';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User as DbUser } from '../types/database';
import { AuthContext, type SignUpData } from './authContextDef';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<DbUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => isSupabaseConfigured);

  // Fetch student profile record from public.users
  const fetchProfile = async (userId: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data as DbUser);
      }
    } catch (err) {
      console.error('[Auth] Error loading profile from public.users:', err);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    // Check active session on initial load
    supabase.auth.getSession().then(({ data: { session: initialSession }, error }) => {
      if (!isMounted) return;
      if (error) {
        console.error('[Auth] Error getting initial session:', error.message);
      }
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession?.user) {
        fetchProfile(initialSession.user.id);
      }
      setIsLoading(false);
    });

    // Listen for authentication changes (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.user) {
        await fetchProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Student Signup: register with Supabase Auth then create public.users record
  const signUp = async ({ email, password, fullName, phone }: SignUpData) => {
    if (!isSupabaseConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const trimmedEmail = email.trim();
      const trimmedName = fullName.trim();

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (authError) {
        return { error: new Error(authError.message) };
      }

      const createdAuthUser = authData.user;
      if (!createdAuthUser) {
        return { error: new Error('Signup failed: user not created.') };
      }

      // If a session was immediately created, ensure it is set
      if (authData.session) {
        await supabase.auth.setSession(authData.session);
      }

      // Create matching student profile record in public.users
      // Passwords are NEVER stored in public.users (managed strictly by auth.users)
      const { error: profileError } = await (supabase.from('users') as any).insert({
        id: createdAuthUser.id,
        email: trimmedEmail,
        full_name: trimmedName,
        phone: phone?.trim() || null,
      });

      if (profileError) {
        console.warn('[Auth] Note creating public.users record:', profileError.message);
      }

      const needsEmailConfirmation =
        Boolean(createdAuthUser && !authData.session && createdAuthUser.identities?.length);

      return { error: null, needsEmailConfirmation };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected signup error occurred';
      return { error: new Error(msg) };
    }
  };

  // Student Login with email and password
  const login = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const { data: signInData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        return { error: new Error(authError.message) };
      }

      // Ensure student profile exists in public.users upon successful login
      if (signInData.user) {
        try {
          const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('id', signInData.user.id)
            .maybeSingle();

          if (!existingUser) {
            await (supabase.from('users') as any).insert({
              id: signInData.user.id,
              email: signInData.user.email,
              full_name: signInData.user.user_metadata?.full_name || null,
            });
          }
        } catch (e) {
          console.warn('[Auth] Profile sync on login notice:', e);
        }
      }

      return { error: null };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
      return { error: new Error(msg) };
    }
  };

  // Student Logout
  const logout = async () => {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[Auth] Error during logout:', err);
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        isLoading,
        signUp,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
