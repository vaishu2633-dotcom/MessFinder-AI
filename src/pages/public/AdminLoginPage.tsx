import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';

import { sanitizePortalRedirect } from '../../utils/roleRouting';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, logout, user, profile, isLoading: isAuthLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const redirectUrl = sanitizePortalRedirect(searchParams.get('redirect'), 'admin');

  useEffect(() => {
    if (!isAuthLoading && user && profile && profile.role === 'admin') {
      navigate(redirectUrl, { replace: true });
    }
  }, [isAuthLoading, user, profile, navigate, redirectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Please enter a valid administrator email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your administrator password.');
      return;
    }

    setIsSubmitting(true);
    const { error, userProfile } = await login(email, password);
    setIsSubmitting(false);

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('invalid login credentials')) {
        setErrorMessage('Invalid administrator credentials. Please verify your email and password.');
      } else if (lower.includes('email not confirmed')) {
        setErrorMessage('Please confirm your email address before signing in.');
      } else {
        setErrorMessage(error.message);
      }
      return;
    }

    const actualRole = userProfile?.role;

    if (actualRole !== 'admin') {
      await logout();
      setErrorMessage(
        'Access Denied: This account does not have Administrator authorization. Students and mess owners cannot access the Admin Console.'
      );
      return;
    }

    navigate(redirectUrl, { replace: true });
  };

  return (
    <AuthSplitLayout
      roleLabel="Admin Console"
      roleBadgeText="Restricted Staff Portal"
      heading="Campus Dining Operations & Verification."
      subheading="Authorized platform administrators verify dining partner applications, audit mess listings, and oversee student reviews."
      highlights={[
        'Approve or reject mess owner applications securely',
        'Audit campus mess records and location metadata',
        'Moderate student dining feedback and reviews',
        'Protected by database role verification and RLS policies',
      ]}
      accentTheme="admin"
      imageIndex={2}
      icon={<ShieldCheck className="h-5 w-5" />}
    >
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Admin Console Log in
          </h1>
          <p className="text-xs text-slate-500">
            Sign in with authorized campus administrator credentials.
          </p>
        </div>

        {/* Security Notice (No Public Registration) */}
        <div className="p-3.5 rounded-xl bg-[#0F172A] text-white text-xs flex items-start gap-2.5 shadow-sm">
          <ShieldAlert className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-white">Authorized Administrators Only</p>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Public admin registration is disabled. Only database-verified accounts with the admin role may sign in here.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-xs flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Admin Email"
            type="email"
            placeholder="admin@campus.edu"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-login-password" className="text-sm font-medium text-slate-700">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs text-[#2563EB] hover:text-blue-700 font-medium">
                Forgot password?
              </Link>
            </div>
            <Input
              id="admin-login-password"
              type="password"
              placeholder="Enter administrator password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
          </div>

          <Button
            type="submit"
            className="w-full justify-center bg-[#0F172A] hover:bg-slate-800 text-white"
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Sign in to Admin Dashboard
          </Button>
        </form>

        <p className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-100">
          Need student or mess owner access instead?{' '}
          <Link to="/student/login" className="text-[#2563EB] hover:underline font-medium">
            Student Login
          </Link>{' '}
          •{' '}
          <Link to="/owner/login" className="text-[#2563EB] hover:underline font-medium">
            Owner Login
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
};
