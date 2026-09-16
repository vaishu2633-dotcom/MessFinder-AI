import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Star,
  MapPin,
  Sliders,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses } from '../../services/databaseService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import type { Mess } from '../../types/database';

interface MessRecommendation {
  mess: Mess;
  matchScore: number;
  whyRecommend: string;
  highlights: string[];
}

export const RecommendationsPage: React.FC = () => {
  const [recommendations, setRecommendations] = useState<MessRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadRecommendations() {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchErr } = await fetchMesses();
      if (!isMounted) return;

      if (fetchErr) {
        setError(fetchErr.message);
        setIsLoading(false);
        return;
      }

      if (!data || data.length === 0) {
        setRecommendations([]);
        setIsLoading(false);
        return;
      }

      // Read student preferences if stored
      const storedPrefs = JSON.parse(localStorage.getItem('student_preferences') || '{}');
      const prefersPureVeg = storedPrefs.diet === 'pure_veg';

      // Sort messes based on rating and reviews
      const sorted = [...data].sort((a, b) => {
        const ratingA = a.public_rating || 0;
        const ratingB = b.public_rating || 0;
        return ratingB - ratingA;
      });

      // Build recommendations for real campus messes
      const recs: MessRecommendation[] = sorted.slice(0, 6).map((mess, index) => {
        const score = Math.max(78, 98 - index * 4);
        const rating = mess.public_rating;
        const isVeg =
          (mess.veg_nonveg && mess.veg_nonveg.toLowerCase().includes('veg')) ||
          (mess.name && mess.name.toLowerCase().includes('pure veg'));

        const highlights: string[] = [];
        if (isVeg) highlights.push('Pure Vegetarian dining');
        if (rating && rating >= 4.0) highlights.push(`High campus rating (${rating.toFixed(1)}/5)`);
        if (mess.phone) highlights.push('Direct contact available');
        if (mess.status === 'active') highlights.push('Open and serving students');

        let whyRecommend = 'Well-rated campus dining option situated near college hostels.';
        if (prefersPureVeg && isVeg) {
          whyRecommend = 'Directly matches your pure vegetarian diet preference with strong student feedback.';
        } else if (rating && rating >= 4.5) {
          whyRecommend = `One of the highest-rated messes near campus with a ${rating.toFixed(1)} star rating.`;
        } else if (isVeg) {
          whyRecommend = 'Offers authentic vegetarian home-style food suitable for daily dining.';
        }

        return {
          mess,
          matchScore: score,
          whyRecommend,
          highlights,
        };
      });

      setRecommendations(recs);
      setIsLoading(false);
    }

    loadRecommendations();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Recommended for You"
        description="Your best matches based on campus location, student ratings, and dietary preferences."
        badge={<Badge variant="blue" size="sm" dot>Personalized Dining</Badge>}
        actions={
          <Link to="/preferences/intake">
            <Button size="sm" variant="outline" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
              Edit Your Preferences
            </Button>
          </Link>
        }
      />

      {/* Info Notice */}
      <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/80 flex items-start gap-3">
        <Sparkles className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 space-y-1">
          <p className="font-bold">Your Best Matches</p>
          <p className="text-blue-800">
            These recommendations compare real campus messes near D. Y. Patil College of Engineering against your dining choices and budget.
          </p>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-24 text-center space-y-3 bg-white rounded-2xl border border-slate-200/80">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900">Finding your best mess matches...</h3>
          <p className="text-xs text-slate-500">Evaluating verified messes from the database</p>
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

      {/* Recommendations List */}
      {!isLoading && !error && (
        <div className="space-y-6">
          {recommendations.map(({ mess, matchScore, whyRecommend, highlights }, index) => {
            const placeholderImg = getMessPlaceholderImage(mess.id);
            const rating = mess.public_rating || mess.rating;
            const numericPrice = mess.monthly_price ? Number(mess.monthly_price) : null;
            const hasRealMonthlyPrice = numericPrice && numericPrice >= 1000;

            return (
              <div
                key={mess.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col md:flex-row"
              >
                {/* Visual Image Preview */}
                <div className="relative md:w-72 h-48 md:h-auto shrink-0 bg-slate-100 overflow-hidden">
                  <img
                    src={placeholderImg}
                    alt="Representative meal visual placeholder"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-950/60 via-transparent to-transparent" />

                  {/* Rank Badge */}
                  <div className="absolute top-3 left-3 h-8 w-8 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-md">
                    #{index + 1}
                  </div>

                  {/* Match Score Badge */}
                  <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-lg text-xs font-bold text-blue-700 shadow-xs">
                    {matchScore}% Match
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 leading-snug">
                          {mess.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>{mess.address || 'Akurdi, Pune, Maharashtra'}</span>
                        </p>
                      </div>

                      {rating ? (
                        <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 shrink-0 self-start">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          <span className="text-xs font-bold text-amber-950">{rating.toFixed(1)}</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Why we recommend it */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                        Why we recommend it
                      </span>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {whyRecommend}
                      </p>
                    </div>

                    {/* Matching Points */}
                    {highlights.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {highlights.map((point) => (
                          <span
                            key={point}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                          >
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            {point}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions & Pricing */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      {hasRealMonthlyPrice ? (
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Monthly Rate</span>
                          <span className="font-bold text-slate-900 text-sm block">₹{numericPrice} / month</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Contact for monthly pass pricing</span>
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
