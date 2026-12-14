import type { Mess, ReferenceLocation } from '../types/database';

export type DietPreference =
  | 'veg'
  | 'non_veg'
  | 'vegan'
  | 'no_preference'
  | 'pure_veg'
  | 'vegetarian'
  | 'both';

export type SpicePreference = 'mild' | 'medium' | 'spicy';
export type HygienePreference = 'any' | 'good' | 'high';

export interface NormalizedPreferences {
  diet: DietPreference;
  minBudget: number;
  budgetMax: number;
  cuisines: string[];
  spiceTolerance: SpicePreference;
  maxDistanceKm: number;
  walkingDistanceOnly: boolean;
  allergies: string[];
  hygienePreference: HygienePreference;
  minRating: number;
  updatedAt?: string;
}

export const DEFAULT_PREFERENCES: NormalizedPreferences = {
  diet: 'veg',
  minBudget: 1500,
  budgetMax: 3500,
  cuisines: ['Maharashtrian', 'North Indian'],
  spiceTolerance: 'medium',
  maxDistanceKm: 1.5,
  walkingDistanceOnly: true,
  allergies: [],
  hygienePreference: 'any',
  minRating: 0,
};

export type MessDietType = 'veg' | 'both' | 'non_veg' | 'unknown';

export interface CriterionBreakdown {
  key: 'diet' | 'budget' | 'distance' | 'cuisine' | 'rating' | 'spice' | 'hygiene';
  label: string;
  weight: number;
  earned: number;
  status: 'matched' | 'partial' | 'mismatch' | 'unavailable';
  detail: string;
}

export interface ScoredMessRecommendation {
  mess: Mess;
  matchScore: number;
  dietType: MessDietType;
  distanceKm: number | null;
  reasons: string[];
  warnings: string[];
  unavailableFields: string[];
  breakdown: CriterionBreakdown[];
  isDietCompatible: boolean;
  isWithinBudget: boolean | null;
  isWithinDistance: boolean | null;
}

const DEFAULT_CAMPUS_ANCHOR = {
  latitude: 18.64496,
  longitude: 73.75824,
};

export function formatPreferenceDietLabel(diet?: string | null): string {
  switch ((diet || '').toLowerCase()) {
    case 'veg':
    case 'vegetarian':
      return 'Veg';
    case 'pure_veg':
      return 'Pure Veg';
    case 'non_veg':
    case 'non-veg':
      return 'Non-Veg';
    case 'vegan':
      return 'Vegan';
    case 'no_preference':
    case 'both':
      return 'No Preference';
    default:
      return 'Veg';
  }
}

/**
 * Safely classify mess diet type.
 * Explicitly checks non-veg patterns BEFORE veg patterns so "non-veg"
 * is never misidentified as vegetarian.
 */
export function classifyMessDiet(mess: Pick<Mess, 'veg_nonveg' | 'name'>): MessDietType {
  const rawDiet = (mess.veg_nonveg || '').trim().toLowerCase();
  const rawName = (mess.name || '').trim().toLowerCase();

  if (
    rawDiet === 'both' ||
    rawDiet === 'veg & non-veg' ||
    rawDiet === 'veg and non-veg' ||
    rawDiet === 'mixed'
  ) {
    return 'both';
  }

  if (
    rawDiet === 'non-veg' ||
    rawDiet === 'non_veg' ||
    rawDiet === 'nonveg' ||
    rawDiet.includes('non-veg') ||
    rawDiet.includes('non veg')
  ) {
    return 'non_veg';
  }

  if (
    rawDiet === 'veg' ||
    rawDiet === 'pure_veg' ||
    rawDiet === 'pure veg' ||
    rawDiet === 'vegetarian' ||
    rawDiet === 'pure vegetarian'
  ) {
    return 'veg';
  }

  // Fallback check on mess name only if non-veg is NOT present in name
  if (rawName && !rawName.includes('non-veg') && !rawName.includes('non veg')) {
    if (rawName.includes('pure veg')) {
      return 'veg';
    }
  }

  return 'unknown';
}

export function isPureVegMess(mess: Pick<Mess, 'veg_nonveg' | 'name'>): boolean {
  return classifyMessDiet(mess) === 'veg';
}

