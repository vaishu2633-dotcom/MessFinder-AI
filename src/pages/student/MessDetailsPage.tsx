import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  MapPin,
  Phone,
  Bookmark,
  Navigation,
  Loader2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { fetchMessById, fetchMessMenus } from '../../services/databaseService';
import { loadSavedMessIds, toggleSavedMess } from '../../services/preferencesService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import { classifyMessDiet, formatDietTypeLabel } from '../../utils/recommendationEngine';
import { useAuth } from '../../hooks/useAuth';
import type { Mess, Menu } from '../../types/database';

export const MessDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [mess, setMess] = useState<Mess | null>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadMess() {
      if (!id) {
        setError('No mess ID specified');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const [{ data, error: fetchErr }, menuRes, savedIds] = await Promise.all([
        fetchMessById(id),
        fetchMessMenus(id),
        loadSavedMessIds(user?.id),
      ]);
      if (!isMounted) return;

      if (fetchErr || !data) {
        setError(fetchErr?.message || 'Mess record not found');
      } else {
        setMess(data);
        setMenus(menuRes.data || []);
        setIsSaved(savedIds.includes(id));
      }
      setIsLoading(false);
    }

    loadMess();

    return () => {
      isMounted = false;
    };
  }, [id, user?.id]);

  const handleToggleSave = async () => {
    if (!id) return;
    const result = await toggleSavedMess(user?.id, id);
    setIsSaved(result.saved);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: mess?.name || 'Mess Details',
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-3">
        <Loader2 className="h-9 w-9 animate-spin text-blue-600 mx-auto" />
        <h3 className="text-base font-semibold text-slate-900">Loading mess details...</h3>
        <p className="text-xs text-slate-500">Retrieving real-time record from database</p>
      </div>
    );
  }

  if (error || !mess) {
    return (
      <div className="space-y-4 max-w-xl mx-auto py-12 text-center">
        <div className="p-8 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
          <AlertCircle className="h-9 w-9 text-rose-600 mx-auto" />
          <h3 className="text-base font-bold text-rose-900">Unable to Load Mess</h3>
          <p className="text-xs text-rose-700">{error || 'Mess not found in the database.'}</p>
          <Link to="/explore">
            <Button size="sm" variant="outline">
              Back to Explore Messes
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const rating = mess.public_rating || mess.rating;
  const reviewCount = mess.public_review_count || mess.total_reviews;
  const dietType = classifyMessDiet(mess);
  const isPureVeg = dietType === 'veg';
  const dietBadgeLabel = formatDietTypeLabel(dietType);

  const numericPrice = mess.monthly_price ? Number(mess.monthly_price) : null;
  const hasRealMonthlyPrice = numericPrice && numericPrice >= 1000;

  const placeholderImg = getMessPlaceholderImage(mess.id);
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${mess.name} ${mess.address || 'Akurdi Pune'}`
  )}`;

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore Messes
        </Link>
        <span className="text-xs text-slate-400">Database Record #{mess.id.slice(0, 8)}</span>
      </div>

      {/* Hero Visual Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle overflow-hidden">
        {/* Large Food Visual Banner */}
        <div className="relative h-64 sm:h-80 w-full bg-slate-100 overflow-hidden">
          <img
            src={placeholderImg}
            alt="Representative food visual placeholder"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />

          {/* Floating Badges on Image */}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            {dietType !== 'unknown' && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold shadow-xs ${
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
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-900 backdrop-blur-xs shadow-xs flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Open & Active
              </span>
            )}
          </div>

          <div className="absolute top-4 right-4">
            <span className="text-[10px] text-white/80 bg-slate-900/60 px-2.5 py-1 rounded-md backdrop-blur-xs font-medium">
              Representative food photo
            </span>
          </div>

          {/* Title & Location Overlay */}
          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white space-y-1.5">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {mess.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 flex items-start sm:items-center gap-1.5">
              <MapPin className="h-4 w-4 text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>{mess.address || 'Akurdi, Pune, Maharashtra'}</span>
            </p>
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-4 sm:p-6 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {rating ? (
              <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                <span className="text-sm font-bold text-amber-950">{rating.toFixed(1)}</span>
                <span className="text-xs text-slate-500">
                  {reviewCount ? `(${reviewCount} reviews)` : 'Rating'}
                </span>
              </div>
            ) : (
              <div className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
                No reviews yet
              </div>
            )}

            {mess.phone && (
              <a
                href={`tel:${mess.phone}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 bg-slate-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-blue-600" />
                <span>{mess.phone}</span>
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={isSaved ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleSave}
              leftIcon={<Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-white' : ''}`} />}
            >
              {isSaved ? 'Saved Mess' : 'Save Mess'}
            </Button>

            <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Navigation className="h-3.5 w-3.5" />}
              >
                Get Directions
              </Button>
            </a>

            <button
              onClick={handleShare}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              title="Share mess link"
            >
              <Share2 className="h-4 w-4" />
            </button>
            {copied && <span className="text-xs text-emerald-600 font-medium">Link copied!</span>}
          </div>
        </div>
      </div>

      {/* Structured Information Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* About / Details Section */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-4">
            <h2 className="text-lg font-bold text-slate-900">About this Mess</h2>
            {mess.description ? (
              <p className="text-sm text-slate-600 leading-relaxed">{mess.description}</p>
            ) : (
              <p className="text-sm text-slate-400 italic">No description provided yet.</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Diet Type</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {dietType !== 'unknown' ? dietBadgeLabel : 'Not available yet'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Cuisine</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {mess.cuisine || 'Home-style Indian'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Spice Level</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {mess.spice_level ? `${mess.spice_level}` : 'Not available yet'}
                </span>
              </div>
            </div>
          </div>

          {/* Pricing Section */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Pricing & Subscription</h2>
            {hasRealMonthlyPrice ? (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900">₹{numericPrice}</span>
                <span className="text-xs text-slate-500 font-medium">/ month</span>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800">Monthly subscription rate not listed yet.</p>
                <p className="text-slate-500">
                  Contact the mess directly using the phone number above to inquire about monthly meal passes or trial coupons.
                </p>
              </div>
            )}
          </div>

          {/* Menu Items Section */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Food &amp; Menu</h2>
            {menus.length === 0 ? (
              <p className="text-xs text-slate-500">
                Detailed menu items are not available in the database yet for this mess.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {menus.map((item) => {
                  const title =
                    item.food_name ||
                    (Array.isArray(item.menu_items) ? item.menu_items[0] : '') ||
                    'Daily Meal';
                  return (
                    <div key={item.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{title}</span>
                        {typeof item.price === 'number' && (
                          <span className="font-bold text-blue-700">₹{item.price}</span>
                        )}
                      </div>
                      {item.meal_type && (
                        <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                          {item.meal_type}
                        </span>
                      )}
                      {item.description && <p className="text-slate-600">{item.description}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Hygiene & Food Safety Section */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Hygiene & Safety</h2>
            {mess.hygiene_score ? (
              <div className="flex items-center gap-2 text-sm text-slate-800">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <span>Verified hygiene score: <strong>{mess.hygiene_score}/100</strong></span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Formal hygiene inspection records are not available yet for this location.
              </p>
            )}
          </div>
        </div>

        {/* Right Column (Location & Campus Context) */}
        <div className="space-y-6">
          {/* Location & Directions Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-600" /> Location
            </h2>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
              {mess.address || 'Akurdi, Nigdi, Pune, Maharashtra'}
            </div>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button
                variant="primary"
                size="sm"
                className="w-full justify-center"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Open in Google Maps
              </Button>
            </a>
          </div>

          {/* Reference Campus Info */}
          <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2 text-xs text-blue-900">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <span>Campus Reference Location</span>
            </div>
            <p className="text-blue-800 leading-relaxed">
              Near D. Y. Patil College of Engineering, Sector 29, Nigdi Pradhikaran, Akurdi, Pune.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
