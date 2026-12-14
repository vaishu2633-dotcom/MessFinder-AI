import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sliders,
  Utensils,
  Wallet,
  Flame,
  MapPin,
  Bookmark,
  Star,
  AlertCircle,
  Loader2,
  ShieldCheck,
  MessageSquare,
  ArrowRight
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { fetchMesses } from '../../services/databaseService';
import {
  loadStudentPreferences,
  loadSavedMessIds,
  loadStudentActivity,
  type StudentReviewWithMess,
} from '../../services/preferencesService';
import {
  formatPreferenceDietLabel,
  type NormalizedPreferences,
} from '../../utils/recommendationEngine';
import type { Mess, Feedback } from '../../types/database';

export const LearnedPreferencesPage: React.FC = () => {
  const { user } = useAuth();

  const [preferences, setPreferences] = useState<NormalizedPreferences | null>(null);
  const [hasSavedPrefs, setHasSavedPrefs] = useState(false);
  const [savedMesses, setSavedMesses] = useState<Mess[]>([]);
  const [reviews, setReviews] = useState<StudentReviewWithMess[]>([]);
  const [feedbackEntries, setFeedbackEntries] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadAllRealData() {
      setIsLoading(true);
      const [prefResult, messesResult, savedIds] = await Promise.all([
        loadStudentPreferences(user?.id),
        fetchMesses(),
        loadSavedMessIds(user?.id),
      ]);

      if (!isMounted) return;

      const allMesses = messesResult.data || [];
      setPreferences(prefResult.preferences);
      setHasSavedPrefs(prefResult.hasSavedPreferences);
      setSavedMesses(allMesses.filter((m) => savedIds.includes(m.id)));

      const activity = await loadStudentActivity(user?.id, allMesses);
      if (!isMounted) return;

      setReviews(activity.reviews);
      setFeedbackEntries(activity.feedbackEntries);
      setIsLoading(false);
    }

    loadAllRealData();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const totalRealInteractions = savedMesses.length + reviews.length + feedbackEntries.length;

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="My Dining Preferences"
        description="Real summary of your saved dining preferences, bookmarked messes, and reviews recorded in the database."
        badge={<Badge variant="blue" size="sm" dot>Database Profile</Badge>}
        actions={
          <Link to="/preferences/intake">
            <Button size="sm" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
              Edit Preferences
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <Card className="p-16 text-center space-y-3 border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500">Loading your preferences and dining activity...</p>
        </Card>
      ) : (
        <>
          {/* Real Activity Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 border-slate-200">
              <span className="text-xs font-medium text-slate-500 block">Saved / Favourite Messes</span>
              <p className="text-3xl font-extrabold text-blue-600 mt-2">{savedMesses.length}</p>
              <span className="text-[11px] text-slate-400 mt-1 block">Bookmarked in your account</span>
            </Card>

            <Card className="p-5 border-slate-200">
              <span className="text-xs font-medium text-slate-500 block">Reviews Given</span>
              <p className="text-3xl font-extrabold text-slate-900 mt-2">{reviews.length}</p>
              <span className="text-[11px] text-slate-400 mt-1 block">Submitted mess ratings & notes</span>
            </Card>

            <Card className="p-5 border-slate-200">
              <span className="text-xs font-medium text-slate-500 block">Recorded Interactions</span>
              <p className="text-3xl font-extrabold text-slate-900 mt-2">{totalRealInteractions}</p>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Bookmarks, reviews & feedback entries
              </span>
            </Card>
          </div>

          {/* Saved Preferences Summary Card */}
          <Card className="border-slate-200 shadow-subtle">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Saved Food & Budget Preferences</CardTitle>
                <CardDescription>
                  Used directly to compute personalized weighted mess recommendation scores.
                </CardDescription>
              </div>
              <Link to="/preferences/intake">
                <Button size="sm" variant="outline" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
                  Edit Preferences
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {!hasSavedPrefs || !preferences ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-3">
                  <AlertCircle className="h-8 w-8 text-blue-600 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900">No Saved Preferences Yet</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    You have not saved your dietary, budget, or cuisine preferences yet. Set them once to get accurate personalized rankings.
                  </p>
                  <Link to="/preferences/intake" className="inline-block pt-1">
                    <Button size="sm">Set Your Preferences</Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <Utensils className="h-3.5 w-3.5 text-blue-600" />
                      Dietary Preference
                    </span>
                    <p className="font-bold text-slate-900 text-sm">
                      {formatPreferenceDietLabel(preferences.diet)}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-blue-600" />
                      Monthly Budget
                    </span>
                    <p className="font-bold text-slate-900 text-sm">
                      ₹{preferences.minBudget.toLocaleString('en-IN')} – ₹{preferences.budgetMax.toLocaleString('en-IN')} / month
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5 text-amber-500" />
                      Spice Preference
                    </span>
                    <p className="font-bold text-slate-900 text-sm capitalize">
                      {preferences.spiceTolerance}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      Max Distance
                    </span>
                    <p className="font-bold text-slate-900 text-sm">
                      {preferences.maxDistanceKm.toFixed(1)} km{' '}
                      {preferences.walkingDistanceOnly ? '(Walking)' : ''}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Hygiene & Rating Threshold
                    </span>
                    <p className="font-bold text-slate-900 text-sm capitalize">
                      Hygiene: {preferences.hygienePreference} • Rating:{' '}
                      {preferences.minRating > 0 ? `${preferences.minRating}+ ★` : 'Any'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold block">Preferred Cuisines</span>
                    <p className="font-bold text-slate-900 text-sm">
                      {preferences.cuisines.length > 0 ? preferences.cuisines.join(', ') : 'No preference selected'}
                    </p>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-slate-400 font-semibold block">Food Allergies & Restrictions</span>
                    <p className="font-semibold text-slate-800">
                      {preferences.allergies.length > 0 ? preferences.allergies.join(', ') : 'None specified'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Saved Messes Section */}
          <Card className="border-slate-200 shadow-subtle">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-blue-600" />
                  Saved Messes
                </CardTitle>
                <CardDescription>Campus dining halls you have bookmarked.</CardDescription>
              </div>
              <Link to="/saved" className="text-xs font-semibold text-blue-600 hover:underline">
                Manage Saved →
              </Link>
            </CardHeader>
            <CardContent>
              {savedMesses.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-100 text-center space-y-2 text-xs text-slate-500">
                  <p>You have not bookmarked any messes yet.</p>
                  <Link to="/explore" className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline">
                    Explore campus messes <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedMesses.map((mess) => (
                    <Link
                      key={mess.id}
                      to={`/messes/${mess.id}`}
                      className="p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200/80 flex items-center justify-between transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-900 text-xs truncate">{mess.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{mess.address || 'Akurdi, Pune'}</p>
                      </div>
                      {(mess.public_rating || mess.rating) && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200 shrink-0">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {(mess.public_rating || mess.rating)?.toFixed(1)}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Real Reviews Submitted by Student */}
          <Card className="border-slate-200 shadow-subtle">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  Your Submitted Reviews & Ratings
                </CardTitle>
                <CardDescription>Verified reviews you have posted for campus messes.</CardDescription>
              </div>
              <Link to="/feedback" className="text-xs font-semibold text-blue-600 hover:underline">
                Write a Review →
              </Link>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-100 text-center space-y-2 text-xs text-slate-500">
                  <p>You have not submitted any mess reviews yet.</p>
                  <Link to="/feedback" className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline">
                    Share feedback on a mess <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{rev.messName}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {(rev.overall_rating || rev.rating || 0).toFixed(1)} / 5
                        </span>
                      </div>
                      {rev.comment && <p className="text-slate-600 leading-relaxed">{rev.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
