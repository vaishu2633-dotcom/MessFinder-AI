// Centralized high-quality Indian food visual placeholders for MessFinder AI.
// Note: These are representative meal placeholders and never presented as actual photos of the premises.

export const INDIAN_FOOD_PLACEHOLDERS = [
  'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80', // Traditional vegetarian thali
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80', // Roti & paneer curry meal
  'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80', // Homestyle Indian curry & rice
  'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80', // South Indian breakfast & tiffin
  'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80', // Dal tadka & wholesome bowl
  'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80', // Fresh chapatis & sabzi meal
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80', // Wholesome dining platter
];

export const DEFAULT_FOOD_FALLBACK =
  'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80';

/**
 * Deterministically returns a relevant Indian food placeholder image
 * based on the mess identifier or index.
 */
export function getMessPlaceholderImage(identifier?: string | number): string {
  if (!identifier) {
    return DEFAULT_FOOD_FALLBACK;
  }

  let hash = 0;
  const str = String(identifier);
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }

  const index = Math.abs(hash) % INDIAN_FOOD_PLACEHOLDERS.length;
  return INDIAN_FOOD_PLACEHOLDERS[index];
}
