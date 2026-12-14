import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { INDIAN_FOOD_PLACEHOLDERS } from '../../utils/foodImages';

export interface AuthSplitLayoutProps {
  roleLabel: string;
  roleBadgeText: string;
  heading: string;
  subheading: string;
  highlights: string[];
  accentTheme?: 'student' | 'owner' | 'admin';
  imageIndex?: number;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  roleLabel,
  roleBadgeText,
  heading,
  subheading,
  highlights,
  accentTheme = 'student',
  imageIndex = 0,
  icon,
  children,
}) => {
  const imageSrc = INDIAN_FOOD_PLACEHOLDERS[imageIndex % INDIAN_FOOD_PLACEHOLDERS.length];

  const themeConfig = {
    student: {
      panelGradient: 'from-[#0F172A] via-blue-950 to-[#2563EB]',
      badgeStyle: 'bg-blue-400/20 text-blue-100 border-blue-300/30',
      iconBg: 'bg-[#2563EB] text-white shadow-blue-500/25',
      highlightIcon: 'text-emerald-400',
      pageBg: 'bg-gradient-to-br from-[#F8FAFC] via-[#DBEAFE]/30 to-white',
    },
    owner: {
      panelGradient: 'from-[#0F172A] via-slate-900 to-blue-950',
      badgeStyle: 'bg-amber-400/20 text-amber-100 border-amber-300/30',
      iconBg: 'bg-[#F59E0B] text-white shadow-amber-500/25',
      highlightIcon: 'text-amber-300',
      pageBg: 'bg-gradient-to-br from-[#F8FAFC] via-amber-50/30 to-[#DBEAFE]/20',
    },
    admin: {
      panelGradient: 'from-[#0F172A] via-slate-900 to-slate-800',
      badgeStyle: 'bg-blue-400/20 text-blue-100 border-blue-300/30',
      iconBg: 'bg-[#0F172A] text-white shadow-slate-900/25',
      highlightIcon: 'text-blue-400',
      pageBg: 'bg-gradient-to-br from-slate-100 via-[#F8FAFC] to-[#DBEAFE]/30',
    },
  }[accentTheme];

  return (
    <div
      className={`min-h-[calc(100svh-4.25rem)] flex items-center justify-center py-6 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-10 xl:px-12 ${themeConfig.pageBg}`}
    >
      <div className="w-full max-w-[1440px] mx-auto bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Visual Split-Screen Showcase */}
        <div
          className={`lg:col-span-6 relative bg-gradient-to-br ${themeConfig.panelGradient} text-white p-7 sm:p-10 lg:p-12 xl:p-14 flex flex-col justify-between overflow-hidden`}
        >
          <img
            src={imageSrc}
            alt="Campus dining thali meal"
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/45 to-[#0F172A]/60 pointer-events-none" />

          {/* Top Brand & Role Badge */}
          <div className="relative z-10 space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-200 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to MessFinder AI
            </Link>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white shrink-0">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <span className="font-bold text-lg tracking-tight text-white block leading-tight">
                  MessFinder<span className="text-blue-300">AI</span>
                </span>
                <span className="text-[11px] uppercase tracking-wider text-blue-200/85 font-medium">
                  {roleLabel}
                </span>
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${themeConfig.badgeStyle}`}
            >
              {roleBadgeText}
            </div>
          </div>

          {/* Middle Copy & Highlights */}
          <div className="relative z-10 my-6 lg:my-8 space-y-3.5">
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight leading-snug text-white">
              {heading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">{subheading}</p>

            <ul className="space-y-2 pt-1.5">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-slate-100">
                  <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${themeConfig.highlightIcon}`} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Bottom Portal Switcher */}
          <div className="relative z-10 pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
            <span>Switch portal:</span>
            <Link to="/student/login" className="hover:text-white underline-offset-2 hover:underline font-medium">
              Student
            </Link>
            <span>•</span>
            <Link to="/owner/login" className="hover:text-white underline-offset-2 hover:underline font-medium">
              Mess Owner
            </Link>
            <span>•</span>
            <Link to="/admin/login" className="hover:text-white underline-offset-2 hover:underline font-medium">
              Admin
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 xl:p-14 flex flex-col justify-center bg-white">
          <div className="max-w-lg w-full mx-auto space-y-6">
            <div className="flex items-center gap-3 lg:hidden pb-3 border-b border-slate-100">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${themeConfig.iconBg}`}>
                {icon}
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#2563EB] uppercase tracking-wider">{roleLabel}</p>
                <h2 className="text-base font-bold text-[#0F172A] leading-tight">{roleBadgeText}</h2>
              </div>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
