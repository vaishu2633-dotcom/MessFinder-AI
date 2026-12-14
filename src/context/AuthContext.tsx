import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User as DbUser } from '../types/database';
import { AuthContext, type SignUpData } from './authContextDef';
import { clearLegacyUnscopedPreferenceCache } from '../services/preferencesService';

interface ProfileResolutionResult {
  profile: DbUser | null;
  error: string | null;
}

function getSafeMetadataRole(authUser: SupabaseUser): 'student' | 'pending_owner' {
  return authUser.user_metadata?.role === 'pending_owner' ? 'pending_owner' : 'student';
}

async function ensureOwnerApplicationRecord(
  authUser: SupabaseUser,
  overrides?: {
    fullName?: string;
    email?: string;
    phone?: string;
    messName?: string;
    campusArea?: string;
    notes?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data: existingApp, error: selectErr } = await (supabase.from('owner_applications') as any)
      .select('id')
      .eq('owner_id', authUser.id)
      .maybeSingle();

    if (selectErr) {
      return { ok: false, error: selectErr.message };
    }

    if (existingApp) {
      return { ok: true };
    }

    const meta = authUser.user_metadata || {};
    const { error: upsertErr } = await (supabase.from('owner_applications') as any).upsert(
      {
        owner_id: authUser.id,
        owner_name:
          overrides?.fullName?.trim() ||
          (meta.full_name as string | undefined)?.trim() ||
          authUser.email ||
          'Mess Owner Applicant',
        mess_name:
          overrides?.messName?.trim() ||
          (meta.mess_name as string | undefined)?.trim() ||
          'Unnamed Campus Mess',
        email: overrides?.email?.trim() || authUser.email || '',
        phone:
          overrides?.phone?.trim() ||
          (meta.phone as string | undefined)?.trim() ||
          '',
        campus_area:
          overrides?.campusArea?.trim() ||
          (meta.campus_area as string | undefined)?.trim() ||
          null,
        additional_notes:
          overrides?.notes?.trim() ||
          (meta.owner_notes as string | undefined)?.trim() ||
          null,
        status: 'pending',
      },
      { onConflict: 'owner_id', ignoreDuplicates: true }
    );

    if (upsertErr) {
      return { ok: false, error: upsertErr.message };
    }

    const { data: confirmedApp, error: confirmErr } = await (supabase.from('owner_applications') as any)
      .select('id')
      .eq('owner_id', authUser.id)
      .maybeSingle();

    if (confirmErr || !confirmedApp) {
      return {
        ok: false,
        error: confirmErr?.message || 'Owner application row was not persisted in public.owner_applications.',
      };
    }

    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error saving owner application.',
    };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<DbUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  // Guard against stale async writes across logout/account switches and concurrent duplicate lookups
  const authEpochRef = useRef<number>(0);
  const inFlightProfileRef = useRef<{
    userId: string;
    epoch: number;
    promise: Promise<ProfileResolutionResult>;
  } | null>(null);

  const resolveUserProfile = useCallback(
    async (authUser: SupabaseUser): Promise<ProfileResolutionResult> => {
      if (!isSupabaseConfigured) {
        return { profile: null, error: 'Supabase is not configured.' };
      }

      const currentEpoch = authEpochRef.current;

      if (
        inFlightProfileRef.current &&
        inFlightProfileRef.current.userId === authUser.id &&
        inFlightProfileRef.current.epoch === currentEpoch
      ) {
        return inFlightProfileRef.current.promise;
      }

      const promise = (async (): Promise<ProfileResolutionResult> => {
        try {
          const { data: existingUser, error: selectError } = await supabase
            .from('users')
            .select('*')
            .eq('id', authUser.id)
            .maybeSingle();

          if (authEpochRef.current !== currentEpoch) {
            return { profile: null, error: null };
          }

          if (selectError) {
            console.error('[Auth] Error reading public.users profile:', selectError.message);
            setProfile(null);
            setAuthError(`Database profile read failed: ${selectError.message}`);
            return { profile: null, error: selectError.message };
          }

          if (existingUser) {
            const resolved = existingUser as DbUser;
            setProfile(resolved);
            setAuthError(null);
            return { profile: resolved, error: null };
          }

          // Profile missing from public.users (e.g. user registered when email confirmation deferred profile insert)
          // Public self-sync may ONLY assign 'student' or 'pending_owner' — never 'owner' or 'admin'.
          const safeRole = getSafeMetadataRole(authUser);
          const { data: upsertedUser, error: upsertError } = await (supabase.from('users') as any)
            .upsert(
              {
                id: authUser.id,
                email: authUser.email || '',
                full_name: (authUser.user_metadata?.full_name as string | undefined) || null,
                phone: (authUser.user_metadata?.phone as string | undefined) || null,
                role: safeRole,
              },
              { onConflict: 'id', ignoreDuplicates: true }
            )
            .select('*')
            .maybeSingle();

          if (authEpochRef.current !== currentEpoch) {
            return { profile: null, error: null };
          }

          if (upsertedUser) {
            const resolved = upsertedUser as DbUser;
            setProfile(resolved);
            setAuthError(null);
            return { profile: resolved, error: null };
          }

          // If ignoreDuplicates skipped returning a row created concurrently by a DB trigger, re-fetch it
          const { data: refetchedUser, error: refetchError } = await supabase
            .from('users')
            .select('*')
            .eq('id', authUser.id)
            .maybeSingle();

          if (authEpochRef.current !== currentEpoch) {
            return { profile: null, error: null };
          }

          if (refetchedUser) {
            const resolved = refetchedUser as DbUser;
            setProfile(resolved);
            setAuthError(null);
            return { profile: resolved, error: null };
          }

          const message =
            upsertError?.message ||
            refetchError?.message ||
            'Profile record could not be created or loaded from public.users.';
          console.error('[Auth] Failed syncing public.users record:', message);
          setProfile(null);
          setAuthError(`Database profile sync failed: ${message}`);
          return { profile: null, error: message };
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Unexpected profile lookup error';
          if (authEpochRef.current === currentEpoch) {
            setProfile(null);
            setAuthError(message);
          }
          return { profile: null, error: message };
        } finally {
          if (inFlightProfileRef.current?.userId === authUser.id) {
            inFlightProfileRef.current = null;
          }
        }
      })();

      inFlightProfileRef.current = { userId: authUser.id, epoch: currentEpoch, promise };
      return promise;
    },
    []
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;
    let initialResolved = false;

    // 1. Hydrate existing session cleanly on app load / page refresh
    supabase.auth.getSession().then(async ({ data: { session: initialSession }, error }) => {
      if (!isMounted) return;
      initialResolved = true;

      if (error) {
        console.error('[Auth] Error getting initial session:', error.message);
      }

      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        await resolveUserProfile(initialSession.user);
      } else {
        setProfile(null);
        setAuthError(null);
      }

      if (isMounted) {
        setIsLoading(false);
      }
    });

    // 2. React to subsequent auth lifecycle transitions
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!isMounted) return;

      // Avoid double-running initial hydration alongside getSession()
      if (event === 'INITIAL_SESSION' && !initialResolved) {
        return;
      }

      if (event === 'SIGNED_OUT' || !newSession?.user) {
        authEpochRef.current += 1;
        inFlightProfileRef.current = null;
        setSession(null);
        setUser(null);
        setProfile(null);
        setAuthError(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setSession(newSession);
      setUser(newSession.user);
      setProfile((prev) => (prev?.id === newSession.user.id ? prev : null));
      await resolveUserProfile(newSession.user);

      if (isMounted) {
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [resolveUserProfile]);

  const signUp = async ({
    email,
    password,
    fullName,
    phone,
    role = 'student',
    messName,
    campusArea,
    notes,
  }: SignUpData) => {
    if (!isSupabaseConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const trimmedEmail = email.trim();
      const trimmedName = fullName.trim();
      const trimmedPhone = phone?.trim() || undefined;

      // Public signup may ONLY request 'student' or 'pending_owner'.
      const safeRequestedRole = role === 'pending_owner' ? 'pending_owner' : 'student';
      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}${safeRequestedRole === 'pending_owner' ? '/owner/login' : '/student/login'}`
          : undefined;

      const { data: authData, error: authErrorResponse } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: trimmedName,
            role: safeRequestedRole,
            ...(trimmedPhone ? { phone: trimmedPhone } : {}),
            ...(messName ? { mess_name: messName.trim() } : {}),
            ...(campusArea ? { campus_area: campusArea.trim() } : {}),
            ...(notes ? { owner_notes: notes.trim() } : {}),
          },
        },
      });

      if (authErrorResponse) {
        return { error: new Error(authErrorResponse.message) };
      }

      const createdAuthUser = authData.user;
      if (!createdAuthUser) {
        return { error: new Error('Signup failed: user account was not created.') };
      }

      // Supabase signals duplicate registered emails with an empty identities array instead of an error
      if (Array.isArray(createdAuthUser.identities) && createdAuthUser.identities.length === 0) {
        return {
          error: new Error('An account with this email already exists. Please log in instead.'),
        };
      }

      // If email confirmation is required, there is no active session yet.
      // Do NOT treat this as logged in; public.users will sync via DB trigger or upon first confirmed login.
      if (!authData.session) {
        return { error: null, needsEmailConfirmation: true };
      }

      setIsLoading(true);
      setSession(authData.session);
      setUser(createdAuthUser);
      setProfile((prev) => (prev?.id === createdAuthUser.id ? prev : null));

      // With an active session, ensure the matching public.users row exists and load it honestly
      const { profile: syncedProfile, error: profileSyncError } = await resolveUserProfile(createdAuthUser);
      setIsLoading(false);

      if (profileSyncError || !syncedProfile) {
        return {
          error: new Error(
            `Account created in Auth, but database profile setup failed (${profileSyncError || 'unknown error'}). Ensure Supabase RLS migrations are applied.`
          ),
        };
      }

      if (safeRequestedRole === 'pending_owner') {
        if (syncedProfile.role !== 'pending_owner') {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          return {
            error: new Error(
              `Account created in Auth, but the database assigned role '${syncedProfile.role || 'student'}' instead of 'pending_owner'. Apply 20261201_rls_role_authorization.sql and 20261214_owner_workflow_and_admin_rls.sql in Supabase SQL Editor so Mess Owner applications persist cleanly.`
            ),
          };
        }

        const appResult = await ensureOwnerApplicationRecord(createdAuthUser, {
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          messName,
          campusArea,
          notes,
        });

        if (!appResult.ok) {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          return {
            error: new Error(
              `Account created in Auth, but owner application persistence failed (${appResult.error}). Apply 20261214_owner_workflow_and_admin_rls.sql in Supabase SQL Editor.`
            ),
          };
        }
      }

      return { error: null, needsEmailConfirmation: false };
    } catch (err: unknown) {
      setIsLoading(false);
      const msg = err instanceof Error ? err.message : 'Unexpected signup error occurred';
      return { error: new Error(msg) };
    }
  };

  const login = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const { data: signInData, error: authErrorResponse } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authErrorResponse) {
        return { error: new Error(authErrorResponse.message) };
      }

      if (!signInData.user || !signInData.session) {
        return { error: new Error('Login did not establish an authenticated session.') };
      }

      setIsLoading(true);
      setSession(signInData.session);
      setUser(signInData.user);
      setProfile((prev) => (prev?.id === signInData.user.id ? prev : null));

      const { profile: userProfile, error: profileError } = await resolveUserProfile(signInData.user);
      setIsLoading(false);

      if (profileError || !userProfile) {
        return {
          error: new Error(
            `Signed in, but could not verify your database account profile (${profileError || 'missing profile'}). Please verify Supabase public.users permissions.`
          ),
          userProfile: null,
        };
      }

      if (userProfile.role === 'pending_owner') {
        await ensureOwnerApplicationRecord(signInData.user);
      }

      return { error: null, userProfile };
    } catch (err: unknown) {
      setIsLoading(false);
      const msg = err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
      return { error: new Error(msg) };
    }
  };

  const logout = async () => {
    authEpochRef.current += 1;
    inFlightProfileRef.current = null;
    clearLegacyUnscopedPreferenceCache();

    if (!isSupabaseConfigured) {
      setUser(null);
      setSession(null);
      setProfile(null);
      setAuthError(null);
      return;
    }

    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[Auth] Error during logout:', err);
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
      setAuthError(null);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await resolveUserProfile(user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        isLoading,
        authError,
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