export function formatDietTypeLabel(dietType: MessDietType): string {
  switch (dietType) {
    case 'veg':
      return 'Pure Veg';
    case 'both':
      return 'Veg & Non-Veg';
    case 'non_veg':
      return 'Non-Veg';
    default:
      return 'Food type not listed';
  }
}

export function isMessActive(mess: Pick<Mess, 'is_active' | 'status'>): boolean {
  if (mess.is_active === false) return false;
  if (mess.status && mess.status.trim().toLowerCase() !== 'active') return false;
  return true;
}

/**
 * Haversine distance between two coordinates in kilometers.
 */
export function calculateDistanceKm(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number' ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return null;
  }

  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function normalizeSpice(spice?: string | null): SpicePreference | null {
  if (!spice) return null;
  const s = spice.trim().toLowerCase();
  if (s.includes('mild') || s.includes('low')) return 'mild';
  if (s.includes('medium') || s.includes('moderate') || s.includes('balanced')) return 'medium';
  if (s.includes('spicy') || s.includes('high') || s.includes('hot')) return 'spicy';
  return null;
}

/**
 * Computes a preference-matching score out of 100% strictly from verified database attributes:
 * - Diet: 30%
 * - Budget: 25%
 * - Distance: 15%
 * - Cuisine: 10%
 * - Rating: 10%
 * - Spice: 5%
 * - Hygiene: 5%
 * Missing values receive 0 points and are marked as unavailable (never assumed to match).
 */
