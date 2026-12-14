import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { XCircle, LogOut, Loader2, Bell, Store } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import type { Notification as DbNotification, OwnerApplication } from '../../types/database';

export const OwnerRejectedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [application, setApplication] = useState<OwnerApplication | null>(null);
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const messName =
    application?.mess_name ||
    (user?.user_metadata?.mess_name as string | undefined) ||
    'Your Campus Mess';

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Mess Owner Application Status"
        description="Administrative review decision for your dining partner application."
        badge={<Badge variant="red" size="sm" dot>Status: Rejected</Badge>}
        actions={
          <Button
            size="sm"
            variant="ghost"
            className="text-rose-600 hover:bg-rose-50"
            onClick={logout}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            Log Out
          </Button>
        }
      />

      {notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs sm:text-sm text-rose-950"
            >
              <Bell className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{n.title}</p>
                <p className="text-xs text-rose-800">{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <Card className="p-12 text-center border-slate-200">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading application status...</p>
        </Card>
      ) : (
        <Card className="border-rose-200 bg-rose-50/40 p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <XCircle className="h-6 w-6" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-lg font-bold text-slate-900">Application Status: Rejected</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Your mess owner registration request for{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Store className="h-3.5 w-3.5" /> {messName}
                </span>{' '}
                was not approved by campus administrators. Access to the Owner Dashboard is restricted to approved owners only.
              </p>

              <div className="p-4 rounded-xl bg-white border border-rose-200 text-xs sm:text-sm text-rose-900">
                <strong>Rejection Reason:</strong>{' '}
                {application?.rejection_reason ||
                  'No detailed reason was recorded. Contact campus dining administration for clarification.'}
              </div>

              {application?.reviewed_at && (
                <p className="text-[11px] text-slate-500">
                  Reviewed on: {new Date(application.reviewed_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to="/" className="flex-1">
              <Button variant="outline" className="w-full text-xs">
                Return to Home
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
