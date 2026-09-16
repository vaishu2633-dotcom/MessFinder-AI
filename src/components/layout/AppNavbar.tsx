import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Home,
  Compass,
  Sparkles,
  Bookmark,
  Sliders,
  MapPin,
  MessageSquare,
  User,
  Menu as MenuIcon,
  X,
  ShieldCheck,
  LogOut,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

export const AppNavbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();

  const navigation = [
    { name: 'Home', path: '/dashboard', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Recommendations', path: '/recommendations', icon: Sparkles },
    { name: 'Saved', path: '/saved', icon: Bookmark },
    { name: 'Preferences', path: '/preferences/intake', icon: Sliders },
    { name: 'Map', path: '/map', icon: MapPin },
    { name: 'Feedback', path: '/feedback', icon: MessageSquare },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const studentInitial = profile?.full_name ? profile.full_name[0].toUpperCase() : (user?.email ? user.email[0].toUpperCase() : 'S');
  const studentDisplayName = profile?.full_name?.split(' ')[0] || (user?.email ? user.email.split('@')[0] : 'Student');

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/20 group-hover:bg-blue-700 transition-colors">
                <UtensilsCrossed className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base tracking-tight text-slate-900 leading-tight">
                  MessFinder<span className="text-blue-600">AI</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium leading-none">Campus Dining</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden xl:flex items-center gap-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop Medium screens subset */}
          <div className="hidden lg:flex xl:hidden items-center gap-1">
            {navigation.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>

          {/* Right Action Icons, Profile & Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <Link
                  to="/preferences/intake"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200/80 transition-colors"
                >
                  <Sliders className="h-3.5 w-3.5 text-blue-600" />
                  Your Preferences
                </Link>

                {/* Profile Avatar Button */}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1 pl-1.5 rounded-xl hover:bg-slate-100 transition-colors border border-slate-200"
                  title="Student Profile"
                >
                  <div className="h-7 w-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {studentInitial}
                  </div>
                  <span className="hidden md:inline text-xs font-semibold text-slate-700 pr-1.5">
                    {studentDisplayName}
                  </span>
                </Link>

                {/* Logout Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex text-xs text-slate-500 hover:text-rose-600"
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                >
                  Log out
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm" leftIcon={<LogIn className="h-3.5 w-3.5" />}>
                    Log in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">Create your account</Button>
                </Link>
              </div>
            )}

            {/* Admin console shortcut */}
            <Link
              to="/admin"
              className="hidden sm:flex items-center p-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title="Admin Portal"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>

            {/* Mobile menu trigger */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {isOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-6 space-y-1 shadow-lg">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 px-3">
            {user ? (
              <button
                onClick={() => {
                  setIsOpen(false);
                  handleLogout();
                }}
                className="text-rose-600 font-semibold flex items-center gap-1.5 py-1.5"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="text-blue-600 font-semibold flex items-center gap-1.5 py-1.5"
              >
                <LogIn className="h-4 w-4" /> Log in
              </Link>
            )}

            <Link to="/admin" onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-700 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Console
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
