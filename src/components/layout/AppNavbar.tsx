import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Home,
  Compass,
  Sliders,
  Sparkles,
  Bot,
  Menu as MenuIcon,
  X,
  ShieldCheck,
  Store,
  LogOut,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDestination } from '../../utils/roleRouting';
import { Button } from '../ui/Button';

export const AppNavbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();
  const ownerDestination = getRoleDestination(profile?.role) || '/owner/pending';

  // Exact 5 primary student navigation items in required order
  const navigation = [
    { name: 'Home', path: '/dashboard', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Preferences', path: '/preferences/intake', icon: Sliders },
    { name: 'Recommendations', path: '/recommendations', icon: Sparkles },
    { name: 'AI Assistant', path: '/assistant', icon: Bot },
  ];

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    if (path === '/preferences/intake') return location.pathname.startsWith('/preferences');
    if (path === '/assistant') {
      return location.pathname.startsWith('/assistant') || location.pathname.startsWith('/ai-assistant');
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    const currentPath = location.pathname;
    await logout();
    if (currentPath.startsWith('/owner')) {
      navigate('/owner/login');
    } else if (currentPath.startsWith('/admin')) {
      navigate('/admin/login');
    } else {
      navigate('/student/login');
    }
  };

  const studentInitial = profile?.full_name
    ? profile.full_name[0].toUpperCase()
    : user?.email
    ? user.email[0].toUpperCase()
    : 'S';
  const studentDisplayName =
    profile?.full_name?.split(' ')[0] || (user?.email ? user.email.split('@')[0] : 'Student');

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      <div className="saas-container">
        <div className="flex items-center justify-between h-16 lg:h-[68px] gap-4">
          {/* Left: Brand Logo */}
          <Link to={user ? getRoleDestination(profile?.role) || '/explore' : '/'} className="flex items-center gap-2.5 group shrink-0">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/20 group-hover:bg-blue-700 transition-colors">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-base tracking-tight text-slate-900 leading-tight whitespace-nowrap">
                MessFinder<span className="text-blue-600">AI</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium leading-none whitespace-nowrap">
                Campus Dining
              </span>
            </div>
          </Link>

          {/* Center: Clean 5-Item Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5" aria-label="Primary student navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-2.5 py-2 xl:px-3 rounded-xl text-[13px] xl:text-sm font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold ring-1 ring-blue-200/70'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: User Avatar, Logout / Auth Actions & Mobile Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1 pr-2.5 rounded-xl hover:bg-slate-100 transition-colors border border-slate-200/90 bg-white shrink-0"
                  title="Student Profile"
                >
                  <div className="h-7 w-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {studentInitial}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {studentDisplayName}
                  </span>
                </Link>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex text-xs text-slate-500 hover:text-rose-600 whitespace-nowrap px-2.5"
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                >
                  Log out
                </Button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                <Link to="/student/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="whitespace-nowrap px-2.5"
                    leftIcon={<LogIn className="h-3.5 w-3.5" />}
                  >
                    Log in
                  </Button>
                </Link>
                <Link to="/student/login?mode=register">
                  <Button size="sm" className="whitespace-nowrap px-2.5 xl:px-3">
                    Create account
                  </Button>
                </Link>
              </div>
            )}

            {/* Authorized Role Portal Shortcut */}
            {profile?.role === 'admin' ? (
              <Link
                to="/admin"
                className="hidden lg:flex items-center p-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                title="Admin Console"
              >
                <ShieldCheck className="h-4 w-4" />
              </Link>
            ) : profile?.role === 'owner' || profile?.role === 'pending_owner' || profile?.role === 'rejected_owner' ? (
              <Link
                to={ownerDestination}
                className="hidden lg:flex items-center p-2 rounded-xl text-xs font-medium text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                title="Mess Owner Portal"
              >
                <Store className="h-4 w-4" />
              </Link>
            ) : null}

            {/* Mobile & Tablet Hamburger Trigger */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-5 space-y-1 shadow-lg">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  handleLogout();
                }}
                className="text-rose-600 font-semibold flex items-center gap-1.5 py-1.5"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            ) : (
              <div className="flex items-center gap-3 w-full">
                <Link to="/student/login" onClick={() => setIsOpen(false)} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full justify-center">
                    Log in
                  </Button>
                </Link>
                <Link to="/student/login?mode=register" onClick={() => setIsOpen(false)} className="flex-1">
                  <Button size="sm" className="w-full justify-center">
                    Create account
                  </Button>
                </Link>
              </div>
            )}

            {profile?.role === 'admin' ? (
              <Link to="/admin" onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-slate-800 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Admin Console
              </Link>
            ) : profile?.role === 'owner' || profile?.role === 'pending_owner' || profile?.role === 'rejected_owner' ? (
              <Link to={ownerDestination} onClick={() => setIsOpen(false)} className="text-amber-600 hover:text-amber-700 flex items-center gap-1">
                <Store className="h-3.5 w-3.5" /> Owner Portal
              </Link>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
};
