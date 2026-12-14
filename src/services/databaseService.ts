import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Mess, ReferenceLocation, MessStatus, Menu } from '../types/database';

export interface DatabaseVerificationResult {
  isConfigured: boolean;
  connected: boolean;
  messCount: number;
  activeMessCount: number;
  referenceLocationCount: number;
  messes: Array<Pick<Mess, 'id' | 'name' | 'rating' | 'monthly_price'>>;
  referenceLocation: Pick<ReferenceLocation, 'id' | 'name' | 'latitude' | 'longitude'> | null;
  error?: string;
}

/**
 * Database service layer strictly reading from existing Supabase tables.
 * Single source of truth: messes, reference_locations, mess_status, menus.
 */

/**
 * Fetch all messes from the public.messes table.
 * If is_active column is present, preserves active messes.
 */
export async function fetchMesses(): Promise<{ data: Mess[] | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.') };
  }

  try {
    const { data, error } = await supabase
      .from('messes')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('[databaseService] Error fetching messes:', error.message);
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown database query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch active messes only from public.messes.
 */
export async function fetchActiveMesses(): Promise<{ data: Mess[] | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('messes')
      .select('*');

    if (error) {
      console.error('[databaseService] Error fetching active messes:', error.message);
      return { data: null, error: new Error(error.message) };
    }

    // Filter by is_active if boolean flag is set, otherwise return all existing records
    const activeData = (data || []).filter((m: Mess) => m.is_active !== false);
    return { data: activeData, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch a single mess by its unique ID.
 */
export async function fetchMessById(id: string): Promise<{ data: Mess | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('messes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to query mess';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch all campus reference locations from public.reference_locations.
 */
export async function fetchReferenceLocations(): Promise<{ data: ReferenceLocation[] | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('reference_locations')
      .select('*');

    if (error) {
      console.error('[databaseService] Error fetching reference locations:', error.message);
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch the primary college reference location (first anchor point).
 */
export async function fetchPrimaryReferenceLocation(): Promise<{ data: ReferenceLocation | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('reference_locations')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) {
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch live status of a mess from public.mess_status.
 */
export async function fetchMessStatus(messId: string): Promise<{ data: MessStatus | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('mess_status')
      .select('*')
      .eq('mess_id', messId)
      .maybeSingle();

    if (error) {
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Fetch menu items of a mess from public.menus.
 */
export async function fetchMessMenus(messId: string): Promise<{ data: Menu[] | null; error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase client is not configured.') };
  }

  try {
    const { data, error } = await supabase
      .from('menus')
      .select('*')
      .eq('mess_id', messId);

    if (error) {
      return { data: null, error: new Error(error.message) };
    }

    return { data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Query failure';
    return { data: null, error: new Error(message) };
  }
}

/**
 * Safe verification helper to validate database connection and record counts.
 * Only logs and returns safe non-sensitive information.
 */
export async function verifyDatabaseConnection(): Promise<DatabaseVerificationResult> {
  if (!isSupabaseConfigured) {
    return {
      isConfigured: false,
      connected: false,
      messCount: 0,
      activeMessCount: 0,
      referenceLocationCount: 0,
      messes: [],
      referenceLocation: null,
      error: 'Supabase credentials not configured in environment variables.',
    };
  }

  try {
    // 1. Fetch messes
    const { data: messes, error: messError } = await supabase
      .from('messes')
      .select('id, name, public_rating, monthly_price, status');

    if (messError) {
      return {
        isConfigured: true,
        connected: false,
        messCount: 0,
        activeMessCount: 0,
        referenceLocationCount: 0,
        messes: [],
        referenceLocation: null,
        error: `Failed to query messes: ${messError.message}`,
      };
    }

    // 2. Fetch reference locations
    const { data: locations, error: locError } = await supabase
      .from('reference_locations')
      .select('id, name, latitude, longitude');

    if (locError) {
      return {
        isConfigured: true,
        connected: false,
        messCount: messes?.length || 0,
        activeMessCount: 0,
        referenceLocationCount: 0,
        messes: [],
        referenceLocation: null,
        error: `Failed to query reference locations: ${locError.message}`,
      };
    }

    const activeMesses = (messes || []).filter(
      (m: any) => !m.status || String(m.status).toLowerCase() === 'active'
    );

    const locList = (locations || []) as Array<Pick<ReferenceLocation, 'id' | 'name' | 'latitude' | 'longitude'>>;
    const firstLoc = locList.length > 0 ? locList[0] : null;

    return {
      isConfigured: true,
      connected: true,
      messCount: messes?.length || 0,
      activeMessCount: activeMesses.length,
      referenceLocationCount: locList.length,
      messes: (messes || []).map((m: any) => ({
        id: m.id,
        name: m.name,
        rating: m.rating,
        monthly_price: m.monthly_price,
      })),
      referenceLocation: firstLoc ? {
        id: firstLoc.id,
        name: firstLoc.name,
        latitude: firstLoc.latitude,
        longitude: firstLoc.longitude,
      } : null,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown connection verification error';
    return {
      isConfigured: true,
      connected: false,
      messCount: 0,
      activeMessCount: 0,
      referenceLocationCount: 0,
      messes: [],
      referenceLocation: null,
      error: msg,
    };
  }
}
