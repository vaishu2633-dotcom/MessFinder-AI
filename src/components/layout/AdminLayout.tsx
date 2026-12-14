import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { Search, ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const AdminLayout: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const adminInitial = profile?.full_name
    ? profile.full_name[0].toUpperCase()
    : user?.email
    ? user.email[0].toUpperCase()
    : 'A';

  return (
    <div className="min-h-[100svh] flex bg-slate-100/70 font-sans">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Admin Top Header */}
        <header className="h-16 lg:h-[68px] bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-3 sticky top-0 z-40">
          <div className="flex items-center gap-3 flex-1 max-w-xs sm:max-w-md min-w-0">
            <div className="relative w-full">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search messes, users, logs..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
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

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div
                className="h-8 w-8 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-semibold"
                title={user?.email || 'Administrator'}
              >
                {adminInitial}
              </div>

              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                title="Log out of Admin Console"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile/Tablet Quick Admin Nav */}
        <nav className="lg:hidden bg-slate-900 text-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs font-medium">
          <Link to="/admin" className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800 whitespace-nowrap">Overview</Link>
          <Link to="/admin/applications" className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800 whitespace-nowrap">Owner Applications</Link>
          <Link to="/admin/messes" className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800 whitespace-nowrap">Mess Management</Link>
          <Link to="/admin/reviews" className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800 whitespace-nowrap">Reviews &amp; Feedback</Link>
        </nav>

        {/* Admin Main Body */}
        <main className="flex-1 p-5 sm:p-7 lg:px-10 xl:px-12 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
