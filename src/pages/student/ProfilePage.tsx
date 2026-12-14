import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, School, Sliders, Bookmark, Phone, LogOut } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { loadStudentPreferences, loadSavedMessIds } from '../../services/preferencesService';
import { formatPreferenceDietLabel, type NormalizedPreferences } from '../../utils/recommendationEngine';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();

  const [savedCount, setSavedCount] = useState<number>(0);
  const [prefs, setPrefs] = useState<NormalizedPreferences | null>(null);
  const [hasSavedPrefs, setHasSavedPrefs] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([loadStudentPreferences(user?.id), loadSavedMessIds(user?.id)]).then(
      ([prefRes, savedIds]) => {
        if (!isMounted) return;
        setPrefs(prefRes.preferences);
        setHasSavedPrefs(prefRes.hasSavedPreferences);
        setSavedCount(savedIds.length);
      }
    );
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const handleLogout = async () => {
    await logout();
    navigate('/student/login');
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Student Account';
  const displayEmail = user?.email || profile?.email || 'student@campus.edu';
  const initial = displayName ? displayName[0].toUpperCase() : 'S';

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Student Profile"
        description="Your campus dining profile, saved messes, and active preferences."
        badge={<Badge variant="blue" size="sm" dot>Active Session</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/preferences/intake">
              <Button size="sm" variant="outline" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
                Your Preferences
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={handleLogout}
              className="text-rose-600 hover:bg-rose-50 hover:border-rose-200"
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Log out
            </Button>
          </div>
        }
      />

      <Card className="border-slate-200 shadow-subtle p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="h-20 w-20 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-2xl font-bold shadow-md shadow-blue-500/20 shrink-0">
            {initial}
          </div>

          <div className="space-y-1.5 text-center sm:text-left flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{displayName}</h2>
              <Badge variant="blue" size="sm">Verified Student</Badge>
            </div>
            <p className="text-xs text-slate-600 flex items-center justify-center sm:justify-start gap-1.5">
              <School className="h-3.5 w-3.5 text-blue-600" />
              D. Y. Patil College of Engineering, Akurdi, Pune
            </p>
            <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1.5">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              {displayEmail}
            </p>
            {profile?.phone && (
              <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1.5">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {profile.phone}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 text-center">
          <div>
            <span className="text-2xl font-bold text-slate-900">{savedCount}</span>
            <span className="block text-xs text-slate-400 mt-0.5">Saved Messes</span>
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">14</span>
            <span className="block text-xs text-slate-400 mt-0.5">Verified Local Messes</span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-2xl font-bold text-emerald-600">Active</span>
            <span className="block text-xs text-slate-400 mt-0.5">Account Status</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Preferences Summary */}
        <Card className="p-5 border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Sliders className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Your Dining Preferences</h3>
            </div>
            {hasSavedPrefs && prefs ? (
              <div className="text-xs text-slate-600 space-y-1">
                <p><strong>Diet:</strong> {formatPreferenceDietLabel(prefs.diet)}</p>
                <p><strong>Budget:</strong> ₹{prefs.minBudget} – ₹{prefs.budgetMax} / month</p>
                <p><strong>Spice:</strong> <span className="capitalize">{prefs.spiceTolerance}</span></p>
                <p><strong>Max Distance:</strong> {prefs.maxDistanceKm} km from campus</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                You haven&apos;t configured your dining preferences yet. Set them to get personalized mess matches.
              </p>
            )}
          </div>
          <div className="pt-4">
            <Link to="/preferences/intake">
              <Button size="sm" variant="outline" className="w-full justify-center">
                {hasSavedPrefs ? 'Update Preferences' : 'Set Preferences'}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Saved Messes Shortcut */}
        <Card className="p-5 border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Bookmark className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Your Bookmarked Messes</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              You have {savedCount} mess{savedCount === 1 ? '' : 'es'} saved. Access their details, verified phone numbers, and maps instantly.
            </p>
          </div>
          <div className="pt-4 flex gap-2">
            <Link to="/saved" className="flex-1">
              <Button size="sm" variant="outline" className="w-full justify-center">
                View Saved Messes
              </Button>
            </Link>
            <Link to="/explore" className="flex-1">
              <Button size="sm" variant="primary" className="w-full justify-center">
                Explore Messes
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
