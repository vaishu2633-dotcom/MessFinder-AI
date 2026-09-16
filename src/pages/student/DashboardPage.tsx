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
  Phone
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses } from '../../services/databaseService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import type { Mess } from '../../types/database';

export const DashboardPage: React.FC = () => {
  const [topMesses, setTopMesses] = useState<Mess[]>([]);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    async function load() {
      const { data } = await fetchMesses();
      if (data) {
        // Pick top rated real messes
        const sorted = [...data].sort((a, b) => (b.public_rating || 0) - (a.public_rating || 0));
        setTopMesses(sorted.slice(0, 3));
      }

      const saved: string[] = JSON.parse(localStorage.getItem('saved_messes') || '[]');
      setSavedCount(saved.length);
    }
    load();
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <PageHeader
        title="Find your best mess"
        description="Discover campus dining options based on your diet, budget, and walking distance."
        badge={<Badge variant="blue" size="sm" dot>Campus Verified</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/preferences/intake">
              <Button size="sm" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
                Your Preferences
              </Button>
            </Link>
          </div>
        }
      />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Verified Messes</span>
            <ShieldCheck className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">14</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Akurdi & Nigdi Campus Area</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Recommendations</span>
            <Sparkles className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-600 mt-2">Top Matches</p>
          <span className="text-[11px] text-emerald-600 font-medium mt-1 block">Tailored to your taste</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Saved Messes</span>
            <Bookmark className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{savedCount}</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Bookmarked for quick access</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Reference College</span>
            <MapPin className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-sm font-bold text-slate-900 mt-2 truncate">D. Y. Patil Akurdi</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Campus center point</span>
        </Card>
      </div>

      {/* Featured Section: Top Recommended Messes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recommended for You</h2>
            <p className="text-xs text-slate-500">Top-rated campus dining facilities near college hostels</p>
          </div>
          <Link to="/recommendations" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View all recommendations <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {topMesses.map((mess) => {
            const placeholderImg = getMessPlaceholderImage(mess.id);
            const rating = mess.public_rating || mess.rating;
            const isVeg =
              (mess.veg_nonveg && mess.veg_nonveg.toLowerCase().includes('veg')) ||
              (mess.name && mess.name.toLowerCase().includes('pure veg'));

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

                    <div className="absolute top-3 left-3 flex gap-1.5">
                      {isVeg && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
                          Pure Veg
                        </span>
                      )}
                    </div>

                    {rating ? (
                      <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg text-xs font-bold text-slate-900 flex items-center gap-1 shadow-xs">
                        <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                        <span>{rating.toFixed(1)}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                      {mess.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-start gap-1 line-clamp-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{mess.address || 'Akurdi, Pune'}</span>
                    </p>

                    {mess.phone && (
                      <div className="flex items-center gap-1 text-xs text-slate-600 pt-1">
                        <Phone className="h-3 w-3 text-blue-600" />
                        <span className="font-mono text-[11px]">{mess.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Link to={`/messes/${mess.id}`} className="block">
                    <Button variant="outline" size="sm" className="w-full justify-center" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      View Details
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <Link
          to="/explore"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Compass className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Explore All Messes</h3>
          <p className="text-xs text-slate-500 mt-1">Browse and filter all 14 campus dining options.</p>
        </Link>

        <Link
          to="/preferences/intake"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Sliders className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Your Preferences</h3>
          <p className="text-xs text-slate-500 mt-1">Update your dietary preferences, spice tolerance, and budget.</p>
        </Link>

        <Link
          to="/map"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <MapPin className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Campus Map</h3>
          <p className="text-xs text-slate-500 mt-1">View mess locations relative to DY Patil College campus.</p>
        </Link>
      </div>
    </div>
  );
};
