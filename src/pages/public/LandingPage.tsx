import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  CheckCircle2,
  MapPin,
  Star,
  ArrowRight,
  GraduationCap,
  Store,
  ShieldCheck,
  Lock,
  Clock,
  ChevronRight,
  Loader2,
  UtensilsCrossed,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { INDIAN_FOOD_PLACEHOLDERS, getMessPlaceholderImage } from '../../utils/foodImages';
import { fetchActiveMesses, fetchPrimaryReferenceLocation } from '../../services/databaseService';
import type { Mess, ReferenceLocation } from '../../types/database';
import {
  DEFAULT_PREFERENCES,
  formatDietTypeLabel,
  rankMessesForStudent,
  type ScoredMessRecommendation,
} from '../../utils/recommendationEngine';

export const LandingPage: React.FC = () => {
  const [activeMesses, setActiveMesses] = useState<Mess[]>([]);
  const [refLocation, setRefLocation] = useState<ReferenceLocation | null>(null);
  const [isLoadingShowcase, setIsLoadingShowcase] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadShowcaseData() {
      const [messRes, refRes] = await Promise.all([
        fetchActiveMesses(),
        fetchPrimaryReferenceLocation(),
      ]);
      if (!isMounted) return;
      if (messRes.data) setActiveMesses(messRes.data);
      if (refRes.data) setRefLocation(refRes.data);
      setIsLoadingShowcase(false);
    }
    loadShowcaseData();
    return () => {
      isMounted = false;
    };
  }, []);

  const topShowcase: ScoredMessRecommendation | null = useMemo(() => {
    if (activeMesses.length === 0) return null;
    const scored = rankMessesForStudent(activeMesses, DEFAULT_PREFERENCES, refLocation);
    return scored[0] || null;
  }, [activeMesses, refLocation]);

  const verifiedMessCount = useMemo(
    () => activeMesses.filter((m) => m.verification_status === 'verified').length,
    [activeMesses]
  );

  const scrollToRoles = (e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById('role-selection');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const featuredRating = topShowcase
    ? topShowcase.mess.public_rating ?? topShowcase.mess.rating
    : null;

  const campusBadgeLabel =
    activeMesses.length > 0
      ? `${activeMesses.length} Campus Messes near D.Y. Patil Akurdi`
      : 'Campus Dining Discovery • Akurdi & Nigdi';

  return (
    <div className="space-y-14 lg:space-y-20 pb-20 bg-[#F8FAFC]">
      {/* Full-Width Balanced Hero Section */}
      <section className="relative pt-8 sm:pt-10 lg:pt-14 pb-10 sm:pb-12 lg:pb-16 overflow-hidden bg-gradient-to-b from-[#DBEAFE]/50 via-[#F8FAFC] to-[#F8FAFC]">
        <div className="saas-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
            {/* Left Hero Content */}
            <div className="lg:col-span-6 xl:col-span-7 space-y-5 lg:space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-200/80 shadow-xs">
                <span className="flex h-2 w-2 rounded-full bg-[#2563EB]" />
                <span className="text-xs sm:text-sm font-semibold text-[#2563EB] tracking-wide">
                  {campusBadgeLabel}
                </span>
              </div>

              <h1 className="text-[clamp(2.1rem,3.8vw,3.75rem)] font-extrabold tracking-tight text-[#0F172A] leading-[1.1]">
                Find Your Perfect <span className="text-[#2563EB]">Campus Mess</span>
              </h1>

              <p className="text-base sm:text-lg xl:text-xl text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Discover nearby messes, compare food options and get personalized AI-powered recommendations based on your preferences and budget.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
                <a href="#role-selection" onClick={scrollToRoles} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto px-7 h-12 text-base bg-[#2563EB] hover:bg-blue-700 shadow-md shadow-blue-500/20"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Get Started
                  </Button>
                </a>
                <Link to="/explore" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto px-7 h-12 text-base bg-white border-slate-300 text-[#0F172A] hover:bg-slate-50"
                    leftIcon={<Search className="h-4 w-4 text-slate-500" />}
                  >
                    Explore Messes
                  </Button>
                </Link>
              </div>

              {/* 4 Trust Indicators */}
              <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 max-w-2xl mx-auto lg:mx-0 text-sm text-slate-700 font-medium">
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span>
                    {verifiedMessCount > 0 ? 'Verified Campus Messes' : 'Real Campus Mess Directory'}
                  </span>
                </div>
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span>Pure Veg &amp; Regular Options</span>
                </div>
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span>Direct Contact Information</span>
                </div>
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span>Personalized Recommendations</span>
                </div>
              </div>
            </div>

            {/* Right Hero Showcase Card (Spacious & Grounded in Real Supabase Data) */}
            <div className="lg:col-span-6 xl:col-span-5 relative">
              <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
                <div className="absolute -inset-2 bg-gradient-to-r from-[#2563EB]/25 to-sky-400/20 rounded-3xl blur-lg pointer-events-none" />

                <div className="relative bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
                  {isLoadingShowcase ? (
                    <div className="h-96 flex flex-col items-center justify-center p-8 text-center space-y-3">
                      <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
                      <p className="text-sm font-medium text-slate-500">Loading live campus mess data...</p>
                    </div>
                  ) : topShowcase ? (
                    <>
                      <div className="relative h-56 sm:h-64 xl:h-72 w-full overflow-hidden bg-slate-100">
                        <img
                          src={getMessPlaceholderImage(topShowcase.mess.id)}
                          alt="Representative Indian thali meal"
                          className="w-full h-full object-cover"
                          loading="eager"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
                        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                          <Badge
                            variant="blue"
                            size="sm"
                            dot
                            className="bg-white/95 text-[#2563EB] border-blue-200 font-semibold px-3 py-1 text-xs"
                          >
                            {topShowcase.matchScore}% Sample Match
                          </Badge>
                          {topShowcase.dietType !== 'unknown' && (
                            <Badge variant="green" size="sm" className="bg-[#16A34A] text-white border-0 font-semibold px-3 py-1 text-xs">
                              {formatDietTypeLabel(topShowcase.dietType)}
                            </Badge>
                          )}
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <p className="text-[11px] text-blue-200 uppercase tracking-wider font-semibold">
                            Live Directory Highlight
                          </p>
                          <h3 className="text-xl sm:text-2xl font-bold leading-snug truncate">
                            {topShowcase.mess.name}
                          </h3>
                        </div>
                      </div>

                      <div className="p-5 sm:p-6 lg:p-7 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2 text-sm text-slate-600 min-w-0">
                            <MapPin className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                            <span className="truncate">
                              {topShowcase.distanceKm !== null
                                ? `${topShowcase.distanceKm.toFixed(1)} km from college`
                                : topShowcase.mess.address || 'Akurdi Campus Area'}
                            </span>
                          </div>
                          {typeof featuredRating === 'number' && featuredRating > 0 && (
                            <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 shrink-0">
                              <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
                              <span className="text-sm font-bold text-amber-900">
                                {featuredRating.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-100 space-y-1">
                          <p className="text-xs font-semibold text-[#0F172A]">Why it matches sample veg preferences:</p>
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                            {topShowcase.reasons.length > 0
                              ? topShowcase.reasons.slice(0, 2).join(' • ')
                              : 'Active campus mess listed near D.Y. Patil Akurdi.'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-1 gap-3">
                          <span className="text-xs text-slate-400">Representative meal photo</span>
                          <Link to={`/messes/${topShowcase.mess.id}`}>
                            <Button
                              size="md"
                              className="bg-[#2563EB] hover:bg-blue-700"
                              rightIcon={<ArrowRight className="h-4 w-4" />}
                            >
                              View Details
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-8 text-center space-y-4">
                      <div className="h-14 w-14 rounded-2xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center mx-auto">
                        <UtensilsCrossed className="h-7 w-7" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-bold text-[#0F172A]">Explore Campus Messes</h3>
                        <p className="text-sm text-slate-500">
                          Browse campus messes near D.Y. Patil Akurdi and compare preferences.
                        </p>
                      </div>
                      <Link to="/explore" className="block">
                        <Button size="md" className="w-full justify-center bg-[#2563EB]">
                          Browse Directory
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portal Selection Section (Full-width 3-column desktop grid) */}
      <section id="role-selection" className="saas-container scroll-mt-20">
        <div className="text-center space-y-3 mb-10">
          <Badge variant="blue" size="sm" className="bg-[#DBEAFE] text-[#2563EB] border-blue-200 px-3 py-1">
            Choose Your Portal
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0F172A] tracking-tight">
            Everything You Need for Smarter Campus Dining
          </h2>
          <p className="text-slate-600 max-w-3xl mx-auto text-sm sm:text-base leading-relaxed">
            Choose your portal to access features designed for students, mess owners and administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {/* Card 1: Student Portal */}
          <div className="bg-white rounded-3xl p-7 lg:p-8 xl:p-9 border-2 border-[#2563EB]/85 shadow-md shadow-blue-500/5 hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div className="h-14 w-14 rounded-2xl bg-[#DBEAFE]/70 text-[#2563EB] flex items-center justify-center border border-blue-200">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <Badge variant="blue" size="sm" className="font-semibold">
                  For Students
                </Badge>
              </div>

              <div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#0F172A]">Student Portal</h3>
                <p className="text-sm text-slate-500 mt-1">Personalized mess search &amp; AI dining guide</p>
              </div>

              <ul className="space-y-3 pt-3 border-t border-slate-100 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Explore campus messes</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Get personalized recommendations</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Save favorite messes</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Submit reviews and feedback</span>
                </li>
              </ul>
            </div>

            <div className="pt-8">
              <Link to="/student/login" className="block">
                <Button
                  className="w-full justify-center bg-[#2563EB] hover:bg-blue-700 h-11 text-sm sm:text-base"
                  size="lg"
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Student Login / Register
                </Button>
              </Link>
            </div>
          </div>

          {/* Card 2: Mess Owner Portal */}
          <div className="bg-white rounded-3xl p-7 lg:p-8 xl:p-9 border border-slate-200 shadow-subtle hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div className="h-14 w-14 rounded-2xl bg-amber-50 text-[#F59E0B] flex items-center justify-center border border-amber-200">
                  <Store className="h-7 w-7" />
                </div>
                <Badge variant="yellow" size="sm" dot className="font-semibold">
                  Approval Required
                </Badge>
              </div>

              <div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#0F172A]">Mess Owner Portal</h3>
                <p className="text-sm text-slate-500 mt-1">Manage listings &amp; view student reviews</p>
              </div>

              <ul className="space-y-3 pt-3 border-t border-slate-100 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>Manage mess information</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>Update menus and pricing</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>View student feedback</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4.5 w-4.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>Track application status</span>
                </li>
              </ul>
            </div>

            <div className="pt-8 space-y-2.5">
              <Link to="/owner/login" className="block">
                <Button
                  variant="secondary"
                  className="w-full justify-center bg-amber-600 hover:bg-amber-700 text-white h-11 text-sm sm:text-base"
                  size="lg"
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Owner Login / Apply Now
                </Button>
              </Link>
              <p className="text-xs text-amber-800 bg-amber-50/80 border border-amber-200/70 rounded-xl px-3 py-2 text-center font-medium">
                New owner accounts require Admin approval.
              </p>
            </div>
          </div>

          {/* Card 3: Admin Portal */}
          <div className="bg-white rounded-3xl p-7 lg:p-8 xl:p-9 border border-slate-200 shadow-subtle hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div className="h-14 w-14 rounded-2xl bg-slate-100 text-[#0F172A] flex items-center justify-center border border-slate-200">
                  <ShieldCheck className="h-7 w-7 text-[#2563EB]" />
                </div>
                <Badge variant="blue" size="sm" className="font-semibold bg-slate-100 text-slate-700 border-slate-300">
                  <Lock className="h-3 w-3 mr-1 inline" /> Staff Only
                </Badge>
              </div>

              <div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#0F172A]">Admin Portal</h3>
                <p className="text-sm text-slate-500 mt-1">Platform moderation &amp; verification console</p>
              </div>

              <ul className="space-y-3 pt-3 border-t border-slate-100 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Manage mess listings</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Verify owner applications</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Manage reviews</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>Monitor platform quality</span>
                </li>
              </ul>
            </div>

            <div className="pt-8 space-y-2.5">
              <Link to="/admin/login" className="block">
                <Button
                  variant="outline"
                  className="w-full justify-center border-slate-300 text-[#0F172A] hover:bg-slate-50 h-11 text-sm sm:text-base"
                  size="lg"
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Admin Login
                </Button>
              </Link>
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-center font-medium">
                Authorized access only. No public signup.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="saas-container">
        <div className="text-center space-y-2.5 mb-10">
          <Badge variant="blue" size="sm">Simple &amp; Transparent</Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0F172A] tracking-tight">
            How MessFinder AI Works
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base">
            Match your food preferences with live campus mess records in three steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <div className="bg-white rounded-3xl p-7 lg:p-8 border border-slate-200/90 shadow-subtle space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center font-extrabold text-lg">
              1
            </div>
            <h3 className="text-lg lg:text-xl font-bold text-[#0F172A]">Set your food preferences</h3>
            <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
              Choose diet type, monthly budget, spice tolerance, preferred cuisines, and maximum walking distance from campus.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-7 lg:p-8 border border-slate-200/90 shadow-subtle space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center font-extrabold text-lg shadow-sm shadow-blue-500/20">
              2
            </div>
            <h3 className="text-lg lg:text-xl font-bold text-[#0F172A]">Compare weighted match scores</h3>
            <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
              Each mess is evaluated transparently across diet, budget, distance, cuisine, rating, spice, and hygiene records.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-7 lg:p-8 border border-slate-200/90 shadow-subtle space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center font-extrabold text-lg">
              3
            </div>
            <h3 className="text-lg lg:text-xl font-bold text-[#0F172A]">Ask AI &amp; connect directly</h3>
            <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
              Ask the AI Assistant grounded questions, view campus map locations, and call mess owners directly.
            </p>
          </div>
        </div>
      </section>

      {/* Campus Coverage Highlight */}
      <section className="saas-container">
        <div className="bg-[#0F172A] text-white rounded-3xl p-7 sm:p-10 lg:p-14 relative overflow-hidden">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-[#2563EB]/25 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
            <div className="lg:col-span-7 space-y-5">
              <Badge variant="blue" size="sm" className="bg-blue-900/70 text-blue-200 border-blue-700">
                Akurdi &amp; Nigdi Campus Coverage
              </Badge>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                Built for students around D.Y. Patil College of Engineering, Akurdi.
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                Stop guessing where to eat. Browse live campus mess records, compare vegetarian and mixed options, and navigate straight to nearby dining halls.
              </p>

              <div className="grid grid-cols-3 gap-4 pt-1 max-w-xl">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-2xl sm:text-3xl font-bold text-white">
                    {activeMesses.length > 0 ? activeMesses.length : '14'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Active Messes</p>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-2xl sm:text-3xl font-bold text-white">Direct</p>
                  <p className="text-xs text-slate-400 mt-0.5">Owner Contacts</p>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-2xl sm:text-3xl font-bold text-white">Free</p>
                  <p className="text-xs text-slate-400 mt-0.5">Student Access</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3.5 pt-2">
                <Link to="/preferences/intake">
                  <Button size="lg" className="bg-[#2563EB] hover:bg-blue-600" leftIcon={<Sparkles className="h-4 w-4 text-blue-200" />}>
                    Set Dining Preferences
                  </Button>
                </Link>
                <Link to="/explore">
                  <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-white/10" leftIcon={<Search className="h-4 w-4" />}>
                    Explore All Messes
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md lg:max-w-lg rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={INDIAN_FOOD_PLACEHOLDERS[1]}
                  alt="Authentic Indian Meal Platter"
                  className="w-full h-64 sm:h-72 object-cover"
                />
                <div className="p-4 bg-slate-800/95 text-center">
                  <p className="text-sm text-slate-200 font-medium">Wholesome Daily Campus Meals</p>
                  <p className="text-xs text-slate-400">Representative thali &amp; home-style meal imagery</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
