import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  MessageSquare,
  Database,
  UserCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { OwnerApplicationsPanel } from '../../components/admin/OwnerApplicationsPanel';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMesses, fetchPrimaryReferenceLocation } from '../../services/databaseService';
import type { Mess, OwnerApplication } from '../../types/database';

export const AdminDashboardPage: React.FC = () => {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [refLocName, setRefLocName] = useState('D. Y. Patil College of Engineering, Akurdi');
  const [pendingAppCount, setPendingAppCount] = useState<number>(0);
  const [approvedOwnerCount, setApprovedOwnerCount] = useState<number>(0);
  const [reviewsCount, setReviewsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboardMetrics = useCallback(async () => {
    setIsLoading(true);

    const [messRes, refRes] = await Promise.all([
      fetchMesses(),
      fetchPrimaryReferenceLocation(),
    ]);

    const messData = messRes.data || [];
    setMesses(messData);
    if (refRes.data?.name) setRefLocName(refRes.data.name);

    if (isSupabaseConfigured) {
      const [appsRes, ownersRes, revRes] = await Promise.all([
        (supabase.from('owner_applications') as any).select('id, status'),
        supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'owner'),
        supabase.from('reviews').select('id', { count: 'exact', head: true }),
      ]);

      if (!appsRes.error && Array.isArray(appsRes.data)) {
        const apps = appsRes.data as Array<Pick<OwnerApplication, 'id' | 'status'>>;
        setPendingAppCount(apps.filter((a) => a.status === 'pending').length);
      }
      if (typeof ownersRes.count === 'number') {
        setApprovedOwnerCount(ownersRes.count);
      }
      if (typeof revRes.count === 'number') {
        setReviewsCount(revRes.count);
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadDashboardMetrics();
    });
    return () => {
      active = false;
    };
  }, [loadDashboardMetrics]);

  const activeMessCount = messes.filter(
    (m) => !m.status || m.status.toLowerCase() === 'active'
  ).length;
  const pendingMessSubmissions = messes.filter(
    (m) => m.status === 'pending_review' || m.verification_status === 'pending'
  ).length;

  return (
    <div className="space-y-8">
      {/* Live Status Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200 shrink-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Database: MessFinder_AI</h2>
              <Badge variant="green" size="sm" dot>Connected</Badge>
            </div>
            <p className="text-xs text-slate-500">
              {messes.length} mess listings ({activeMessCount} active) anchored to {refLocName}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/applications">
            <Button size="sm" variant="outline">
              Owner Applications
            </Button>
          </Link>
          <Link to="/admin/messes">
            <Button size="sm" variant="outline">
              Mess Management
            </Button>
          </Link>
          <Link to="/admin/reviews">
            <Button size="sm">Reviews &amp; Feedback</Button>
          </Link>
        </div>
      </div>

      <PageHeader
        title="Admin Operations Console"
        description="Manage mess owner applications, verify submitted mess listings, and moderate student reviews and feedback."
      />

      {/* Real Database Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-5">
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Messes</span>
            <Store className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">
            {isLoading ? '—' : messes.length}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">
            {pendingMessSubmissions > 0
              ? `${pendingMessSubmissions} awaiting review`
              : 'All records synced'}
          </span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Messes</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">
            {isLoading ? '—' : activeMessCount}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">Live in student directory</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Pending Requests</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-amber-600 mt-2">
            {isLoading ? '—' : pendingAppCount}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">Awaiting approval</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Approved Owners</span>
            <UserCheck className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-blue-600 mt-2">
            {isLoading ? '—' : approvedOwnerCount}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">Verified dining partners</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Review Count</span>
            <MessageSquare className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">
            {isLoading ? '—' : reviewsCount}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">Logged in public.reviews</span>
        </Card>
      </div>

      {/* Interactive Owner Applications Queue */}
      <OwnerApplicationsPanel
        title="Owner Application Management"
        onUpdated={loadDashboardMetrics}
      />

      {/* Remaining Admin Modules (3 Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
              <UserCheck className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Owner Applications</CardTitle>
            <CardDescription>
              Approve or reject pending owner applications with audit history and notifications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/applications">
              <Button variant="outline" size="sm" className="w-full justify-center">
                Open Application Queue
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
              <Store className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Mess Management</CardTitle>
            <CardDescription>
              Edit listings, verify owner submissions, inspect private licence docs, and activate messes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/messes">
              <Button variant="outline" size="sm" className="w-full justify-center">
                Open Mess Directory
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
              <MessageSquare className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Reviews &amp; Feedback</CardTitle>
            <CardDescription>
              Filter and moderate real student ratings and feedback from public.reviews and public.feedback.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/reviews">
              <Button variant="outline" size="sm" className="w-full justify-center">
                Moderate Reviews &amp; Feedback
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
