import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Star,
  RefreshCw,
  Phone,
  AlertCircle,
  Loader2,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { fetchMesses } from '../../services/databaseService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import { classifyMessDiet, isPureVegMess, formatDietTypeLabel } from '../../utils/recommendationEngine';
import type { Mess } from '../../types/database';

export const ExploreMessesPage: React.FC = () => {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'pure-veg' | 'top-rated' | 'verified'>('all');
  const [sortBy, setSortBy] = useState<'rating' | 'reviews' | 'name'>('rating');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMesses = async () => {
    setIsLoading(true);
    setError(null);

    const { data, error: fetchError } = await fetchMesses();

    if (fetchError) {
      setError(fetchError.message);
      setMesses([]);
    } else {
      setMesses(data || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    let isMounted = true;

    async function loadInitialMesses() {
      const { data, error: fetchError } = await fetchMesses();
      if (!isMounted) return;

      if (fetchError) {
        setError(fetchError.message);
        setMesses([]);
      } else {
        setMesses(data || []);
      }
      setIsLoading(false);
    }

    loadInitialMesses();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredMesses = messes
    .filter((mess) => {
      if (mess.status && mess.status.toLowerCase() !== 'active') return false;
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        (mess.name && mess.name.toLowerCase().includes(searchLower)) ||
        (mess.address && mess.address.toLowerCase().includes(searchLower)) ||
        (mess.cuisine && mess.cuisine.toLowerCase().includes(searchLower));

      if (!matchesSearch) return false;

      if (filterType === 'pure-veg') {
        return isPureVegMess(mess);
      }

      if (filterType === 'top-rated') {
        const rating = mess.public_rating || mess.rating || 0;
        return rating >= 4.5;
      }

      if (filterType === 'verified') {
        return mess.status === 'active' || mess.verification_status === 'verified';
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') {
        const rA = a.public_rating || a.rating || 0;
        const rB = b.public_rating || b.rating || 0;
        return rB - rA;
      }
      if (sortBy === 'reviews') {
        const countA = a.public_review_count || a.total_reviews || 0;
        const countB = b.public_review_count || b.total_reviews || 0;
        return countB - countA;
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

  return (
    <div className="w-full space-y-6">
      {/* Compact Blue Discovery Header */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 text-white px-6 py-5 sm:px-8 sm:py-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold text-blue-100">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {messes.length > 0 ? `${messes.length} Verified Campus Messes` : 'Connected to Campus Database'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Explore Campus Messes
            </h1>
            <p className="text-blue-100 text-sm sm:text-base max-w-3xl">
              Browse verified campus dining around Akurdi &amp; Nigdi, compare ratings, and contact mess owners directly.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0 text-sm bg-white/15 border border-white/20 rounded-xl px-4 py-2.5 text-blue-50 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Showing {filteredMesses.length} of {messes.length}</span>
          </div>
        </div>
      </div>

      {/* Compact Search & Filter Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="w-full lg:flex-1">
            <Input
              placeholder="Search by mess name, location, or cuisine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-slate-400" />}
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 flex-1 sm:flex-initial">
              {[
                { id: 'all', label: 'All Messes' },
                { id: 'pure-veg', label: 'Pure Veg' },
                { id: 'top-rated', label: 'Top Rated (4.5+)' },
                { id: 'verified', label: 'Verified' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id as any)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    filterType === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto sm:ml-0 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Sort messes"
              >
                <option value="rating">Sort: Highest Rating</option>
                <option value="reviews">Sort: Most Reviewed</option>
                <option value="name">Sort: Name (A-Z)</option>
              </select>

              <Button
                size="sm"
                variant="outline"
                onClick={loadMesses}
                isLoading={isLoading}
                title="Refresh database records"
                className="h-9 px-2.5"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-20 text-center space-y-3 bg-white rounded-2xl border border-slate-200/80">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900">Loading campus messes...</h3>
          <p className="text-xs text-slate-500">Querying real-time records from database</p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="p-8 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <AlertCircle className="h-9 w-9 text-rose-600 mx-auto" />
          <h3 className="text-base font-bold text-rose-900">Unable to Fetch Mess Records</h3>
          <p className="text-xs text-rose-700 max-w-md mx-auto">{error}</p>
          <Button size="sm" variant="danger" onClick={loadMesses} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Retry Connection
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredMesses.length === 0 && (
        <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 space-y-3">
          <Search className="h-9 w-9 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No Messes Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No campus dining locations matched your filter or search. Try clearing your query.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSearchTerm('');
              setFilterType('all');
            }}
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* Responsive Mess Cards Grid */}
      {!isLoading && !error && filteredMesses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-7">
          {filteredMesses.map((mess) => {
            const rating = mess.public_rating || mess.rating;
            const reviewCount = mess.public_review_count || mess.total_reviews;
            const dietType = classifyMessDiet(mess);
            const isPureVeg = dietType === 'veg';
            const dietBadgeLabel = formatDietTypeLabel(dietType);

            const numericPrice = mess.monthly_price ? Number(mess.monthly_price) : null;
            const hasRealMonthlyPrice = numericPrice && numericPrice >= 1000;
            const placeholderImg = getMessPlaceholderImage(mess.id);

            return (
              <div
                key={mess.id}
                className="group bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden h-full"
              >
                {/* Top Food Image & Body */}
                <div>
                  <div className="relative h-48 sm:h-52 xl:h-56 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={placeholderImg}
                      alt="Representative meal visual placeholder"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />

                    {/* Floating Badges */}
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                      {dietType !== 'unknown' && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                            isPureVeg
                              ? 'bg-emerald-600 text-white'
                              : dietType === 'non_veg'
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {dietBadgeLabel}
                        </span>
                      )}
                      {mess.status === 'active' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/95 text-slate-800 backdrop-blur-xs shadow-xs flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Open
                        </span>
                      )}
                    </div>

                    {/* Rating Pill */}
                    <div className="absolute bottom-2.5 right-2.5 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg shadow-xs flex items-center gap-1">
                      {rating ? (
                        <>
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          <span className="text-xs font-bold text-slate-900">{rating.toFixed(1)}</span>
                          {reviewCount ? (
                            <span className="text-[10px] text-slate-500">({reviewCount})</span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-500">New</span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 sm:p-6 space-y-2.5">
                    <h3
                      className="text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-1 group-hover:text-blue-600 transition-colors"
                      title={mess.name}
                    >
                      {mess.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-500 flex items-start gap-1.5 line-clamp-2 min-h-[2.25rem]">
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{mess.address || 'Akurdi, Pune, Maharashtra'}</span>
                    </p>

                    {mess.description ? (
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {mess.description}
                      </p>
                    ) : mess.cuisine ? (
                      <p className="text-xs sm:text-sm text-slate-600 font-medium truncate">
                        Cuisine: {mess.cuisine}
                      </p>
                    ) : null}

                    <div className="pt-2 border-t border-slate-100 text-xs sm:text-sm flex items-center justify-between">
                      {hasRealMonthlyPrice ? (
                        <span className="font-bold text-slate-900">₹{numericPrice}/mo</span>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Contact for meal plans</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1 flex items-center gap-2.5">
                  <Link to={`/messes/${mess.id}`} className="flex-1 min-w-0">
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full justify-center text-sm"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      View Details
                    </Button>
                  </Link>

                  {mess.phone && (
                    <a
                      href={`tel:${mess.phone}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-xl text-xs sm:text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/70 transition-colors shrink-0"
                      title={`Call ${mess.phone}`}
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Database Context Footer */}
      <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Single Source of Truth: Supabase Project <strong className="text-slate-700">MessFinder_AI</strong></span>
        </div>
        <span>Showing verified campus messes</span>
      </div>
    </div>
  );
};
