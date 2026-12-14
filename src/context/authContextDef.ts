import { createContext } from 'react';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import type { User as DbUser } from '../types/database';

export type UserRole = 'student' | 'owner' | 'pending_owner' | 'rejected_owner' | 'admin';

export interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role?: 'student' | 'pending_owner';
  messName?: string;
  campusArea?: string;
  notes?: string;
}

export interface AuthContextType {
  user: SupabaseUser | null;
  profile: DbUser | null;
  session: Session | null;
  isLoading: boolean;
  authError: string | null;
  signUp: (data: SignUpData) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  login: (email: string, password: string) => Promise<{ error: Error | null; userProfile?: DbUser | null }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
