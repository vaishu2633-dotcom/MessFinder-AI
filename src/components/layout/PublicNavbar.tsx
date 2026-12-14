import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UtensilsCrossed, Menu as MenuIcon, X, Compass, MapPin, Home, LayoutDashboard } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDestination, getRoleLabel } from '../../utils/roleRouting';

export const PublicNavbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user, profile } = useAuth();

  const role = profile?.role;
  const dashboardPath = getRoleDestination(role) || '/student/login';
  const dashboardLabel = getRoleLabel(role);

  const navLinks = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Map', path: '/map', icon: MapPin },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="saas-container">
        <div className="flex items-center justify-between h-16 lg:h-[68px] gap-4">
          {/* Left: Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm shadow-blue-500/20 group-hover:bg-blue-700 transition-colors shrink-0">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-base tracking-tight text-[#0F172A] leading-tight whitespace-nowrap">
                MessFinder<span className="text-[#2563EB]">AI</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase font-medium tracking-wider text-slate-400 leading-none whitespace-nowrap">
                Campus Dining
              </span>
            </div>
          </Link>

          {/* Center: Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Public navigation">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#DBEAFE]/70 text-[#2563EB] font-semibold'
                      : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Desktop Auth Buttons */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {user ? (
              <Link to={dashboardPath}>
                <Button
                  size="sm"
                  className="bg-[#2563EB] hover:bg-blue-700 whitespace-nowrap"
                  leftIcon={<LayoutDashboard className="h-3.5 w-3.5" />}
                >
                  {dashboardLabel}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/student/login">
                  <Button variant="ghost" size="sm" className="text-slate-700 hover:text-[#0F172A] whitespace-nowrap">
                    Login
                  </Button>
                </Link>
                <Link to="/student/login?mode=register">
                  <Button size="sm" className="bg-[#2563EB] hover:bg-blue-700 whitespace-nowrap">
                    Create Account
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center md:hidden gap-1.5 shrink-0">
            {user ? (
              <Link to={dashboardPath}>
                <Button size="sm" className="bg-[#2563EB] hover:bg-blue-700 px-2.5 py-1.5 text-xs whitespace-nowrap">
                  {dashboardLabel}
                </Button>
              </Link>
            ) : (
              <Link to="/student/login">
                <Button size="sm" className="bg-[#2563EB] hover:bg-blue-700 px-3 py-1.5 text-xs whitespace-nowrap">
                  Login
                </Button>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="p-2 rounded-lg text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {isOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-5 space-y-2 shadow-lg">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'bg-[#DBEAFE]/70 text-[#2563EB] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <Link to={dashboardPath} onClick={() => setIsOpen(false)}>
                <Button className="w-full justify-center bg-[#2563EB] hover:bg-blue-700">{dashboardLabel}</Button>
              </Link>
            ) : (
              <>
                <Link to="/student/login" onClick={() => setIsOpen(false)}>
                  <Button variant="outline" className="w-full justify-center">
                    Login
                  </Button>
                </Link>
                <Link to="/student/login?mode=register" onClick={() => setIsOpen(false)}>
                  <Button className="w-full justify-center bg-[#2563EB] hover:bg-blue-700">Create Account</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
