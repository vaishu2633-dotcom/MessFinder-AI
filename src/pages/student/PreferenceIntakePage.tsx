import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  Utensils,
  Wallet,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Star,
  AlertCircle,
  Loader2,
  Plus,
  X,
  Save
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { loadStudentPreferences, saveStudentPreferences } from '../../services/preferencesService';
import {
  DEFAULT_PREFERENCES,
  formatPreferenceDietLabel,
  type DietPreference,
  type SpicePreference,
  type HygienePreference,
} from '../../utils/recommendationEngine';

const CUISINE_OPTIONS = [
  'Maharashtrian',
  'North Indian',
  'South Indian',
  'Chinese',
  'Home-style Meals',
  'Thali Specials',
  'Gujarati / Jain',
  'Punjabi',
];

const COMMON_ALLERGIES = [
  'Peanuts',
  'Dairy',
  'Gluten / Wheat',
  'No Onion / No Garlic',
  'Soy',
  'Eggs',
  'Shellfish',
];

const BUDGET_PRESETS = [2500, 3000, 3500, 4000, 5000];

export const PreferenceIntakePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [diet, setDiet] = useState<DietPreference>(DEFAULT_PREFERENCES.diet);
  const [minBudget, setMinBudget] = useState<number>(DEFAULT_PREFERENCES.minBudget);
  const [budgetMax, setBudgetMax] = useState<number>(DEFAULT_PREFERENCES.budgetMax);
  const [spiceTolerance, setSpiceTolerance] = useState<SpicePreference>(DEFAULT_PREFERENCES.spiceTolerance);
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(DEFAULT_PREFERENCES.maxDistanceKm);
  const [walkingDistanceOnly, setWalkingDistanceOnly] = useState<boolean>(DEFAULT_PREFERENCES.walkingDistanceOnly);
  const [cuisines, setCuisines] = useState<string[]>(DEFAULT_PREFERENCES.cuisines);
  const [allergies, setAllergies] = useState<string[]>(DEFAULT_PREFERENCES.allergies);
  const [customAllergy, setCustomAllergy] = useState('');
  const [hygienePreference, setHygienePreference] = useState<HygienePreference>(DEFAULT_PREFERENCES.hygienePreference);
  const [minRating, setMinRating] = useState<number>(DEFAULT_PREFERENCES.minRating);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [tableWarning, setTableWarning] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);
      const { preferences } = await loadStudentPreferences(user?.id);
      if (!isMounted) return;

      // Normalize legacy aliases to the 4 primary options cleanly
      const rawDiet = preferences.diet;
      const mappedDiet: DietPreference =
        rawDiet === 'pure_veg' || rawDiet === 'vegetarian'
          ? 'veg'
          : rawDiet === 'both'
          ? 'no_preference'
          : rawDiet;

      setDiet(mappedDiet);
      setMinBudget(preferences.minBudget);
      setBudgetMax(preferences.budgetMax);
      setSpiceTolerance(preferences.spiceTolerance);
      setMaxDistanceKm(preferences.maxDistanceKm);
      setWalkingDistanceOnly(preferences.walkingDistanceOnly);
      setCuisines(Array.isArray(preferences.cuisines) ? preferences.cuisines : DEFAULT_PREFERENCES.cuisines);
      setAllergies(Array.isArray(preferences.allergies) ? preferences.allergies : []);
      setHygienePreference(preferences.hygienePreference);
      setMinRating(preferences.minRating);
      setIsLoading(false);
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const toggleCuisine = (item: string) => {
    setCuisines((prev) => (prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]));
  };

  const toggleAllergy = (item: string) => {
    setAllergies((prev) => (prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]));
  };

  const handleAddCustomAllergy = () => {
    const trimmed = customAllergy.trim();
    if (!trimmed) return;
    if (!allergies.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setAllergies((prev) => [...prev, trimmed]);
    }
    setCustomAllergy('');
  };

  const persistPreferences = async (redirectAfterSave: boolean) => {
    setErrorMessage(null);
    setSaveMessage(null);
    setTableWarning(null);

    if (minBudget < 0) {
      setErrorMessage('Minimum budget cannot be negative.');
      return;
    }

    if (budgetMax < 1000) {
      setErrorMessage('Please enter a maximum monthly budget of at least ₹1,000.');
      return;
    }

    if (minBudget > budgetMax) {
      setErrorMessage('Minimum budget cannot exceed your maximum monthly budget.');
      return;
    }

    setIsSaving(true);
    const result = await saveStudentPreferences(user?.id, {
      diet,
      minBudget,
      budgetMax,
      cuisines,
      spiceTolerance,
      maxDistanceKm,
      walkingDistanceOnly,
      allergies,
      hygienePreference,
      minRating,
    });
    setIsSaving(false);

    if (!result.success) {
      setErrorMessage(result.error || 'Could not save preferences. Please try again.');
      return;
    }

    if (result.tableWarning) {
      setTableWarning(
        `Preferences saved to your account profile, but direct table write to student_preferences was blocked by database RLS (${result.tableWarning}).`
      );
    }

    setSaveMessage(
      result.savedToTable
        ? 'Preferences saved to your student account database!'
        : 'Preferences saved to your student account!'
    );

    if (redirectAfterSave) {
      setTimeout(() => {
        navigate('/recommendations');
      }, 650);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    persistPreferences(true);
  };

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Student Food & Dining Preferences"
        description="Customize your diet, budget, cuisine styles, allergies, and walking distance. Your preferences are saved to your account."
        badge={<Badge variant="blue" size="sm" dot>Synced to Profile</Badge>}
      />

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {saveMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {tableWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{tableWarning}</span>
        </div>
      )}

      {isLoading ? (
        <Card className="p-16 text-center space-y-3 border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Loading your saved dining preferences...</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSubmit} className="lg:col-span-8">
          <Card className="border-slate-200 shadow-subtle space-y-8 p-6 sm:p-8">
            {/* 1. Dietary Preference */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-blue-600" />
                  1. Dietary Preference
                </label>
                <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Weight: 30%
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    id: 'veg' as const,
                    label: 'Veg',
                    desc: 'Vegetarian dining options',
                  },
                  {
                    id: 'non_veg' as const,
                    label: 'Non-Veg',
                    desc: 'Includes chicken / egg meals',
                  },
                  {
                    id: 'vegan' as const,
                    label: 'Vegan',
                    desc: 'Plant-based vegetarian meals',
                  },
                  {
                    id: 'no_preference' as const,
                    label: 'No Preference',
                    desc: 'Open to any meal type',
                  },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setDiet(opt.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      diet === opt.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-xs ring-1 ring-blue-600'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-bold text-xs">{opt.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Monthly Budget */}
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-blue-600" />
                  2. Monthly Budget Range
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">
                    ₹{minBudget.toLocaleString('en-IN')} – ₹{budgetMax.toLocaleString('en-IN')} / month
                  </span>
                  <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                    Weight: 25%
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBudgetMax(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      budgetMax === preset
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Up to ₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-6 space-y-1">
                  <input
                    type="range"
                    min={1500}
                    max={7000}
                    step={100}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                    aria-label="Maximum Monthly Budget Slider"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>₹1,500</span>
                    <span>₹4,000</span>
                    <span>₹7,000</span>
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="Min Budget (₹)"
                    type="number"
                    min={0}
                    max={15000}
                    step={100}
                    value={minBudget}
                    onChange={(e) => setMinBudget(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="Max Budget (₹)"
                    type="number"
                    min={1000}
                    max={15000}
                    step={100}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              </div>
            </div>

            {/* 3. Cuisine Preferences */}
            <div className="space-y-3 pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-900 block">
                  3. Cuisine Preferences
                </label>
                <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Weight: 10%
                </span>
              </div>
              <p className="text-xs text-slate-500">Select one or more regional or home-style cuisines you enjoy.</p>
              <div className="flex flex-wrap gap-2">
                {CUISINE_OPTIONS.map((cuisine) => {
                  const selected = cuisines.includes(cuisine);
                  return (
                    <button
                      type="button"
                      key={cuisine}
                      onClick={() => toggleCuisine(cuisine)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cuisine}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Spice Preference */}
            <div className="space-y-3 pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-500" />
                  4. Spice Preference
                </label>
                <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Weight: 5%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'mild' as const, label: 'Mild', desc: 'Light masala, gentle flavor' },
                  { id: 'medium' as const, label: 'Medium', desc: 'Balanced everyday spice' },
                  { id: 'spicy' as const, label: 'Spicy', desc: 'Bold & traditional heat' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setSpiceTolerance(opt.id)}
                    className={`p-3.5 rounded-xl border text-center transition-all ${
                      spiceTolerance === opt.id
                        ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Distance Preference */}
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  5. Distance Preference from Campus
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg">
                    Within {maxDistanceKm.toFixed(1)} km (~{Math.round(maxDistanceKm * 12)} min walk)
                  </span>
                  <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                    Weight: 15%
                  </span>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  checked={walkingDistanceOnly}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setWalkingDistanceOnly(checked);
                    if (checked && maxDistanceKm > 1.5) setMaxDistanceKm(1.5);
                  }}
                  className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Prioritize walking distance from D. Y. Patil College of Engineering (≤ 1.5 km)</span>
              </label>

              <input
                type="range"
                min={0.3}
                max={5.0}
                step={0.1}
                value={maxDistanceKm}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxDistanceKm(val);
                  if (val > 1.5) setWalkingDistanceOnly(false);
                }}
                className="w-full accent-blue-600 cursor-pointer"
                aria-label="Maximum distance slider"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>0.3 km (Campus Gate)</span>
                <span>1.5 km (Walking)</span>
                <span>5.0 km (Akurdi / Nigdi)</span>
              </div>
            </div>

            {/* 6. Food Allergies */}
            <div className="space-y-3 pt-6 border-t border-slate-100">
              <label className="text-sm font-bold text-slate-900 block">
                6. Food Allergies & Restrictions (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGIES.map((item) => {
                  const active = allergies.includes(item);
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => toggleAllergy(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                        active
                          ? 'bg-rose-50 text-rose-700 border-rose-300 font-semibold'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 max-w-md pt-1">
                <Input
                  placeholder="Add custom allergy (e.g. Mustard, Sesame)"
                  value={customAllergy}
                  onChange={(e) => setCustomAllergy(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomAllergy();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={handleAddCustomAllergy} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Add
                </Button>
              </div>

              {allergies.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {allergies.map((a) => (
                    <span
                      key={a}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100/80 text-rose-800 text-xs font-medium"
                    >
                      {a}
                      <button
                        type="button"
                        onClick={() => toggleAllergy(a)}
                        className="hover:text-rose-950"
                        aria-label={`Remove ${a}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 7. Additional Preferences: Hygiene & Rating */}
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                7. Hygiene & Rating Preferences
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Hygiene Preference</span>
                    <span className="text-[11px] font-semibold text-blue-600">Weight: 5%</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'any' as const, label: 'Any' },
                      { id: 'good' as const, label: 'Good (7+)' },
                      { id: 'high' as const, label: 'Strict (8.5+)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setHygienePreference(opt.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          hygienePreference === opt.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      Minimum Mess Rating
                    </span>
                    <span className="text-[11px] font-semibold text-blue-600">Weight: 10%</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 3.5, 4.0, 4.5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setMinRating(r)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          minRating === r
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {r === 0 ? 'Any' : `${r}+ ★`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Actions */}
            <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full sm:w-auto"
                onClick={() => persistPreferences(false)}
                isLoading={isSaving}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Preferences
              </Button>
              <Button
                type="submit"
                size="md"
                className="w-full sm:w-auto"
                isLoading={isSaving}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Save &amp; View Matches
              </Button>
            </div>
          </Card>
        </form>

        {/* Right Live Preference & Weight Summary Sidebar */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <Card className="border-slate-200 shadow-subtle p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-900">Your Current Summary</h2>
              <p className="text-xs text-slate-500">Live preview of how your recommendations will be ranked.</p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Diet (30%)</span>
                <span className="font-semibold text-slate-900">{formatPreferenceDietLabel(diet)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Budget Range (25%)</span>
                <span className="font-semibold text-blue-700">
                  ₹{minBudget.toLocaleString('en-IN')} – ₹{budgetMax.toLocaleString('en-IN')} / mo
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Max Distance (15%)</span>
                <span className="font-semibold text-slate-900">{maxDistanceKm.toFixed(1)} km</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Cuisines (10%)</span>
                <span className="font-semibold text-slate-900 text-right max-w-[160px] truncate">
                  {cuisines.length > 0 ? cuisines.join(', ') : 'Any'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Min Rating (10%)</span>
                <span className="font-semibold text-slate-900">{minRating > 0 ? `${minRating}+ ★` : 'Any'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Spice (5%) &amp; Hygiene (5%)</span>
                <span className="font-semibold text-slate-900 capitalize">
                  {spiceTolerance} • {hygienePreference}
                </span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block mb-1">Allergies</span>
                <span className="font-medium text-slate-800">
                  {allergies.length > 0 ? allergies.join(', ') : 'None specified'}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-center"
                onClick={() => navigate('/preferences/learned')}
              >
                View My Dining Profile
              </Button>
            </div>
          </Card>
        </aside>
        </div>
      )}
    </div>
  );
};
