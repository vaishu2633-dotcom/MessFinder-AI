import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Star, MapPin, Trash2, Compass, ArrowRight, Loader2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses } from '../../services/databaseService';
import { loadSavedMessIds, toggleSavedMess } from '../../services/preferencesService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import { useAuth } from '../../hooks/useAuth';
import type { Mess } from '../../types/database';

export const SavedMessesPage: React.FC = () => {
  const { user } = useAuth();
  const [savedMesses, setSavedMesses] = useState<Mess[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadInitial() {
      const [savedIds, { data }] = await Promise.all([
        loadSavedMessIds(user?.id),
        fetchMesses(),
      ]);
      if (!isMounted) return;

      if (data) {
        const filtered = data.filter((m) => savedIds.includes(m.id));
        setSavedMesses(filtered);
      } else {
        setSavedMesses([]);
      }
      setIsLoading(false);
    }

    loadInitial();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const handleRemove = async (id: string) => {
    await toggleSavedMess(user?.id, id);
    setSavedMesses((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Saved Messes"
        description="Your bookmarked campus dining options for quick access and comparison."
        badge={<Badge variant="blue" size="sm">{savedMesses.length} Saved</Badge>}
      />

      {isLoading && (
        <div className="py-20 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500">Loading your saved messes...</p>
        </div>
      )}

      {!isLoading && savedMesses.length === 0 ? (
        <div className="p-16 text-center rounded-2xl bg-white border border-slate-200 space-y-3">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
            <Bookmark className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Saved Messes Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Browse campus messes and bookmark your favorites to quickly view their details, contact numbers, and directions.
          </p>
          <div className="pt-2">
            <Link to="/explore">
              <Button size="sm" leftIcon={<Compass className="h-4 w-4" />}>
                Explore Messes
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-7">
          {savedMesses.map((mess) => {
            const placeholderImg = getMessPlaceholderImage(mess.id);
            const rating = mess.public_rating || mess.rating;
            const numericPrice = mess.monthly_price ? Number(mess.monthly_price) : null;
            const hasRealMonthlyPrice = numericPrice && numericPrice >= 1000;

            return (
              <div
                key={mess.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={placeholderImg}
                      alt="Representative food visual"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />

                    {rating ? (
                      <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs px-2 py-1 rounded-lg text-xs font-bold text-slate-900 flex items-center gap-1 shadow-xs">
                        <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                        <span>{rating.toFixed(1)}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-1">
                      {mess.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-start gap-1 line-clamp-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{mess.address || 'Akurdi, Pune'}</span>
                    </p>

                    {hasRealMonthlyPrice && (
                      <p className="text-xs font-semibold text-slate-800 pt-1">
                        Monthly: ₹{numericPrice}/mo
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 mt-2">
                  <button
                    onClick={() => handleRemove(mess.id)}
                    className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>

                  <Link to={`/messes/${mess.id}`}>
                    <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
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
  );
};
