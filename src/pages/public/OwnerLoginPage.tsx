import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Store,
  Mail,
  Lock,
  User,
  Phone,
  Home,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
  LogOut,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDestination, getRoleLabel } from '../../utils/roleRouting';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const OwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, logout, signUp, user, profile, isLoading: isAuthLoading } = useAuth();

  const mode: 'login' | 'register' =
    searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [fullName, setFullName] = useState('');
  const [messName, setMessName] = useState('');
  const [campusArea, setCampusArea] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    status: 'pending' | 'rejected';
    title: string;
    message: string;
  } | null>(null);
  const [applicationSubmitted, setApplicationSubmitted] = useState<{
    needsEmailConfirmation: boolean;
  } | null>(null);

  // Auto-redirect ONLY owner roles visiting Login mode — NEVER redirect Owner portal to /admin
  useEffect(() => {
    if (!isAuthLoading && mode === 'login' && user && profile && !applicationSubmitted) {
      const role = profile.role;
      if (role === 'owner' || role === 'pending_owner' || role === 'rejected_owner') {
        const dest = getRoleDestination(role);
        if (dest) navigate(dest, { replace: true });
      }
    }
  }, [isAuthLoading, mode, user, profile, applicationSubmitted, navigate]);

  const switchMode = (nextMode: 'login' | 'register') => {
    setErrorMessage(null);
    setStatusNotice(null);
    setApplicationSubmitted(null);
    const nextParams = new URLSearchParams(searchParams);
    if (nextMode === 'register') {
      nextParams.set('mode', 'register');
    } else {
      nextParams.delete('mode');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setStatusNotice(null);

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    const { error, userProfile } = await login(email, password);
    setIsSubmitting(false);

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('invalid login credentials')) {
        setErrorMessage('Invalid email or password. Please check your credentials and try again.');
      } else if (lower.includes('email not confirmed')) {
        setErrorMessage('Please confirm your email address before logging in.');
      } else {
        setErrorMessage(error.message);
      }
      return;
    }

    const actualRole = userProfile?.role;

    if (actualRole === 'owner') {
      navigate('/owner', { replace: true });
      return;
    }

    if (actualRole === 'pending_owner') {
      navigate('/owner/pending', { replace: true });
      return;
    }

    if (actualRole === 'rejected_owner') {
      navigate('/owner/rejected', { replace: true });
      return;
    }

    // Isolate portal: NEVER route admins or students to /admin from Owner Login
    await logout();
    if (actualRole === 'admin') {
      setErrorMessage(
        'This account belongs to an Administrator. Please use the Admin Login portal instead.'
      );
    } else if (actualRole === 'student') {
      setErrorMessage(
        'This account belongs to the Student Portal. Please sign in on the Student Portal or submit a Mess Owner application.'
      );
    } else {
      setErrorMessage('Unable to verify Mess Owner role for this account.');
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('Please enter the owner or manager full name.');
      return;
    }
    if (!messName.trim()) {
      setErrorMessage('Please enter your mess or dining facility name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setErrorMessage('Please provide a valid contact number for verification.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Password and Confirm Password do not match.');
      return;
    }

    setIsSubmitting(true);
    const { error, needsEmailConfirmation } = await signUp({
      fullName,
      email,
      password,
      phone,
      role: 'pending_owner',
      messName,
      campusArea,
      notes,
    });
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (needsEmailConfirmation) {
      setApplicationSubmitted({ needsEmailConfirmation: true });
    } else {
      navigate('/owner/pending', { replace: true });
    }
  };

  const activeNonOwnerSession =
    !isAuthLoading &&
    user &&
    profile &&
    profile.role !== 'owner' &&
    profile.role !== 'pending_owner' &&
    profile.role !== 'rejected_owner'
      ? {
          role: profile.role,
          destination: getRoleDestination(profile.role),
          label: getRoleLabel(profile.role),
        }
      : null;

  return (
    <AuthSplitLayout
      roleLabel="Mess Owner Portal"
      roleBadgeText="Dining Partner Access"
      heading="Connect your campus mess with local students."
      subheading="Keep your contact details, daily menus, monthly fees, and food preferences accurate for D. Y. Patil Akurdi students."
      highlights={[
        'Track application verification status: Pending, Approved, or Rejected',
        'Complete guided 6-step onboarding upon Admin approval',
        'View real student ratings and dining reviews',
        'Strict role authorization ensures verified partner listings',
      ]}
      accentTheme="owner"
      imageIndex={1}
      icon={<Store className="h-5 w-5" />}
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            {mode === 'login' ? 'Mess Owner Log in' : 'Request Owner Account'}
          </h1>
          <p className="text-xs text-slate-500">
            {mode === 'login'
              ? 'Sign in to check your application status or manage your approved mess.'
              : 'Apply to list your campus mess. New owner accounts require Admin approval before activation.'}
          </p>
        </div>

        {/* Notice if already signed into Admin/Student instead of hijacking to /admin */}
        {activeNonOwnerSession && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 space-y-2">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <p>
                Signed in as <strong>{user?.email}</strong> (role:{' '}
                <strong className="capitalize">{(activeNonOwnerSession.role || '').replace('_', ' ')}</strong>).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={logout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Log out to switch to Owner Portal
              </Button>
              {activeNonOwnerSession.destination && (
                <Link to={activeNonOwnerSession.destination}>
                  <Button type="button" size="sm" variant="ghost">
                    Go to {activeNonOwnerSession.label}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'login' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Owner Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'register' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Apply as Owner
          </button>
        </div>

        {/* Admin Approval Notice Banner */}
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-amber-950">Admin Approval Required</p>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              New owner applications start with <strong>pending_owner</strong> status and only gain Owner Dashboard onboarding access once approved by an Admin.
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

        {statusNotice && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
              statusNotice.status === 'rejected'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {statusNotice.status === 'rejected' ? (
              <XCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
            ) : (
              <Clock className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">{statusNotice.title}</p>
              <p className="mt-0.5">{statusNotice.message}</p>
            </div>
          </div>
        )}

        {applicationSubmitted ? (
          <div className="p-5 rounded-2xl bg-green-50/70 border border-green-200 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-green-100 text-[#16A34A] flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#0F172A]">Application Submitted (Status: Pending)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your owner request for <strong>{messName}</strong> has been created. Please confirm your email via the verification link first, then log in to view your Pending Approval status.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button size="sm" className="flex-1 justify-center" onClick={() => switchMode('login')}>
                Go to Owner Login
              </Button>
              <Link to="/" className="flex-1">
                <Button variant="outline" size="sm" className="w-full justify-center">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        ) : mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-3.5" noValidate>
            <Input
              label="Registered Email"
              type="email"
              placeholder="owner@messpartner.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="owner-login-password" className="text-sm font-medium text-slate-700">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#2563EB] hover:text-blue-700 font-medium">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="owner-login-password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
              />
            </div>

            <Button
              type="submit"
              className="w-full justify-center bg-amber-600 hover:bg-amber-700 text-white"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Log in as Mess Owner
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-3" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Owner / Manager Full Name"
                placeholder="Ramesh Patil"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftIcon={<User className="h-4 w-4" />}
              />

              <Input
                label="Mess Name"
                placeholder="e.g. Patil Mess & Dining"
                required
                value={messName}
                onChange={(e) => setMessName(e.target.value)}
                leftIcon={<Store className="h-4 w-4" />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Campus Area"
                placeholder="Akurdi / Nigdi"
                value={campusArea}
                onChange={(e) => setCampusArea(e.target.value)}
                leftIcon={<Home className="h-4 w-4" />}
              />

              <Input
                label="Contact Number"
                type="tel"
                placeholder="+91 98765 43210"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftIcon={<Phone className="h-4 w-4" />}
              />
            </div>

            <Input
              label="Email"
              type="email"
              placeholder="owner@messpartner.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Password"
                type="password"
                placeholder="Min 6 characters"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
              />

              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="owner-additional-info" className="text-xs font-medium text-slate-700">
                Additional Information (Optional)
              </label>
              <textarea
                id="owner-additional-info"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cuisine style, monthly fee, pure veg / non-veg..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <Button
              type="submit"
              className="w-full justify-center bg-amber-600 hover:bg-amber-700 text-white"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Submit Owner Application
            </Button>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
};
