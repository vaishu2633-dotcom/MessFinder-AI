import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  DEFAULT_PREFERENCES,
  type NormalizedPreferences,
  type DietPreference,
  type SpicePreference,
  type HygienePreference,
} from '../utils/recommendationEngine';
import type { Review, Feedback, Mess } from '../types/database';

const LOCAL_PREF_KEY = 'student_preferences';
const LOCAL_SAVED_KEY = 'saved_messes';

function getScopedPrefKey(userId?: string): string {
  return userId ? `${LOCAL_PREF_KEY}_${userId}` : LOCAL_PREF_KEY;
}

function getScopedSavedKey(userId?: string): string {
  return userId ? `${LOCAL_SAVED_KEY}_${userId}` : LOCAL_SAVED_KEY;
}

/**
 * Remove legacy un-scoped localStorage keys so one student's cached values
 * can never appear for a different student on the same browser.
 */
export function clearLegacyUnscopedPreferenceCache() {
  try {
    localStorage.removeItem(LOCAL_PREF_KEY);
    localStorage.removeItem(LOCAL_SAVED_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function getLocalStoragePrefs(userId?: string): Partial<NormalizedPreferences> | null {
  try {
    const key = getScopedPrefKey(userId);
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setLocalStoragePrefs(prefs: NormalizedPreferences, userId?: string) {
  try {
    const key = getScopedPrefKey(userId);
    localStorage.setItem(key, JSON.stringify(prefs));
    if (userId) {
      // Remove legacy un-scoped key so other accounts cannot inherit it
      localStorage.removeItem(LOCAL_PREF_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeStringArray(val: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return fallback;
}

function normalizeDietValue(val?: string | null): DietPreference {
  if (!val) return DEFAULT_PREFERENCES.diet;
  const v = val.toLowerCase().trim();
  if (v === 'veg' || v === 'vegetarian') return 'veg';
  if (v === 'pure_veg' || v === 'pure vegetarian' || v === 'pure veg') return 'pure_veg';
  if (v === 'non_veg' || v === 'non-veg' || v === 'non-vegetarian') return 'non_veg';
  if (v === 'vegan') return 'vegan';
  if (v === 'no_preference' || v === 'no preference' || v === 'both' || v === 'veg_and_non_veg' || v === 'veg & non-veg') {
    return 'no_preference';
  }
  return DEFAULT_PREFERENCES.diet;
}

function normalizeSpiceValue(val?: string | null): SpicePreference {
  if (!val) return DEFAULT_PREFERENCES.spiceTolerance;
  const v = val.toLowerCase().trim();
  if (v === 'mild' || v === 'low') return 'mild';
  if (v === 'spicy' || v === 'high') return 'spicy';
  return 'medium';
}

function normalizeHygieneValue(val?: string | null): HygienePreference {
  if (!val) return 'any';
  const v = val.toLowerCase().trim();
  if (v === 'high') return 'high';
  if (v === 'good') return 'good';
  return 'any';
}

function normalizePreferencesObject(raw: Partial<NormalizedPreferences> | null | undefined): NormalizedPreferences {
  const obj = raw || {};
  return {
    diet: normalizeDietValue(obj.diet),
    minBudget:
      typeof obj.minBudget === 'number' && !Number.isNaN(obj.minBudget)
        ? obj.minBudget
        : DEFAULT_PREFERENCES.minBudget,
    budgetMax:
      typeof obj.budgetMax === 'number' && !Number.isNaN(obj.budgetMax)
        ? obj.budgetMax
        : DEFAULT_PREFERENCES.budgetMax,
    cuisines: normalizeStringArray(obj.cuisines, DEFAULT_PREFERENCES.cuisines),
    spiceTolerance: normalizeSpiceValue(obj.spiceTolerance),
    maxDistanceKm:
      typeof obj.maxDistanceKm === 'number' && !Number.isNaN(obj.maxDistanceKm)
        ? obj.maxDistanceKm
        : DEFAULT_PREFERENCES.maxDistanceKm,
    walkingDistanceOnly:
      typeof obj.walkingDistanceOnly === 'boolean'
        ? obj.walkingDistanceOnly
        : DEFAULT_PREFERENCES.walkingDistanceOnly,
    allergies: normalizeStringArray(obj.allergies, []),
    hygienePreference: normalizeHygieneValue(obj.hygienePreference),
    minRating: typeof obj.minRating === 'number' && !Number.isNaN(obj.minRating) ? obj.minRating : 0,
    updatedAt: obj.updatedAt,
  };
}

function parseTimestampMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Load student dining preferences strictly scoped to `userId`.
 * Reads `public.student_preferences`, Supabase Auth user_metadata, and user-scoped localStorage.
 */
export async function loadStudentPreferences(userId?: string): Promise<{
  preferences: NormalizedPreferences;
  hasSavedPreferences: boolean;
  source: 'database' | 'local' | 'default';
  error?: string;
}> {
  const localPrefs = getLocalStoragePrefs(userId);

  if (!isSupabaseConfigured || !userId) {
    if (localPrefs) {
      return {
        preferences: normalizePreferencesObject(localPrefs),
        hasSavedPreferences: true,
        source: 'local',
      };
    }
    return {
      preferences: DEFAULT_PREFERENCES,
      hasSavedPreferences: false,
      source: 'default',
    };
  }

  try {
    const [{ data: dbRow, error: dbErr }, { data: authData }] = await Promise.all([
      supabase
        .from('student_preferences')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.auth.getUser(),
    ]);

    const authUser = authData?.user;
    // Security guard: ensure auth metadata actually belongs to this userId
    const metaPrefs =
      authUser && authUser.id === userId
        ? ((authUser.user_metadata?.dining_preferences || null) as Partial<NormalizedPreferences> | null)
        : null;

    const hasMetaPrefs = Boolean(metaPrefs && Object.keys(metaPrefs).length > 0);
    const metaMs = parseTimestampMs(metaPrefs?.updatedAt);
    const localMs = parseTimestampMs(localPrefs?.updatedAt);

    if (!dbErr && dbRow) {
      const row = dbRow as any;
      const dbMs = parseTimestampMs(row.updated_at);

      // Preserve extended fields (allergies, hygiene, minRating, walkingDistance) from metadata or user-scoped cache
      const extSource = metaMs >= localMs ? (metaPrefs || localPrefs || {}) : (localPrefs || metaPrefs || {});
      const useMetaCore = hasMetaPrefs && metaMs > dbMs;

      const merged = normalizePreferencesObject({
        diet: useMetaCore ? metaPrefs?.diet : row.diet || metaPrefs?.diet,
        minBudget: useMetaCore
          ? metaPrefs?.minBudget
          : typeof row.min_budget === 'number'
          ? row.min_budget
          : metaPrefs?.minBudget,
        budgetMax: useMetaCore
          ? metaPrefs?.budgetMax
          : typeof row.max_budget === 'number'
          ? row.max_budget
          : metaPrefs?.budgetMax,
        cuisines: useMetaCore
          ? metaPrefs?.cuisines
          : Array.isArray(row.preferred_cuisine)
          ? row.preferred_cuisine
          : metaPrefs?.cuisines,
        spiceTolerance: useMetaCore ? metaPrefs?.spiceTolerance : row.spice_level || metaPrefs?.spiceTolerance,
        maxDistanceKm: useMetaCore
          ? metaPrefs?.maxDistanceKm
          : typeof row.max_distance_km === 'number'
          ? row.max_distance_km
          : metaPrefs?.maxDistanceKm,
        walkingDistanceOnly: extSource.walkingDistanceOnly,
        allergies: extSource.allergies,
        hygienePreference: extSource.hygienePreference,
        minRating: extSource.minRating,
        updatedAt: useMetaCore ? metaPrefs?.updatedAt : row.updated_at || extSource.updatedAt,
      });

      setLocalStoragePrefs(merged, userId);
      return {
        preferences: merged,
        hasSavedPreferences: true,
        source: 'database',
      };
    }

    if (hasMetaPrefs) {
      const sourceObj =
        localPrefs && localMs > metaMs ? { ...metaPrefs, ...localPrefs } : { ...localPrefs, ...metaPrefs };
      const merged = normalizePreferencesObject(sourceObj);
      setLocalStoragePrefs(merged, userId);
      return {
        preferences: merged,
        hasSavedPreferences: true,
        source: 'database',
        error: dbErr?.message,
      };
    }

    if (localPrefs) {
      return {
        preferences: normalizePreferencesObject(localPrefs),
        hasSavedPreferences: true,
        source: 'local',
        error: dbErr?.message,
      };
    }

    return {
      preferences: DEFAULT_PREFERENCES,
      hasSavedPreferences: false,
      source: 'default',
      error: dbErr?.message,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to load preferences';
    return {
      preferences: localPrefs ? normalizePreferencesObject(localPrefs) : DEFAULT_PREFERENCES,
      hasSavedPreferences: Boolean(localPrefs),
      source: localPrefs ? 'local' : 'default',
      error: msg,
    };
  }
}

/**
 * Save/Update student preferences into `public.student_preferences`, Supabase Auth user_metadata,
 * and user-scoped localStorage cache.
 */
export async function saveStudentPreferences(
  userId: string | undefined,
  prefs: NormalizedPreferences
): Promise<{
  success: boolean;
  savedToDatabase: boolean;
  savedToTable: boolean;
  savedToMetadata: boolean;
  error?: string;
  tableWarning?: string;
}> {
  const payloadWithTimestamp = normalizePreferencesObject({
    ...prefs,
    updatedAt: new Date().toISOString(),
  });

  setLocalStoragePrefs(payloadWithTimestamp, userId);

  if (!isSupabaseConfigured || !userId) {
    return {
      success: false,
      savedToDatabase: false,
      savedToTable: false,
      savedToMetadata: false,
      error: !userId
        ? 'You must be signed in as a student to save preferences to your account.'
        : 'Supabase is not configured.',
    };
  }

  try {
    // 1. Save core relational fields into public.student_preferences
    const { data: existing, error: selectErr } = await supabase
      .from('student_preferences')
      .select('id')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const dbPayload = {
      user_id: userId,
      diet: payloadWithTimestamp.diet,
      min_budget: payloadWithTimestamp.minBudget,
      max_budget: payloadWithTimestamp.budgetMax,
      preferred_cuisine: payloadWithTimestamp.cuisines,
      spice_level: payloadWithTimestamp.spiceTolerance,
      max_distance_km: payloadWithTimestamp.maxDistanceKm,
      updated_at: payloadWithTimestamp.updatedAt,
    };

    let dbErrorMsg: string | undefined;

    if (!selectErr && existing && (existing as any).id) {
      const { error: updateErr } = await (supabase.from('student_preferences') as any)
        .update(dbPayload)
        .eq('id', (existing as any).id)
        .eq('user_id', userId);
      if (updateErr) dbErrorMsg = updateErr.message;
    } else {
      const { error: insertErr } = await (supabase.from('student_preferences') as any).insert(dbPayload);
      if (insertErr) dbErrorMsg = insertErr.message;
    }

    // 2. Save full preference object (including allergies, hygienePreference, minRating, walkingDistanceOnly)
    //    in Supabase Auth metadata so all extended fields persist cleanly across devices and sessions.
    const { error: metaErr } = await supabase.auth.updateUser({
      data: {
        dining_preferences: payloadWithTimestamp,
      },
    });

    const savedToTable = !dbErrorMsg;
    const savedToMetadata = !metaErr;

    if (!savedToTable && !savedToMetadata) {
      return {
        success: false,
        savedToDatabase: false,
        savedToTable: false,
        savedToMetadata: false,
        error: `Failed to save preferences: ${dbErrorMsg || metaErr?.message}`,
      };
    }

    return {
      success: true,
      savedToDatabase: savedToTable || savedToMetadata,
      savedToTable,
      savedToMetadata,
      tableWarning: dbErrorMsg,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unexpected error saving preferences';
    return {
      success: false,
      savedToDatabase: false,
      savedToTable: false,
      savedToMetadata: false,
      error: msg,
    };
  }
}

/**
 * Fetch saved mess IDs for the student from `public.saved_messes` (with user-scoped local cache).
 */
export async function loadSavedMessIds(userId?: string): Promise<string[]> {
  let localIds: string[] = [];
  try {
    localIds = JSON.parse(localStorage.getItem(getScopedSavedKey(userId)) || '[]');
  } catch {
    localIds = [];
  }

  if (!isSupabaseConfigured || !userId) {
    return Array.isArray(localIds) ? localIds : [];
  }

  try {
    const { data, error } = await supabase
      .from('saved_messes')
      .select('mess_id')
      .eq('user_id', userId);

    if (error || !data) {
      return Array.isArray(localIds) ? localIds : [];
    }

    const dbIds = (data as Array<{ mess_id: string }>).map((r) => r.mess_id);
    if (dbIds.length > 0) {
      localStorage.setItem(getScopedSavedKey(userId), JSON.stringify(dbIds));
      localStorage.removeItem(LOCAL_SAVED_KEY);
      return dbIds;
    }
    return Array.isArray(localIds) ? localIds : [];
  } catch {
    return Array.isArray(localIds) ? localIds : [];
  }
}

/**
 * Toggle bookmark status in both Supabase `public.saved_messes` and user-scoped local cache.
 */
export async function toggleSavedMess(
  userId: string | undefined,
  messId: string
): Promise<{ saved: boolean; savedIds: string[]; error?: string }> {
  const key = getScopedSavedKey(userId);
  let currentIds: string[] = [];
  try {
    currentIds = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    currentIds = [];
  }

  const currentlySaved = currentIds.includes(messId);
  let nextIds: string[];

  if (currentlySaved) {
    nextIds = currentIds.filter((id) => id !== messId);
  } else {
    nextIds = Array.from(new Set([...currentIds, messId]));
  }
  localStorage.setItem(key, JSON.stringify(nextIds));
  if (userId) localStorage.removeItem(LOCAL_SAVED_KEY);

  if (!isSupabaseConfigured || !userId) {
    return { saved: !currentlySaved, savedIds: nextIds };
  }

  try {
    if (currentlySaved) {
      await supabase.from('saved_messes').delete().eq('user_id', userId).eq('mess_id', messId);
      return { saved: false, savedIds: nextIds };
    } else {
      const { error } = await (supabase.from('saved_messes') as any).insert({
        user_id: userId,
        mess_id: messId,
      });
      if (error) {
        return { saved: true, savedIds: nextIds, error: error.message };
      }
      return { saved: true, savedIds: nextIds };
    }
  } catch (err: unknown) {
    return {
      saved: !currentlySaved,
      savedIds: nextIds,
      error: err instanceof Error ? err.message : undefined,
    };
  }
}

export interface StudentReviewWithMess extends Review {
  messName?: string;
}

/**
 * Load real reviews and feedback submitted by a student from Supabase.
 */
export async function loadStudentActivity(
  userId: string | undefined,
  allMesses: Mess[]
): Promise<{
  reviews: StudentReviewWithMess[];
  feedbackEntries: Feedback[];
}> {
  if (!isSupabaseConfigured || !userId) {
    return { reviews: [], feedbackEntries: [] };
  }

  const messMap = new Map(allMesses.map((m) => [m.id, m.name]));

  try {
    const [{ data: reviewRows }, { data: feedbackRows }] = await Promise.all([
      supabase.from('reviews').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('feedback').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    const reviews: StudentReviewWithMess[] = ((reviewRows || []) as Review[]).map((r) => ({
      ...r,
      messName: messMap.get(r.mess_id) || 'Campus Mess',
    }));

    return {
      reviews,
      feedbackEntries: (feedbackRows || []) as Feedback[],
    };
  } catch {
    return { reviews: [], feedbackEntries: [] };
  }
}
