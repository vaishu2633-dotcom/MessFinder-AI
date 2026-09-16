import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  Utensils,
  Wallet,
  MapPin,
  ArrowRight
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';

interface StoredPreferences {
  diet?: 'pure_veg' | 'vegetarian' | 'non_veg';
  budgetMax?: number;
  spiceTolerance?: 'mild' | 'medium' | 'spicy';
  maxDistanceKm?: number;
  cuisines?: string[];
  allergies?: string;
}

const getStoredPrefs = (): StoredPreferences => {
  try {
    const saved = localStorage.getItem('student_preferences');
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

export const PreferenceIntakePage: React.FC = () => {
  const navigate = useNavigate();
  const [initial] = useState<StoredPreferences>(getStoredPrefs);

  const [diet, setDiet] = useState<'pure_veg' | 'vegetarian' | 'non_veg'>(initial.diet || 'pure_veg');
  const [budgetMax, setBudgetMax] = useState(initial.budgetMax || 3500);
  const [spiceTolerance, setSpiceTolerance] = useState<'mild' | 'medium' | 'spicy'>(initial.spiceTolerance || 'medium');
  const [maxDistanceKm, setMaxDistanceKm] = useState(initial.maxDistanceKm || 1.0);
  const [cuisines, setCuisines] = useState<string[]>(initial.cuisines || ['North Indian', 'Maharashtrian']);
  const [allergies, setAllergies] = useState(initial.allergies || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const cuisineOptions = [
    'Maharashtrian',
    'North Indian',
    'South Indian',
    'Home-style Meals',
    'Thali Specials',
    'Pure Veg Dining',
  ];

  const toggleCuisine = (item: string) => {
    if (cuisines.includes(item)) {
      setCuisines(cuisines.filter((c) => c !== item));
    } else {
      setCuisines([...cuisines, item]);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const preferences = {
      diet,
      budgetMax,
      spiceTolerance,
      maxDistanceKm,
      cuisines,
      allergies,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem('student_preferences', JSON.stringify(preferences));

    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => {
        navigate('/recommendations');
      }, 800);
    }, 400);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <PageHeader
        title="Your Dining Preferences"
        description="Set your diet, budget, and walking distance to find messes that fit you best."
        badge={<Badge variant="blue" size="sm" dot>Preference Setup</Badge>}
      />

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Preferences saved! Loading your best matches...
        </div>
      )}

      <form onSubmit={handleSave}>
        <Card className="border-slate-200 shadow-subtle space-y-6 p-6 sm:p-8">
          {/* Diet Selection */}
          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Utensils className="h-4 w-4 text-blue-600" />
              1. Diet Preference
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'pure_veg', label: 'Pure Veg Only', desc: 'No eggs, strictly vegetarian kitchen' },
                { id: 'vegetarian', label: 'Vegetarian', desc: 'Vegetarian meals, standard dining' },
                { id: 'non_veg', label: 'Veg & Non-Veg', desc: 'Includes chicken/egg options' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setDiet(opt.id as any)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    diet === opt.id
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-xs ring-1 ring-blue-600'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-bold text-xs">{opt.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Budget Range */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Wallet className="h-4 w-4 text-blue-600" />
                2. Max Monthly Budget
              </label>
              <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg">
                ₹{budgetMax} / month
              </span>
            </div>
            <input
              type="range"
              min={2000}
              max={6000}
              step={200}
              value={budgetMax}
              onChange={(e) => setBudgetMax(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>₹2,000</span>
              <span>₹4,000</span>
              <span>₹6,000</span>
            </div>
          </div>

          {/* Spice Tolerance */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-500" />
              3. Spice Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'mild', label: 'Mild / Low Spice' },
                { id: 'medium', label: 'Medium' },
                { id: 'spicy', label: 'Authentic / Spicy' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setSpiceTolerance(opt.id as any)}
                  className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                    spiceTolerance === opt.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Walking Distance */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                4. Max Walking Distance from Campus
              </label>
              <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg">
                {maxDistanceKm} km
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={3.0}
              step={0.1}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <p className="text-[11px] text-slate-400">
              Calculated from D. Y. Patil College of Engineering, Akurdi
            </p>
          </div>

          {/* Cuisines */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="text-sm font-bold text-slate-900 block">
              5. Preferred Meal Styles
            </label>
            <div className="flex flex-wrap gap-2">
              {cuisineOptions.map((cuisine) => {
                const selected = cuisines.includes(cuisine);
                return (
                  <button
                    type="button"
                    key={cuisine}
                    onClick={() => toggleCuisine(cuisine)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      selected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cuisine}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dietary Restrictions / Allergies */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-sm font-bold text-slate-900 block">
              6. Dietary Restrictions or Notes (Optional)
            </label>
            <Input
              placeholder="e.g. No garlic/onion, dairy sensitive, etc."
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
            />
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <Button
              type="submit"
              size="lg"
              isLoading={isSaving}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Save & View Matches
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
};
