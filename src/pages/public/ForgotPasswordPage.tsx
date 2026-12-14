import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, UtensilsCrossed, AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardContent, CardFooter } from '../../components/ui/Card';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);

    if (isSupabaseConfigured) {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/student/login` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) {
        setErrorMessage(error.message);
        setIsLoading(false);
        return;
      }
    }

    setIsLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="py-16 sm:py-24 px-4 flex items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-2xl bg-blue-600 items-center justify-center text-white shadow-md shadow-blue-500/20 mb-2">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Reset Password
          </h1>
          <p className="text-xs text-slate-500">
            Enter your registered email address to receive password reset instructions.
          </p>
        </div>

        <Card className="border-slate-200 shadow-subtle">
          {submitted ? (
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Check your email</h2>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                We sent password reset instructions to <strong className="text-slate-800">{email}</strong>.
              </p>
              <Link to="/student/login" className="block pt-2">
                <Button variant="outline" className="w-full justify-center">
                  Back to Log in
                </Button>
              </Link>
            </CardContent>
          ) : (
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 pt-6">
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <Input
                  label="Email"
                  type="email"
                  placeholder="student@campus.edu"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4" />}
                />

                <Button
                  type="submit"
                  className="w-full justify-center mt-2"
                  isLoading={isLoading}
                >
                  Send Reset Link
                </Button>
              </CardContent>

              <CardFooter className="flex justify-center border-t border-slate-100">
                <Link
                  to="/student/login"
                  className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Return to Log in
                </Link>
              </CardFooter>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
