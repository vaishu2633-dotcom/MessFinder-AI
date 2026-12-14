import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Star,
  MapPin,
  Sliders,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Info,
  SearchX,
  RefreshCw
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses, fetchPrimaryReferenceLocation } from '../../services/databaseService';
import { loadStudentPreferences } from '../../services/preferencesService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import { useAuth } from '../../hooks/useAuth';
import {
  rankMessesForStudent,
  formatDietTypeLabel,
  formatPreferenceDietLabel,
  type NormalizedPreferences,
  type ScoredMessRecommendation,
} from '../../utils/recommendationEngine';

type FilterMode = 'all' | 'diet_match' | 'within_distance' | 'within_budget' | 'top_rated';
type SortMode = 'match_score' | 'rating' | 'distance' | 'price';

export const RecommendationsPage: React.FC = () => {
  const { user } = useAuth();

  const [ranked, setRanked] = useState<ScoredMessRecommendation[]>([]);
  const [preferences, setPreferences] = useState<NormalizedPreferences | null>(null);
  const [hasSavedPrefs, setHasSavedPrefs] = useState(false);
  const [collegeName, setCollegeName] = useState('D. Y. Patil College of Engineering, Akurdi');

  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('match_score');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecommendations = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [messRes, refRes, prefRes] = await Promise.all([
      fetchMesses(),
      fetchPrimaryReferenceLocation(),
      loadStudentPreferences(user?.id),
    ]);

    if (messRes.error) {
      setError(messRes.error.message);
      setIsLoading(false);
      return;
    }

    if (refRes.data?.name) {
      setCollegeName(refRes.data.name);
    }

    setPreferences(prefRes.preferences);
    setHasSavedPrefs(prefRes.hasSavedPreferences);

    const activeScored = rankMessesForStudent(
      messRes.data || [],
      prefRes.preferences,
      refRes.data
    );

    setRanked(activeScored);
    setIsLoading(false);
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchMesses(),
      fetchPrimaryReferenceLocation(),
      loadStudentPreferences(user?.id),
    ]).then(([messRes, refRes, prefRes]) => {
      if (!active) return;

      if (messRes.error) {
        setError(messRes.error.message);
        setIsLoading(false);
        return;
      }

      if (refRes.data?.name) {
        setCollegeName(refRes.data.name);
      }

      setPreferences(prefRes.preferences);
      setHasSavedPrefs(prefRes.hasSavedPreferences);
      setRanked(rankMessesForStudent(messRes.data || [], prefRes.preferences, refRes.data));
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const filteredAndSorted = useMemo(() => {
    const filtered = ranked.filter((item) => {
      if (filterMode === 'diet_match') return item.isDietCompatible;
      if (filterMode === 'within_distance') return item.isWithinDistance === true;
      if (filterMode === 'within_budget') return item.isWithinBudget === true;
      if (filterMode === 'top_rated') {
        const rating = item.mess.public_rating ?? item.mess.rating ?? 0;
        return rating >= 4.5;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'rating') {
        return (b.mess.public_rating ?? b.mess.rating ?? 0) - (a.mess.public_rating ?? a.mess.rating ?? 0);
      }
      if (sortMode === 'distance') {
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      }
      if (sortMode === 'price') {
        const pA = a.mess.monthly_price || Number.MAX_SAFE_INTEGER;
        const pB = b.mess.monthly_price || Number.MAX_SAFE_INTEGER;
        return pA - pB;
      }
      return b.matchScore - a.matchScore;
    });
  }, [ranked, filterMode, sortMode]);

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Recommended for You"
        description={`Showing ${filteredAndSorted.length} of ${ranked.length} active campus mess recommendations based on your preferences.`}
        badge={<Badge variant="blue" size="sm" dot>Preference-Match Ranking</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={loadRecommendations}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
            <Link to="/preferences/intake">
              <Button size="sm" variant="primary" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
                Edit Preferences
              </Button>
            </Link>
          </div>
        }
      />

      {/* Callout when student hasn't saved preferences yet */}
      {!isLoading && !hasSavedPrefs && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <Sliders className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Complete Your Preferences for Personalized Results</p>
              <p className="text-amber-800 mt-0.5">
                You have not saved your own dining preferences yet. Rankings below use default settings until you save your diet, budget, and distance choices.
              </p>
            </div>
          </div>
          <Link to="/preferences/intake" className="shrink-0">
            <Button size="sm">Set Preferences</Button>
          </Link>
        </div>
      )}

      {/* Preference Summary & Scoring Transparency Banner */}
      {preferences && (
        <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/80 border border-blue-200/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-950">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <span>
                {hasSavedPrefs ? 'Using Your Saved Preferences' : 'Default Preferences Preview'}
              </span>
            </div>
            <Link to="/preferences/intake" className="text-xs font-semibold text-blue-700 hover:underline">
              Customize Preferences →
            </Link>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-medium">
              Diet: <strong className="text-blue-700">{formatPreferenceDietLabel(preferences.diet)}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-medium">
              Budget: <strong className="text-blue-700">₹{preferences.minBudget} – ₹{preferences.budgetMax}/mo</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-medium">
              Distance: <strong className="text-blue-700">≤ {preferences.maxDistanceKm} km</strong> from {collegeName.split(',')[0]}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-medium">
              Spice: <strong className="text-blue-700 capitalize">{preferences.spiceTolerance}</strong>
            </span>
            {preferences.cuisines.length > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-medium">
                Cuisines: <strong className="text-blue-700">{preferences.cuisines.join(', ')}</strong>
              </span>
            )}
          </div>

          <p className="text-[11px] text-blue-800/90 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-blue-600 shrink-0" />
            <span>
              Preference-matching scores use fixed criteria weights (Diet 30%, Budget 25%, Distance 15%, Cuisine 10%, Rating 10%, Spice 5%, Hygiene 5%) and are not an ML prediction or satisfaction guarantee. Missing fields score 0 points.
            </span>
          </p>
        </div>
      )}

      {/* Filter & Sort Controls */}
      {!isLoading && !error && (
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all' as const, label: `All Active (${ranked.length})` },
              { id: 'diet_match' as const, label: 'Diet Compatible' },
              { id: 'within_distance' as const, label: 'Within Distance' },
              { id: 'within_budget' as const, label: 'Within Budget' },
              { id: 'top_rated' as const, label: '4.5+ Rated' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  filterMode === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            aria-label="Sort recommendations"
          >
            <option value="match_score">Sort: Highest Match Score</option>
            <option value="rating">Sort: Highest Rating</option>
            <option value="distance">Sort: Nearest to Campus</option>
            <option value="price">Sort: Lowest Monthly Fee</option>
          </select>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="py-24 text-center space-y-3 bg-white rounded-2xl border border-slate-200/80">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900">Calculating personalized match scores...</h3>
          <p className="text-xs text-slate-500">Comparing active campus messes against your preferences</p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto" />
          <h3 className="text-base font-bold text-rose-900">Unable to Load Recommendations</h3>
          <p className="text-xs text-rose-700">{error}</p>
        </div>
      )}

      {/* Empty State when no mess matches */}
      {!isLoading && !error && filteredAndSorted.length === 0 && (
        <div className="p-14 text-center rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <SearchX className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900">No Matching Messes Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No active campus messes met the selected filter criteria (for example, some messes have not listed monthly fees in the database yet).
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {filterMode !== 'all' && (
              <Button size="sm" variant="outline" onClick={() => setFilterMode('all')}>
                Show All Ranked Messes
              </Button>
            )}
            <Link to="/preferences/intake">
              <Button size="sm">Adjust Preferences</Button>
            </Link>
          </div>
        </div>
      )}

      {/* Ranked Mess Cards */}
      {!isLoading && !error && filteredAndSorted.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 lg:gap-7">
          {filteredAndSorted.map((rec, index) => {
            const { mess, matchScore, dietType, distanceKm, reasons, warnings, unavailableFields } = rec;
            const placeholderImg = getMessPlaceholderImage(mess.id);
            const rating = mess.public_rating ?? mess.rating;
            const reviewCount = mess.public_review_count ?? mess.total_reviews;
            const numericPrice = typeof mess.monthly_price === 'number' && mess.monthly_price >= 500
              ? mess.monthly_price
              : null;

            const scoreColorClass =
              matchScore >= 75
                ? 'bg-emerald-600 text-white'
                : matchScore >= 50
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-white';

            return (
              <div
                key={mess.id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col sm:flex-row h-full"
              >
                {/* Visual Image Preview */}
                <div className="relative sm:w-56 lg:w-64 h-52 sm:h-auto shrink-0 bg-slate-100 overflow-hidden">
                  <img
                    src={placeholderImg}
                    alt="Representative meal visual placeholder"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-950/70 via-transparent to-transparent" />

                  {/* Rank Badge */}
                  <div className="absolute top-3 left-3 h-8 px-2.5 rounded-xl bg-slate-900/90 text-white font-bold text-xs flex items-center justify-center shadow-md">
                    Rank #{index + 1}
                  </div>

                  {/* Genuine Personalized Match Score Badge */}
                  <div className={`absolute bottom-3 left-3 px-3 py-1 rounded-xl text-xs font-extrabold shadow-md ${scoreColorClass}`}>
                    {matchScore}% Match
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-900 leading-snug">
                            {mess.name}
                          </h3>
                          <Badge
                            variant={
                              dietType === 'veg'
                                ? 'green'
                                : dietType === 'non_veg'
                                ? 'red'
                                : dietType === 'both'
                                ? 'yellow'
                                : 'slate'
                            }
                            size="sm"
                          >
                            {formatDietTypeLabel(dietType)}
                          </Badge>
                        </div>

                        <p className="text-xs text-slate-500 flex items-start gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{mess.address || 'Akurdi, Pune, Maharashtra'}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-start">
                        {distanceKm !== null && (
                          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200/80">
                            {distanceKm.toFixed(2)} km away
                          </span>
                        )}
                        {rating ? (
                          <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                            <span className="text-xs font-bold text-amber-950">{rating.toFixed(1)}</span>
                            {reviewCount ? (
                              <span className="text-[10px] text-slate-500">({reviewCount})</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">
                            Rating unavailable
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Reasons Why Recommended */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide block">
                        Why recommended
                      </span>
                      {reasons.length > 0 ? (
                        <ul className="space-y-1 text-xs text-slate-700">
                          {reasons.map((r) => (
                            <li key={r} className="flex items-start gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">
                          Limited verified preference metadata available for this mess record.
                        </p>
                      )}

                      {warnings.length > 0 && (
                        <ul className="space-y-1 text-xs text-amber-800 pt-1 border-t border-slate-200/70">
                          {warnings.map((w) => (
                            <li key={w} className="flex items-start gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Missing Fields Transparency */}
                    {unavailableFields.length > 0 && (
                      <p className="text-[11px] text-slate-400">
                        Not yet listed in database: {unavailableFields.join(' • ')}
                      </p>
                    )}
                  </div>

                  {/* Footer Row */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Monthly Fee</span>
                        {numericPrice ? (
                          <span className="font-bold text-slate-900">₹{numericPrice} / month</span>
                        ) : (
                          <span className="text-slate-500">Not available yet</span>
                        )}
                      </div>
                      {mess.cuisine && (
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Cuisine</span>
                          <span className="font-semibold text-slate-800">{mess.cuisine}</span>
                        </div>
                      )}
                    </div>

                    <Link to={`/messes/${mess.id}`}>
                      <Button size="sm" variant="primary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
