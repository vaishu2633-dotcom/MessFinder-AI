import { createContext } from 'react';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import type { User as DbUser } from '../types/database';

export interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface AuthContextType {
  user: SupabaseUser | null;
  profile: DbUser | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (data: SignUpData) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