export function scoreMessForStudent(
  mess: Mess,
  prefs: NormalizedPreferences,
  referenceLocation?: Pick<ReferenceLocation, 'latitude' | 'longitude'> | null
): ScoredMessRecommendation {
  const anchor = referenceLocation || DEFAULT_CAMPUS_ANCHOR;
  const dietType = classifyMessDiet(mess);
  const distanceKm = calculateDistanceKm(anchor.latitude, anchor.longitude, mess.latitude, mess.longitude);

  const reasons: string[] = [];
  const warnings: string[] = [];
  const unavailableFields: string[] = [];
  const breakdown: CriterionBreakdown[] = [];

  // 1. Dietary Compatibility (30%)
  let dietScore = 0;
  let isDietCompatible = true;
  let dietStatus: CriterionBreakdown['status'] = 'unavailable';
  let dietDetail = 'Food type is not specified in database.';

  if (dietType === 'unknown') {
    unavailableFields.push('Food type');
    dietScore = 0;
    dietStatus = 'unavailable';
    dietDetail = 'Food type unavailable (0/30)';
  } else if (prefs.diet === 'pure_veg') {
    if (dietType === 'veg') {
      dietScore = 30;
      dietStatus = 'matched';
      dietDetail = 'Pure Vegetarian kitchen matches your preference.';
      reasons.push('Matches your diet.');
    } else if (dietType === 'both') {
      dietScore = 10;
      dietStatus = 'partial';
      isDietCompatible = false;
      dietDetail = 'Serves both Veg and Non-Veg meals.';
      warnings.push('Serves both Veg and Non-Veg options.');
    } else {
      dietScore = 0;
      dietStatus = 'mismatch';
      isDietCompatible = false;
      dietDetail = 'Non-Vegetarian mess does not match Vegetarian preference.';
      warnings.push('Marked as Non-Veg only in database.');
    }
  } else if (prefs.diet === 'veg' || prefs.diet === 'vegetarian') {
    if (dietType === 'veg') {
      dietScore = 30;
      dietStatus = 'matched';
      dietDetail = 'Pure Vegetarian dining matches your diet.';
      reasons.push('Matches your diet.');
    } else if (dietType === 'both') {
      dietScore = 22;
      dietStatus = 'partial';
      dietDetail = 'Vegetarian meals available (also serves Non-Veg).';
      reasons.push('Vegetarian options available.');
    } else {
      dietScore = 0;
      dietStatus = 'mismatch';
      isDietCompatible = false;
      dietDetail = 'Non-Vegetarian mess does not match Veg diet.';
      warnings.push('Serves Non-Veg meals only.');
    }
  } else if (prefs.diet === 'vegan') {
    if (dietType === 'veg') {
      dietScore = 25;
      dietStatus = 'matched';
      dietDetail = 'Vegetarian kitchen (verify dairy/ghee exclusions with owner).';
      reasons.push('Vegetarian dining available (confirm plant-based options).');
    } else if (dietType === 'both') {
      dietScore = 10;
      dietStatus = 'partial';
      isDietCompatible = false;
      dietDetail = 'Mixed Veg & Non-Veg kitchen.';
      warnings.push('Mixed Veg & Non-Veg kitchen (verify vegan options).');
    } else {
      dietScore = 0;
      dietStatus = 'mismatch';
      isDietCompatible = false;
      dietDetail = 'Non-Vegetarian mess does not match Vegan preference.';
      warnings.push('Marked as Non-Veg in database.');
    }
  } else if (prefs.diet === 'no_preference' || prefs.diet === 'both') {
    dietScore = 30;
    dietStatus = 'matched';
    dietDetail = `Serves ${formatDietTypeLabel(dietType)} (matches No Preference).`;
    reasons.push('Matches your diet preference.');
  } else {
    // non_veg preference
    if (dietType === 'non_veg' || dietType === 'both') {
      dietScore = 30;
      dietStatus = 'matched';
      dietDetail = 'Non-Vegetarian meals available.';
      reasons.push('Matches your diet.');
    } else {
      dietScore = 12;
      dietStatus = 'partial';
      isDietCompatible = false;
      dietDetail = 'Pure Vegetarian mess only.';
      warnings.push('Serves Pure Vegetarian meals only.');
    }
  }

  breakdown.push({
    key: 'diet',
    label: 'Diet',
    weight: 30,
    earned: dietScore,
    status: dietStatus,
    detail: dietDetail,
  });

  // 2. Budget Compatibility (25%)
  let budgetScore = 0;
  let isWithinBudget: boolean | null = null;
  let budgetStatus: CriterionBreakdown['status'] = 'unavailable';
  let budgetDetail = 'Monthly fee not listed yet.';

  const monthlyFee =
    typeof mess.monthly_price === 'number' && mess.monthly_price >= 500 ? mess.monthly_price : null;

  if (monthlyFee === null) {
    unavailableFields.push('Monthly fee');
  } else if (monthlyFee <= prefs.budgetMax && monthlyFee >= (prefs.minBudget || 0)) {
    budgetScore = 25;
    isWithinBudget = true;
    budgetStatus = 'matched';
    budgetDetail = `Monthly fee ₹${monthlyFee} is within ₹${prefs.minBudget}–₹${prefs.budgetMax}.`;
    reasons.push('Within your budget.');
  } else if (monthlyFee < (prefs.minBudget || 0)) {
    budgetScore = 22;
    isWithinBudget = true;
    budgetStatus = 'matched';
    budgetDetail = `Monthly fee ₹${monthlyFee} is below your ₹${prefs.budgetMax} maximum.`;
    reasons.push('Within your budget.');
  } else if (monthlyFee <= prefs.budgetMax * 1.15) {
    budgetScore = 12;
    isWithinBudget = false;
    budgetStatus = 'partial';
    budgetDetail = `Monthly fee ₹${monthlyFee} is slightly above ₹${prefs.budgetMax}.`;
    warnings.push(`Slightly over budget (₹${monthlyFee} vs ₹${prefs.budgetMax}).`);
  } else {
    budgetScore = 0;
    isWithinBudget = false;
    budgetStatus = 'mismatch';
    budgetDetail = `Monthly fee ₹${monthlyFee} exceeds ₹${prefs.budgetMax}.`;
    warnings.push(`Exceeds your budget (₹${monthlyFee}/mo).`);
  }

  breakdown.push({
    key: 'budget',
    label: 'Budget',
    weight: 25,
    earned: budgetScore,
    status: budgetStatus,
    detail: budgetDetail,
  });

  // 3. Distance Compatibility (15%)
  let distanceScore = 0;
  let isWithinDistance: boolean | null = null;
  let distanceStatus: CriterionBreakdown['status'] = 'unavailable';
  let distanceDetail = 'Location coordinates unavailable.';

  const effectiveMaxDist = prefs.walkingDistanceOnly
    ? Math.min(prefs.maxDistanceKm || 1.5, 1.5)
    : prefs.maxDistanceKm || 2.0;

  if (distanceKm === null) {
    unavailableFields.push('Distance');
  } else if (distanceKm <= effectiveMaxDist) {
    const closenessRatio = Math.max(0, 1 - distanceKm / (effectiveMaxDist + 0.01));
    distanceScore = Math.round((12 + closenessRatio * 3) * 10) / 10;
    isWithinDistance = true;
    distanceStatus = 'matched';
    distanceDetail = `${distanceKm.toFixed(2)} km from campus (within ${effectiveMaxDist.toFixed(1)} km).`;
    reasons.push('Within your selected distance.');
  } else if (distanceKm <= effectiveMaxDist * 1.5) {
    distanceScore = 6;
    isWithinDistance = false;
    distanceStatus = 'partial';
    distanceDetail = `${distanceKm.toFixed(2)} km from campus (slightly beyond ${effectiveMaxDist.toFixed(1)} km).`;
    warnings.push(`Located ${distanceKm.toFixed(2)} km away (above your ${effectiveMaxDist.toFixed(1)} km limit).`);
  } else {
    distanceScore = 0;
    isWithinDistance = false;
    distanceStatus = 'mismatch';
    distanceDetail = `${distanceKm.toFixed(2)} km from campus (exceeds ${effectiveMaxDist.toFixed(1)} km).`;
    warnings.push(`Farther than your ${effectiveMaxDist.toFixed(1)} km preference (${distanceKm.toFixed(2)} km).`);
  }

  breakdown.push({
    key: 'distance',
    label: 'Distance',
    weight: 15,
    earned: distanceScore,
    status: distanceStatus,
    detail: distanceDetail,
  });

  // 4. Cuisine Preference (10%)
  let cuisineScore = 0;
  let cuisineStatus: CriterionBreakdown['status'] = 'unavailable';
  let cuisineDetail = 'Cuisine details not listed yet.';

  const messCuisines = [
    mess.cuisine || '',
    ...(Array.isArray(mess.cuisine_types) ? mess.cuisine_types : []),
  ]
    .map((c) => c.trim())
    .filter(Boolean);

  if (messCuisines.length === 0) {
    unavailableFields.push('Cuisine');
  } else if (!prefs.cuisines || prefs.cuisines.length === 0) {
    cuisineScore = 5;
    cuisineStatus = 'partial';
    cuisineDetail = `Serves ${messCuisines.join(', ')}.`;
  } else {
    const messCuisineLower = messCuisines.join(' ').toLowerCase();
    const matchedCuisines = prefs.cuisines.filter((c) => {
      const target = c.toLowerCase();
      return messCuisineLower.includes(target) || target.includes(messCuisineLower);
    });

    if (matchedCuisines.length > 0) {
      cuisineScore = 10;
      cuisineStatus = 'matched';
      cuisineDetail = `Serves preferred cuisine: ${messCuisines.join(', ')}.`;
      reasons.push(`Preferred cuisine available (${matchedCuisines.join(', ')}).`);
    } else {
      cuisineScore = 2;
      cuisineStatus = 'mismatch';
      cuisineDetail = `Serves ${messCuisines.join(', ')} (not in your selected cuisines).`;
    }
  }

  breakdown.push({
    key: 'cuisine',
    label: 'Cuisine',
    weight: 10,
    earned: cuisineScore,
    status: cuisineStatus,
    detail: cuisineDetail,
  });

  // 5. Mess Rating (10%)
  let ratingScore = 0;
  let ratingStatus: CriterionBreakdown['status'] = 'unavailable';
  let ratingDetail = 'Rating not available yet.';
  const rawRating = mess.public_rating ?? mess.rating ?? null;

  if (typeof rawRating !== 'number' || Number.isNaN(rawRating) || rawRating <= 0) {
    unavailableFields.push('Rating');
  } else {
    const clamped = Math.min(5, Math.max(0, rawRating));
    if (prefs.minRating > 0 && clamped < prefs.minRating) {
      ratingScore = Math.round(((clamped / 5) * 5) * 10) / 10;
      ratingStatus = 'partial';
      ratingDetail = `Rated ${clamped.toFixed(1)}/5 (below your ${prefs.minRating}+ preference).`;
    } else {
      ratingScore = Math.round(((clamped / 5) * 10) * 10) / 10;
      ratingStatus = 'matched';
      ratingDetail = `Rated ${clamped.toFixed(1)} / 5.0 by campus diners.`;
      if (clamped >= 4.0) {
        reasons.push(`Rated ${clamped.toFixed(1)}/5${prefs.minRating ? ' (meets rating preference)' : ''}.`);
      }
    }
  }

  breakdown.push({
    key: 'rating',
    label: 'Rating',
    weight: 10,
    earned: ratingScore,
    status: ratingStatus,
    detail: ratingDetail,
  });

  // 6. Spice Preference (5%)
  let spiceScore = 0;
  let spiceStatus: CriterionBreakdown['status'] = 'unavailable';
  let spiceDetail = 'Spice level not available yet.';
  const messSpice = normalizeSpice(mess.spice_level);

  if (!messSpice) {
    unavailableFields.push('Spice level');
  } else if (messSpice === prefs.spiceTolerance) {
    spiceScore = 5;
    spiceStatus = 'matched';
    spiceDetail = `Spice level (${mess.spice_level}) matches your preference.`;
    reasons.push(`Matches your ${prefs.spiceTolerance} spice preference.`);
  } else if (
    (messSpice === 'medium' && (prefs.spiceTolerance === 'mild' || prefs.spiceTolerance === 'spicy')) ||
    prefs.spiceTolerance === 'medium'
  ) {
    spiceScore = 2.5;
    spiceStatus = 'partial';
    spiceDetail = `Spice level (${mess.spice_level}) is close to your ${prefs.spiceTolerance} preference.`;
  } else {
    spiceScore = 0;
    spiceStatus = 'mismatch';
    spiceDetail = `Spice level (${mess.spice_level}) differs from your ${prefs.spiceTolerance} preference.`;
  }

  breakdown.push({
    key: 'spice',
    label: 'Spice',
    weight: 5,
    earned: spiceScore,
    status: spiceStatus,
    detail: spiceDetail,
  });

  // 7. Hygiene (5%)
  let hygieneScore = 0;
  let hygieneStatus: CriterionBreakdown['status'] = 'unavailable';
  let hygieneDetail = 'Hygiene score not available yet.';
  const rawHygiene = mess.hygiene_score;

  if (typeof rawHygiene !== 'number' || Number.isNaN(rawHygiene) || rawHygiene <= 0) {
    unavailableFields.push('Hygiene score');
  } else {
    const outOfTen = rawHygiene > 10 ? rawHygiene / 10 : rawHygiene;
    const ratio = Math.min(1, Math.max(0, outOfTen / 10));
    if (prefs.hygienePreference === 'high' && outOfTen < 8.5) {
      hygieneScore = Math.round(ratio * 2.5 * 10) / 10;
      hygieneStatus = 'partial';
      hygieneDetail = `Hygiene score ${outOfTen.toFixed(1)}/10 (below High 8.5+ threshold).`;
    } else {
      hygieneScore = Math.round(ratio * 5 * 10) / 10;
      hygieneStatus = 'matched';
      hygieneDetail = `Verified hygiene score: ${outOfTen.toFixed(1)}/10.`;
      reasons.push(`Verified hygiene score (${outOfTen.toFixed(1)}/10).`);
    }
  }

  breakdown.push({
    key: 'hygiene',
    label: 'Hygiene',
    weight: 5,
    earned: hygieneScore,
    status: hygieneStatus,
    detail: hygieneDetail,
  });

  const totalScore = Math.round(
    dietScore + budgetScore + distanceScore + cuisineScore + ratingScore + spiceScore + hygieneScore
  );

  return {
    mess,
    matchScore: Math.min(100, Math.max(0, totalScore)),
    dietType,
    distanceKm,
    reasons,
    warnings,
    unavailableFields,
    breakdown,
    isDietCompatible,
    isWithinBudget,
    isWithinDistance,
  };
}

/**
 * Ranks active messes from highest to lowest preference-matching score.
 */
export function rankMessesForStudent(
  messes: Mess[],
  prefs: NormalizedPreferences,
  referenceLocation?: Pick<ReferenceLocation, 'latitude' | 'longitude'> | null
): ScoredMessRecommendation[] {
  return messes
    .filter((mess) => isMessActive(mess))
    .map((mess) => scoreMessForStudent(mess, prefs, referenceLocation))
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      const rA = a.mess.public_rating ?? a.mess.rating ?? 0;
      const rB = b.mess.public_rating ?? b.mess.rating ?? 0;
      if (rB !== rA) return rB - rA;
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return a.mess.name.localeCompare(b.mess.name);
    });
}
