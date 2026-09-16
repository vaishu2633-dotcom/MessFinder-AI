import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { Search, ExternalLink } from 'lucide-react';

export const AdminLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex bg-slate-100/70 font-sans">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Admin Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-3 w-96">
            <div className="relative w-full">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search messes, users, logs..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200/60 rounded-full text-xs text-blue-700 font-medium">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              <span>Production Target: MessFinder_AI</span>
            </div>

            <Link
              to="/"
              target="_blank"
              className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1"
            >
              <span>View Public App</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <div className="h-8 w-8 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-semibold">
              AD
            </div>
          </div>
        </header>

        {/* Admin Main Body */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
