import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Sparkles, CheckCircle2, XCircle, Loader2, Check } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { Notification as DbNotification } from '../../types/database';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!isSupabaseConfigured || !user?.id) {
      setNotifications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const { data, error: fetchErr } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError(fetchErr.message);
      setNotifications([]);
    } else {
      setNotifications((data || []) as DbNotification[]);
    }
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadNotifications();
    });
    return () => {
      active = false;
    };
  }, [loadNotifications]);

  const markAsRead = async (id: string) => {
    await (supabase.from('notifications') as any).update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllAsRead = async () => {
    if (!user?.id || !isSupabaseConfigured) return;
    await (supabase.from('notifications') as any)
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const getIcon = (type?: string) => {
    switch (type) {
      case 'owner_approved':
      case 'mess_verified':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case 'owner_rejected':
        return <XCircle className="h-4 w-4 text-rose-600" />;
      case 'mess_status_changed':
        return <Sparkles className="h-4 w-4 text-blue-600" />;
      default:
        return <Bell className="h-4 w-4 text-slate-600" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Notifications & Alerts"
        description="Account updates, owner application approvals, and mess verification notices from Supabase."
        badge={
          <Badge variant="blue" size="sm">
            {unreadCount > 0 ? `${unreadCount} Unread` : 'Up to date'}
          </Badge>
        }
        actions={
          unreadCount > 0 ? (
            <Button size="sm" variant="outline" onClick={markAllAsRead}>
              Mark All as Read
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <Card className="p-14 text-center border-slate-200">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading notifications from Supabase...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 bg-rose-50 border-rose-200 text-xs text-rose-700">
          Unable to load notifications: {error}
        </Card>
      ) : notifications.length === 0 ? (
        <Card className="p-12 text-center border-slate-200 space-y-2">
          <Bell className="h-8 w-8 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No Notifications Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Important updates such as Mess Owner application approvals, rejection notices, or mess listing verifications will appear here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`p-4 sm:p-5 transition-all border ${
                !n.is_read ? 'border-blue-200 bg-blue-50/25' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs shrink-0">
                  {getIcon(n.notification_type)}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                    <span className="text-[11px] text-slate-400">
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.message}</p>
                </div>

                {!n.is_read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => markAsRead(n.id)}
                    title="Mark as read"
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                  >
                    Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
