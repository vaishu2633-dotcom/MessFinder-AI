import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Info,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import {
  getRoleDestination,
  getRoleLabel,
  sanitizePortalRedirect,
} from '../../utils/roleRouting';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const StudentLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, logout, signUp, user, profile, isLoading: isAuthLoading } = useAuth();

  const mode: 'login' | 'register' =
    searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  const safeRedirectUrl = sanitizePortalRedirect(searchParams.get('redirect'), 'student');

  // Auto-redirect ONLY authenticated students visiting Login mode (never redirect to /admin)
  useEffect(() => {
    if (!isAuthLoading && mode === 'login' && user && profile?.role === 'student') {
      navigate(safeRedirectUrl, { replace: true });
    }
  }, [isAuthLoading, mode, user, profile, navigate, safeRedirectUrl]);

  const switchMode = (nextMode: 'login' | 'register') => {
    setErrorMessage(null);
    setSuccessInfo(null);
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
    setSuccessInfo(null);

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
        setErrorMessage('Please confirm your email address via the link sent to your inbox before logging in.');
      } else {
        setErrorMessage(error.message);
      }
      return;
    }

    const role = userProfile?.role;

    if (role === 'student') {
      navigate(safeRedirectUrl, { replace: true });
      return;
    }

    // Isolate portal: Student login must NEVER silently route to Admin or Owner dashboards
    await logout();
    if (role === 'admin') {
      setErrorMessage(
        'This account is registered as an Administrator. Please sign in through the Admin Login portal.'
      );
    } else if (role === 'owner' || role === 'pending_owner' || role === 'rejected_owner') {
      setErrorMessage(
        'This account is registered as a Mess Owner. Please sign in through the Mess Owner Login portal.'
      );
    } else {
      setErrorMessage('Account role could not be verified as Student. Please contact support.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessInfo(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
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
      role: 'student',
    });
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (needsEmailConfirmation) {
      setSuccessInfo(
        'Student account created! A verification link has been sent to your email. Please confirm your email before logging in.'
      );
      setPassword('');
      setConfirmPassword('');
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('mode');
      setSearchParams(nextParams, { replace: true });
    } else {
      navigate(safeRedirectUrl, { replace: true });
    }
  };

  const activeNonStudentPortal =
    !isAuthLoading && user && profile && profile.role !== 'student'
      ? {
          role: profile.role,
          destination: getRoleDestination(profile.role),
          label: getRoleLabel(profile.role),
        }
      : null;

  return (
    <AuthSplitLayout
      roleLabel="Student Portal"
      roleBadgeText="Student Dining Hub"
      heading="Find daily meals that match your taste & budget."
      subheading="Join students near D. Y. Patil College of Engineering exploring campus messes with weighted preference matching."
      highlights={[
        'Save dietary, spice, cuisine & monthly budget preferences',
        'Get transparent weighted mess match scores',
        'Chat with AI Dining Assistant grounded in database records',
        'Save favorite messes and submit student dining reviews',
      ]}
      accentTheme="student"
      imageIndex={0}
      icon={<GraduationCap className="h-5 w-5" />}
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            {mode === 'login' ? 'Student Log in' : 'Create Student Account'}
          </h1>
          <p className="text-xs text-slate-500">
            {mode === 'login'
              ? 'Sign in with your student credentials to access Student Dashboard.'
              : 'Create your student account to save preferences and get personalized recommendations.'}
          </p>
        </div>

        {/* If currently signed into another role (e.g. Admin or Owner), offer clean logout instead of hijacking to /admin */}
        {activeNonStudentPortal && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-2">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
              <p>
                You are currently signed in as <strong>{user?.email}</strong> (role:{' '}
                <strong className="capitalize">{(activeNonStudentPortal.role || '').replace('_', ' ')}</strong>).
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
                Log out to use Student Portal
              </Button>
              {activeNonStudentPortal.destination && (
                <Link to={activeNonStudentPortal.destination}>
                  <Button type="button" size="sm" variant="ghost">
                    Go to {activeNonStudentPortal.label}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Mode Toggle Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'login' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'register' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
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

        {successInfo && (
          <div
            role="status"
            className="p-3 rounded-xl bg-green-50 border border-green-200 text-[#16A34A] text-xs flex items-start gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successInfo}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-3.5" noValidate>
            <Input
              label="Email"
              type="email"
              placeholder="student@campus.edu"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="student-login-password" className="text-sm font-medium text-slate-700">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#2563EB] hover:text-blue-700 font-medium">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="student-login-password"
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
              className="w-full justify-center bg-[#2563EB] hover:bg-blue-700"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Log in as Student
            </Button>

            <p className="text-center text-xs text-slate-500 pt-1">
              New student here?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-[#2563EB] font-semibold hover:underline"
              >
                Create your account
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3" noValidate>
            <Input
              label="Full Name"
              placeholder="Aryan Sharma"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="h-4 w-4" />}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email"
                type="email"
                placeholder="student@campus.edu"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
              />

              <Input
                label="Phone Number (Optional)"
                type="tel"
                placeholder="+91 98765 43210"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftIcon={<Phone className="h-4 w-4" />}
              />
            </div>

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

            <Button
              type="submit"
              className="w-full justify-center bg-[#2563EB] hover:bg-blue-700 mt-1"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Create your account
            </Button>

            <p className="text-center text-xs text-slate-500 pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-[#2563EB] font-semibold hover:underline"
              >
                Log in instead
              </button>
            </p>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
};
