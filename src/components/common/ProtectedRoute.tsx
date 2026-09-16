import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const ProtectedRoute: React.FC = () => {
  const { user, isLoading } = useAuth();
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
    // Redirect unauthenticated students to login with original destination
    const redirectUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectUrl}`} replace />;
  }

  return <Outlet />;
};
