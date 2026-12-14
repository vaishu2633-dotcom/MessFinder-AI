import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Clock,
  AlertCircle,
  ShieldCheck,
  Phone,
  Mail,
  LogOut,
  XCircle,
  Star,
  Loader2,
  Bell,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { OwnerOnboardingWizard } from '../../components/owner/OwnerOnboardingWizard';
import type {
  Menu,
  Mess,
  Notification as DbNotification,
  OwnerApplication,
  OwnerVerificationDocument,
  Review,
} from '../../types/database';

export const OwnerDashboardPage: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const role = profile?.role || 'student';

  const isApprovedOwner = role === 'owner';
  const isPendingOwner = role === 'pending_owner';
  const isRejectedOwner = role === 'rejected_owner';

  const [application, setApplication] = useState<OwnerApplication | null>(null);
  const [selectedMess, setSelectedMess] = useState<Mess | null>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [documents, setDocuments] = useState<OwnerVerificationDocument[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const loadOwnerPortalData = useCallback(async () => {
    if (!user?.id || !isSupabaseConfigured) {
      setIsLoadingData(false);
      return;
    }

    setIsLoadingData(true);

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
        .limit(5),
    ]);

    if (!appRes.error && appRes.data) {
      setApplication(appRes.data as OwnerApplication);
    }
    if (!notifRes.error && notifRes.data) {
      setNotifications(notifRes.data as DbNotification[]);
    }

    if (isApprovedOwner) {
      const [messRes, docsRes] = await Promise.all([
        supabase.from('messes').select('*').eq('owner_id', user.id).limit(1).maybeSingle(),
        (supabase.from('owner_verification_documents') as any)
          .select('*')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      const messRow = (!messRes.error && messRes.data ? (messRes.data as Mess) : null);
      setSelectedMess(messRow);

      if (!docsRes.error && Array.isArray(docsRes.data)) {
        setDocuments(docsRes.data as OwnerVerificationDocument[]);
      }

      if (messRow?.id) {
        const [menuRes, revRes] = await Promise.all([
          supabase.from('menus').select('*').eq('mess_id', messRow.id),
          supabase
            .from('reviews')
            .select('*')
            .eq('mess_id', messRow.id)
            .order('created_at', { ascending: false }),
        ]);

        if (!menuRes.error && menuRes.data) setMenus(menuRes.data as Menu[]);
        if (!revRes.error && revRes.data) setReviews(revRes.data as Review[]);
      }
    }

    setIsLoadingData(false);
  }, [user, isApprovedOwner]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadOwnerPortalData();
    });
    return () => {
      active = false;
    };
  }, [loadOwnerPortalData]);

  const markNotifRead = async (id: string) => {
    await (supabase.from('notifications') as any).update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const submittedMessName =
    application?.mess_name ||
    (user?.user_metadata?.mess_name as string | undefined) ||
    'Your Campus Mess';
  const submittedArea =
    application?.campus_area ||
    (user?.user_metadata?.campus_area as string | undefined) ||
    '';

  return (
    <div className="w-full space-y-6 pb-10">
      {/* Unread / Recent Notifications Strip */}
      {notifications.length > 0 && (
        <div className="space-y-2">
          {notifications
            .filter((n) => !n.is_read)
            .slice(0, 2)
            .map((notif) => (
              <div
                key={notif.id}
                className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-blue-950"
              >
                <div className="flex items-start gap-2.5">
                  <Bell className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{notif.title}</p>
                    <p className="text-xs text-blue-800">{notif.message}</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => markNotifRead(notif.id)}>
                  Mark Read
                </Button>
              </div>
            ))}
        </div>
      )}

      {/* 1. PENDING OWNER */}
      {isPendingOwner && (
        <div className="space-y-6">
          <PageHeader
            title="Mess Owner Application"
            description="Your application to manage a mess listing on MessFinder AI is awaiting Administrator approval."
            badge={<Badge variant="yellow" size="sm" dot>Status: Pending</Badge>}
          />

          <Card className="border-amber-200 bg-amber-50/40 p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900">
                  Application Status: Pending Verification
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Only approved mess owners can create or manage mess listings. Your registration for{' '}
                  <strong>{submittedMessName}</strong> is queued in the Admin review panel.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-amber-200/80 shadow-xs space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Submitted Application Summary
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Mess: <strong className="text-slate-900">{submittedMessName}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{application?.email || user?.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{application?.phone || profile?.phone || 'Not provided'}</span>
                </div>
                {submittedArea && (
                  <div>Area: <strong className="text-slate-800">{submittedArea}</strong></div>
                )}
                {application?.created_at && (
                  <div>Applied: {new Date(application.created_at).toLocaleDateString()}</div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link to="/explore" className="flex-1">
                <Button variant="outline" className="w-full justify-center text-xs">
                  Browse Public Mess Directory
                </Button>
              </Link>
              <Button
                variant="ghost"
                className="text-xs text-slate-500 hover:text-rose-600"
                onClick={logout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Log Out
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 2. REJECTED OWNER */}
      {isRejectedOwner && (
        <div className="space-y-6">
          <PageHeader
            title="Mess Owner Application"
            description="Administrative review status for your dining partner application."
            badge={<Badge variant="red" size="sm" dot>Status: Rejected</Badge>}
          />

          <Card className="border-rose-200 bg-rose-50/40 p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <XCircle className="h-6 w-6" />
              </div>
              <div className="space-y-2 flex-1">
                <h3 className="text-lg font-bold text-slate-900">
                  Application Status: Rejected
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Your mess owner registration request for <strong>{submittedMessName}</strong> was not approved by campus administrators.
                </p>

                {application?.rejection_reason && (
                  <div className="p-4 rounded-xl bg-white border border-rose-200 text-xs sm:text-sm text-rose-900">
                    <strong>Reason Recorded by Admin:</strong> {application.rejection_reason}
                  </div>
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
                className="text-xs text-slate-500 hover:text-rose-600"
                onClick={logout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Log Out
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 3. APPROVED OWNER PORTAL & 6-STEP GUIDED ONBOARDING */}
      {isApprovedOwner && (
        <div className="space-y-6">
          <PageHeader
            title="Mess Owner Dashboard & Onboarding"
            description="Complete your mess profile, location pin, verification documents, food menu, and pricing."
            badge={<Badge variant="green" size="sm" dot>Status: Approved Partner</Badge>}
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Log Out
              </Button>
            }
          />

          {isLoadingData ? (
            <Card className="p-14 text-center border-slate-200">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
              <p className="text-xs text-slate-500 mt-2">Loading your owner profile &amp; onboarding progress...</p>
            </Card>
          ) : (
            <>
              {/* Overview Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 lg:gap-6">
                <Card className="p-6 border-slate-200">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 font-medium">
                    <span>Partner Approval</span>
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-2.5">Approved</p>
                  <span className="text-xs text-slate-500 mt-1 block">
                    {selectedMess?.name || submittedMessName}
                  </span>
                </Card>

                <Card className="p-6 border-slate-200">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 font-medium">
                    <span>Listing Publication Status</span>
                    <Store className="h-5 w-5 text-blue-600" />
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2.5 capitalize">
                    {selectedMess
                      ? selectedMess.status === 'active' && selectedMess.verification_status === 'verified'
                        ? 'Live & Verified'
                        : selectedMess.status === 'pending_review'
                        ? 'Pending Admin Review'
                        : selectedMess.status || 'Draft'
                      : 'Onboarding Required'}
                  </p>
                  <span className="text-xs text-slate-500 mt-1 block">
                    {selectedMess?.verification_status === 'verified'
                      ? 'Visible to all students'
                      : 'Published after Admin verification'}
                  </span>
                </Card>

                <Card className="p-6 border-slate-200">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 font-medium">
                    <span>Student Reviews</span>
                    <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-blue-600 mt-2.5">
                    {selectedMess?.public_rating ? `${selectedMess.public_rating.toFixed(1)} / 5` : `${reviews.length}`}
                  </p>
                  <span className="text-xs text-slate-500 mt-1 block">
                    {reviews.length} logged student review(s)
                  </span>
                </Card>
              </div>

              {/* 6-Step Guided Onboarding Wizard */}
              <OwnerOnboardingWizard
                userId={user!.id}
                userEmail={user?.email || ''}
                application={application}
                existingMess={selectedMess}
                initialMenus={menus}
                initialDocs={documents}
                onSaved={loadOwnerPortalData}
              />

              {/* Real Student Reviews */}
              {selectedMess && (
                <Card className="border-slate-200 shadow-subtle">
                  <CardHeader>
                    <CardTitle className="text-base">Student Reviews — {selectedMess.name}</CardTitle>
                    <CardDescription>Real student ratings and comments logged in Supabase public.reviews.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {reviews.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">
                        No student reviews have been logged for this mess yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {reviews.map((rev) => (
                          <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800">Student Review</span>
                              <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                {(rev.overall_rating || rev.rating || 0).toFixed(1)} / 5
                              </span>
                            </div>
                            {rev.comment && <p className="text-slate-600">{rev.comment}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* 4. Non-Owner Fallback */}
      {!isApprovedOwner && !isPendingOwner && !isRejectedOwner && (
        <Card className="border-slate-200 p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Mess Owner Portal</h2>
          <p className="text-xs text-slate-600 max-w-sm mx-auto">
            Only approved Mess Owner accounts manage dining listings here.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/owner/login?mode=register">
              <Button size="sm">Request Owner Account</Button>
            </Link>
            <Link to={role === 'admin' ? '/admin' : '/dashboard'}>
              <Button variant="outline" size="sm">
                Back to {role === 'admin' ? 'Admin Console' : 'Student Dashboard'}
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
};
