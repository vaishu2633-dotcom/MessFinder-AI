import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Store, Mail, Phone, LogOut, Loader2, Bell, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import type { Notification as DbNotification, OwnerApplication } from '../../types/database';

export const OwnerPendingPage: React.FC = () => {
  const { user, profile, logout, refreshProfile } = useAuth();
  const [application, setApplication] = useState<OwnerApplication | null>(null);
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id || !isSupabaseConfigured) {
        if (active) setIsLoading(false);
        return;
      }

      const [appRes, notifRes] = await Promise.all([
        (supabase.from('owner_applications') as any)
          .select('*')
          .eq('owner_id', user.id)
          .maybeSingle(),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(3),
      ]);

      if (!active) return;
      if (!appRes.error && appRes.data) setApplication(appRes.data as OwnerApplication);
      if (!notifRes.error && notifRes.data) setNotifications(notifRes.data as DbNotification[]);
      setIsLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, [user]);

  const handleRefreshStatus = async () => {
    setIsCheckingStatus(true);
    await refreshProfile();
    setIsCheckingStatus(false);
  };

  const messName =
    application?.mess_name ||
    (user?.user_metadata?.mess_name as string | undefined) ||
    'Your Campus Mess';
  const campusArea =
    application?.campus_area ||
    (user?.user_metadata?.campus_area as string | undefined) ||
    '';

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Mess Owner Application Pending"
        description="Your partner request has been saved and is awaiting Administrator verification before you can manage mess listings."
        badge={<Badge variant="yellow" size="sm" dot>Status: Pending Approval</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              isLoading={isCheckingStatus}
              onClick={handleRefreshStatus}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Check Status
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-rose-600 hover:bg-rose-50"
              onClick={logout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Log Out
            </Button>
          </div>
        }
      />

      {notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-start gap-2.5 text-xs sm:text-sm text-blue-950"
            >
              <Bell className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{n.title}</p>
                <p className="text-xs text-blue-800">{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <Card className="p-12 text-center border-slate-200">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading application status from Supabase...</p>
        </Card>
      ) : (
        <Card className="border-amber-200 bg-amber-50/40 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                Application Status: Pending Admin Verification
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Only approved Mess Owners can access the Owner Onboarding and Mess Management dashboard. Once an Admin approves{' '}
                <strong>{messName}</strong>, click <strong>Check Status</strong> or log in again to begin onboarding.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-amber-200/80 shadow-xs space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Submitted Application Record
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Mess: <strong className="text-slate-900">{messName}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{application?.email || user?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{application?.phone || profile?.phone || 'Not provided'}</span>
              </div>
              {campusArea && (
                <div>Campus Area: <strong className="text-slate-800">{campusArea}</strong></div>
              )}
              {application?.created_at && (
                <div>Submitted: {new Date(application.created_at).toLocaleString()}</div>
              )}
            </div>

            {application?.additional_notes && (
              <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                <strong>Additional Notes:</strong> {application.additional_notes}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link to="/explore" className="flex-1">
              <Button variant="outline" className="w-full justify-center text-xs">
                Browse Public Mess Directory
              </Button>
            </Link>
            <Button
              variant="ghost"
              className="text-xs text-slate-600 hover:text-rose-600"
              onClick={logout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Log Out
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
