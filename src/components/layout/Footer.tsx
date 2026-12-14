import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Sparkles, Database, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200/80 text-slate-600 mt-auto">
      <div className="saas-container py-10 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <span className="font-bold text-slate-900 tracking-tight">
                MessFinder<span className="text-blue-600">AI</span>
              </span>
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed">
              AI-powered mess discovery and personalized recommendation platform designed specifically for college students.
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200/60 text-[11px] font-medium text-blue-700">
              <Sparkles className="h-3 w-3 text-blue-500" />
              Next-Gen Campus Dining
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/explore" className="hover:text-blue-600 transition-colors">
                  Explore Messes
                </Link>
              </li>
              <li>
                <Link to="/preferences/intake" className="hover:text-blue-600 transition-colors">
                  Dining Preferences
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="hover:text-blue-600 transition-colors">
                  Personalized Rankings
                </Link>
              </li>
              <li>
                <Link to="/assistant" className="hover:text-blue-600 transition-colors">
                  AI Dining Assistant
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-blue-600 transition-colors">
                  Compare Messes
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-blue-600 transition-colors">
                  Campus Food Map
                </Link>
              </li>
            </ul>
          </div>

          {/* Student Hub */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
              Student Hub
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/dashboard" className="hover:text-blue-600 transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-blue-600 transition-colors">
                  Saved Messes
                </Link>
              </li>
              <li>
                <Link to="/preferences/learned" className="hover:text-blue-600 transition-colors">
                  My Dining Preferences
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-blue-600 transition-colors">
                  Submit Feedback & Quality Notes
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-blue-600 transition-colors">
                  Diet & Account Settings
                </Link>
              </li>
            </ul>
          </div>

          {/* Database & Architecture */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
              Architecture & Integrity
            </h4>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-slate-800">
                <Database className="h-3.5 w-3.5 text-blue-600" />
                <span>Supabase Database</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Grounded in the <strong className="text-slate-700">MessFinder_AI</strong> backend with verified campus records.
              </p>
              <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>Status: Single Source of Truth</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} MessFinder AI. Built for students with healthy appetites.</p>
          <div className="flex items-center gap-1">
            <span>Crafted with</span>
            <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />
            <span>for seamless student dining</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
