import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  CheckCircle2,
  MapPin,
  Star,
  ArrowRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { INDIAN_FOOD_PLACEHOLDERS } from '../../utils/foodImages';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-24 pb-20">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-12 overflow-hidden">
        {/* Soft background gradient */}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(50rem_50rem_at_top,theme(colors.blue.100),theme(colors.slate.50))] opacity-70" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 shadow-xs">
                <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                <span className="text-xs font-semibold text-blue-700 tracking-wide">
                  14 Verified Campus Messes in Akurdi & Nigdi
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                Find a mess that <span className="text-blue-600">fits you.</span>
              </h1>

              <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Discover messes based on your food preferences, budget and location. Connect directly with campus dining verified by local students.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link to="/preferences/intake" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto shadow-md shadow-blue-500/20"
                    leftIcon={<Sparkles className="h-4 w-4 text-blue-200" />}
                  >
                    Find My Mess
                  </Button>
                </Link>
                <Link to="/explore" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto bg-white/90"
                    leftIcon={<Search className="h-4 w-4 text-slate-500" />}
                  >
                    Explore Messes
                  </Button>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span>Real Campus Data</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span>Pure Veg & Regular Options</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span>Direct Contact Numbers</span>
                </div>
              </div>
            </div>

            {/* Right Hero Food Showcase Card */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md">
                {/* Decorative soft glow */}
                <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-sky-400 rounded-3xl blur-md opacity-25" />

                <div className="relative bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
                  {/* Visual Meal Placeholder Banner */}
                  <div className="relative h-56 w-full overflow-hidden bg-slate-100">
                    <img
                      src={INDIAN_FOOD_PLACEHOLDERS[0]}
                      alt="Wholesome Indian Thali Meal"
                      className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
                      loading="eager"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge variant="blue" size="sm" dot className="bg-white/90 text-blue-800 backdrop-blur-xs font-semibold">
                        98% Match
                      </Badge>
                      <Badge variant="green" size="sm" className="bg-emerald-600 text-white font-medium">
                        Pure Veg
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <p className="text-[11px] text-white/80 uppercase tracking-wider font-semibold">Top Recommendation</p>
                      <h3 className="text-xl font-bold leading-snug">Sakshi Mess & Dining</h3>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                        <span>Near Akurdi Railway Station (400m)</span>
                      </div>
                      <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                        <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                        <span className="text-xs font-bold text-amber-900">4.8</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-700">Why we recommend it:</p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Matches your preference for unlimited chapatis, vegetarian diet, and high cleanliness standards.
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-slate-400">Representative campus meal</span>
                      <Link to="/explore">
                        <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                          View Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <Badge variant="blue" size="sm">Simple & Fast</Badge>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            How MessFinder AI Works
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
            Find your ideal campus dining option in three simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="relative bg-white rounded-2xl p-6 border border-slate-200/90 shadow-subtle hover:shadow-md transition-shadow flex flex-col items-start space-y-4">
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-extrabold text-lg border border-blue-100">
              1
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Tell us what you like</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Select your food preferences, dietary requirements (Pure Veg, Non-Veg), monthly budget, and preferred walking distance from college.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="relative bg-white rounded-2xl p-6 border border-slate-200/90 shadow-subtle hover:shadow-md transition-shadow flex flex-col items-start space-y-4">
            <div className="h-12 w-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm shadow-blue-500/30">
              2
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">We find suitable messes</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Our smart recommendation engine analyzes local campus dining records and compares them against your unique taste and budget profile.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="relative bg-white rounded-2xl p-6 border border-slate-200/90 shadow-subtle hover:shadow-md transition-shadow flex flex-col items-start space-y-4">
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-extrabold text-lg border border-blue-100">
              3
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Choose your best match</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Review verified phone numbers, addresses, ratings, and directions. Connect with the mess directly and enjoy hassle-free campus meals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Campus Highlights with Food Imagery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-5">
              <Badge variant="blue" size="sm" className="bg-blue-800 text-blue-200 border-blue-700">
                Akurdi & Nigdi Campus Coverage
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Built specifically for college students near D.Y. Patil Akurdi.
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                No more guessing where to eat or walking miles in the afternoon heat. Explore verified campus messes with accurate contact details, student ratings, and location guidance.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-2xl font-bold text-white">14</p>
                  <p className="text-xs text-slate-400">Verified Messes</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-2xl font-bold text-white">100%</p>
                  <p className="text-xs text-slate-400">Direct Contact Info</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-2xl font-bold text-white">Free</p>
                  <p className="text-xs text-slate-400">For Students</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-sm rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={INDIAN_FOOD_PLACEHOLDERS[1]}
                  alt="Authentic Indian Meal Platter"
                  className="w-full h-64 object-cover"
                />
                <div className="p-4 bg-slate-800/90 text-center">
                  <p className="text-xs text-slate-300 font-medium">Wholesome Daily Dining</p>
                  <p className="text-[11px] text-slate-400">Fresh chapatis, lentils, vegetables & rice</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Ready to find your everyday mess?
        </h2>
        <p className="text-slate-600 text-base max-w-lg mx-auto">
          Start exploring all campus messes or set your preferences to receive tailored recommendations.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link to="/preferences/intake">
            <Button size="lg" leftIcon={<Sparkles className="h-4 w-4 text-blue-200" />}>
              Find My Mess
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline" size="lg" leftIcon={<Search className="h-4 w-4" />}>
              Explore All Messes
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};
