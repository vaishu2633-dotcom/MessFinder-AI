import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  MessageSquareQuote,
  Activity,
  Database,
  ArrowLeft,
  ShieldCheck,
  UtensilsCrossed
} from 'lucide-react';

export const AdminSidebar: React.FC = () => {
  const location = useLocation();

  const adminNav = [
    { name: 'Dashboard Overview', path: '/admin', icon: LayoutDashboard },
    { name: 'Mess Management', path: '/admin/messes', icon: Store },
    { name: 'Reviews & Feedback', path: '/admin/reviews', icon: MessageSquareQuote },
    { name: 'Quality Monitoring', path: '/admin/quality', icon: Activity },
    { name: 'Data Sources & Sync', path: '/admin/data-sources', icon: Database },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-screen flex flex-col shrink-0 border-r border-slate-800">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-lg shadow-blue-600/30">
          <UtensilsCrossed className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-1.5 font-bold text-white tracking-tight">
            MessFinder AI
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
            <ShieldCheck className="h-3 w-3" /> Admin Console
          </span>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 p-4 space-y-1.5">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Operations
        </div>
        {adminNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-400'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Database Context Pill & Exit */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
          <div className="flex items-center justify-between text-slate-400 font-medium mb-1">
            <span>Database</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
            </span>
          </div>
          <p className="text-white font-semibold truncate">MessFinder_AI</p>
          <p className="text-[11px] text-slate-400 mt-1">14 Messes • 1 Reference Loc</p>
        </div>

        <Link
          to="/dashboard"
          className="flex items-center justify-center gap-2 w-full px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Student Portal
        </Link>
      </div>
    </aside>
  );
};
