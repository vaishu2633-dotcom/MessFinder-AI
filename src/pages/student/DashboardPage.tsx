import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Star,
  MapPin,
  Bookmark,
  ArrowRight,
  ShieldCheck,
  Sliders,
  Sparkles,
  Phone,
  Bot,
  Loader2
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses, fetchPrimaryReferenceLocation } from '../../services/databaseService';
import { loadStudentPreferences, loadSavedMessIds } from '../../services/preferencesService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import { useAuth } from '../../hooks/useAuth';
import {
  rankMessesForStudent,
  formatDietTypeLabel,
  formatPreferenceDietLabel,
  type ScoredMessRecommendation,
  type NormalizedPreferences,
} from '../../utils/recommendationEngine';

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [topRecs, setTopRecs] = useState<ScoredMessRecommendation[]>([]);
  const [totalActiveMesses, setTotalActiveMesses] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [preferences, setPreferences] = useState<NormalizedPreferences | null>(null);
  const [hasSavedPrefs, setHasSavedPrefs] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);
      const [messRes, refRes, prefRes, savedIds] = await Promise.all([
        fetchMesses(),
        fetchPrimaryReferenceLocation(),
        loadStudentPreferences(user?.id),
        loadSavedMessIds(user?.id),
      ]);

      if (!isMounted) return;

      const allMesses = messRes.data || [];
      const ranked = rankMessesForStudent(allMesses, prefRes.preferences, refRes.data);

      setTotalActiveMesses(ranked.length);
      setTopRecs(ranked.slice(0, 3));
      setPreferences(prefRes.preferences);
      setHasSavedPrefs(prefRes.hasSavedPreferences);
      setSavedCount(savedIds.length);
      setIsLoading(false);
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const firstName =
    profile?.full_name?.split(' ')[0] ||
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
    'Student';

  return (
    <div className="w-full space-y-6 pb-8">
      {/* Welcome Header Banner */}
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Find your best campus mess using real dining records, weighted recommendations, and your saved preferences."
        badge={<Badge variant="blue" size="sm" dot>Student Dining Hub</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/assistant">
              <Button size="sm" variant="secondary" leftIcon={<Bot className="h-3.5 w-3.5" />}>
                Ask AI Assistant
              </Button>
            </Link>
            <Link to="/preferences/intake">
              <Button size="sm" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
                Your Preferences
              </Button>
            </Link>
          </div>
        }
      />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
        <Card className="p-5 sm:p-6 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm font-medium">
            <span>Active Campus Messes</span>
            <ShieldCheck className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2.5">
            {isLoading ? '—' : totalActiveMesses}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">Akurdi &amp; Nigdi Campus Area</span>
        </Card>

        <Card className="p-5 sm:p-6 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm font-medium">
            <span>Top Match Score</span>
            <Sparkles className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-blue-600 mt-2.5">
            {isLoading ? '—' : topRecs[0] ? `${topRecs[0].matchScore}%` : '—'}
          </p>
          <span className="text-xs text-emerald-600 font-medium mt-1 block truncate">
            {topRecs[0] ? topRecs[0].mess.name : 'Weighted personalized score'}
          </span>
        </Card>

        <Card className="p-5 sm:p-6 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm font-medium">
            <span>Saved Messes</span>
            <Bookmark className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2.5">{savedCount}</p>
          <Link to="/saved" className="text-xs text-blue-600 font-medium hover:underline mt-1 block">
            View favourites →
          </Link>
        </Card>

        <Card className="p-5 sm:p-6 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm font-medium">
            <span>Reference College</span>
            <MapPin className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-2.5 truncate">D. Y. Patil Akurdi</p>
          <span className="text-xs text-slate-400 mt-1 block">Campus center point</span>
        </Card>
      </div>

      {/* Preference Summary Strip */}
      <Card className="p-5 sm:p-6 border-slate-200 bg-gradient-to-r from-white via-blue-50/40 to-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {hasSavedPrefs ? 'Your Active Preference Summary' : 'Configure Your Preferences for Better Matches'}
              </h2>
            </div>
            {preferences && (
              <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-medium">
                  Diet: <strong className="text-slate-900">{formatPreferenceDietLabel(preferences.diet)}</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-medium">
                  Budget: <strong className="text-slate-900">₹{preferences.minBudget} – ₹{preferences.budgetMax}/mo</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-medium">
                  Max Distance: <strong className="text-slate-900">{preferences.maxDistanceKm} km</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-medium capitalize">
                  Spice: <strong className="text-slate-900">{preferences.spiceTolerance}</strong>
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/preferences/learned">
              <Button size="sm" variant="ghost">
                My Summary
              </Button>
            </Link>
            <Link to="/preferences/intake">
              <Button size="sm" variant="outline">
                {hasSavedPrefs ? 'Edit Preferences' : 'Set Preferences'}
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Top Personalized Recommendations */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recommended for You</h2>
            <p className="text-xs text-slate-500">Top personalized matches scored by diet, distance, cuisine, and ratings</p>
          </div>
          <Link to="/recommendations" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View all rankings <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {isLoading ? (
          <Card className="p-12 text-center border-slate-200">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
            <p className="text-xs text-slate-500 mt-2">Ranking active campus messes...</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
            {topRecs.map(({ mess, matchScore, dietType, distanceKm, reasons }) => {
              const placeholderImg = getMessPlaceholderImage(mess.id);
              const rating = mess.public_rating ?? mess.rating;
              const isPureVeg = dietType === 'veg';

              return (
                <div
                  key={mess.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 sm:h-52 xl:h-56 w-full bg-slate-100 overflow-hidden">
                      <img
                        src={placeholderImg}
                        alt="Representative food visual"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />

                      <div className="absolute top-3 left-3 flex gap-1.5">
                        {dietType !== 'unknown' && (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                              isPureVeg
                                ? 'bg-emerald-600 text-white'
                                : dietType === 'non_veg'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-white'
                            }`}
                          >
                            {formatDietTypeLabel(dietType)}
                          </span>
                        )}
                      </div>

                      <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-lg bg-blue-600 text-white text-[11px] font-extrabold shadow-xs">
                        {matchScore}% Match
                      </div>

                      {rating ? (
                        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg text-xs font-bold text-slate-900 flex items-center gap-1 shadow-xs">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          <span>{rating.toFixed(1)}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="p-5 sm:p-6 space-y-2.5">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-1">
                        {mess.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 flex items-start gap-1.5 line-clamp-2">
                        <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>
                          {distanceKm !== null ? `${distanceKm.toFixed(2)} km • ` : ''}
                          {mess.address || 'Akurdi, Pune'}
                        </span>
                      </p>

                      {reasons[0] && (
                        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-3 py-1.5 rounded-lg">
                          {reasons[0]}
                        </p>
                      )}

                      {mess.phone && (
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-600 pt-1">
                          <Phone className="h-3.5 w-3.5 text-blue-600" />
                          <span className="font-mono text-xs">{mess.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 pt-0">
                    <Link to={`/messes/${mess.id}`} className="block">
                      <Button variant="outline" size="md" className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 pt-2">
        <Link
          to="/assistant"
          className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-md hover:shadow-lg transition-all group"
        >
          <div className="h-12 w-12 rounded-2xl bg-white/15 text-white flex items-center justify-center mb-4">
            <Bot className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-white">AI Dining Assistant</h3>
          <p className="text-xs sm:text-sm text-blue-100 mt-1.5">Ask Gemini about messes matching your diet &amp; budget.</p>
        </Link>

        <Link
          to="/explore"
          className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Compass className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Explore All Messes</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5">Browse and filter verified campus dining options.</p>
        </Link>

        <Link
          to="/saved"
          className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Bookmark className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Favourite Messes ({savedCount})</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5">Quick access to your bookmarked dining halls.</p>
        </Link>

        <Link
          to="/map"
          className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <MapPin className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Campus Map</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5">View mess locations relative to DYPCOE campus.</p>
        </Link>
      </div>
    </div>
  );
};
