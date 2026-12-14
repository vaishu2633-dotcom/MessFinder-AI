import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role');
  const redirect = searchParams.get('redirect');
  const redirectSuffix = redirect ? `?redirect=${encodeURIComponent(redirect)}` : '';

  if (role === 'owner') {
    return <Navigate to={`/owner/login${redirectSuffix}`} replace />;
  }
  if (role === 'admin') {
    return <Navigate to={`/admin/login${redirectSuffix}`} replace />;
  }
  return <Navigate to={`/student/login${redirectSuffix}`} replace />;
};
