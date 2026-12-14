import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../context/authContextDef';
import { getRoleDestination, getRoleLabel, isValidUserRole } from '../../utils/roleRouting';
import { Button } from '../ui/Button';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, profile, isLoading, authError, logout, refreshProfile } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 px-4">
        <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
        <h3 className="text-sm font-semibold text-slate-800">Checking authentication...</h3>
        <p className="text-xs text-slate-400">Verifying your campus dining session</p>
      </div>
    );
  }

  if (!user) {
    const redirectUrl = encodeURIComponent(location.pathname + location.search);
    if (location.pathname.startsWith('/admin')) {
      return <Navigate to={`/admin/login?redirect=${redirectUrl}`} replace />;
    }
    if (location.pathname.startsWith('/owner')) {
      return <Navigate to={`/owner/login?redirect=${redirectUrl}`} replace />;
    }
    return <Navigate to={`/student/login?redirect=${redirectUrl}`} replace />;
  }

  if (!profile || profile.id !== user.id) {
    if (authError) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 shadow-subtle p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900">Account Verification Error</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{authError}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Button variant="outline" className="flex-1 text-xs" onClick={refreshProfile}>
                Retry Verification
              </Button>
              <Button
                variant="ghost"
                className="text-xs text-rose-600 hover:bg-rose-50"
                onClick={logout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Log Out
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <h3 className="text-sm font-semibold text-slate-800">Verifying permissions...</h3>
        <p className="text-xs text-slate-400">Confirming account role from database</p>
      </div>
    );
  }

  // Never default an unknown or invalid role to admin or grant access
  if (!isValidUserRole(profile.role)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 shadow-subtle p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900">Invalid Account Role</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your database profile is missing a valid role assignment ({String(profile.role || 'none')}). Access has been blocked for security.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full text-xs text-rose-600 hover:bg-rose-50"
            onClick={logout}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            Log Out
          </Button>
        </div>
      </div>
    );
  }

  const userRole = profile.role;

  // Redirect owner roles cleanly to their exact current status route across /owner*
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    if (
      (userRole === 'owner' || userRole === 'pending_owner' || userRole === 'rejected_owner') &&
      location.pathname.startsWith('/owner')
    ) {
      const target = getRoleDestination(userRole) || '/';
      if (target !== location.pathname) {
        return <Navigate to={target} replace />;
      }
    }

    const homeRoute = getRoleDestination(userRole) || '/';
    const homeLabel = getRoleLabel(userRole);

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-subtle p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              You do not have permission to view this section. This area is restricted to authorized{' '}
              <span className="font-semibold text-slate-800">
                {allowedRoles.map((r) => r.replace('_', ' ')).join(' / ')}
              </span>{' '}
              accounts.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-500 space-y-1 text-left">
            <div className="flex justify-between">
              <span>Logged in as:</span>
              <span className="font-medium text-slate-700 truncate max-w-[180px]">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span>Database role:</span>
              <span className="font-semibold text-blue-600 capitalize">{userRole.replace('_', ' ')}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link to={homeRoute} className="flex-1">
              <Button variant="outline" className="w-full text-xs" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                {homeLabel}
              </Button>
            </Link>
            <Button
              variant="ghost"
              className="text-xs text-slate-500 hover:text-rose-600"
              onClick={logout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Log Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
