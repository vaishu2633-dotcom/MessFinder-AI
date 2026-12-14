import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

export const SignupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role');

  if (role === 'owner') {
    return <Navigate to="/owner/login?mode=register" replace />;
  }
  if (role === 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return <Navigate to="/student/login?mode=register" replace />;
};
