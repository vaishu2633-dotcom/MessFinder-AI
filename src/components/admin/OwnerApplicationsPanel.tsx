import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Store,
  Calendar,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import type { OwnerApplication } from '../../types/database';

interface OwnerApplicationsPanelProps {
  onUpdated?: () => void;
  title?: string;
}

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

export const OwnerApplicationsPanel: React.FC<OwnerApplicationsPanelProps> = ({
  onUpdated,
  title = 'Mess Owner Applications',
}) => {
  const [applications, setApplications] = useState<OwnerApplication[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Reject reason modal state
  const [rejectTarget, setRejectTarget] = useState<OwnerApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectValidationError, setRejectValidationError] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    const { data, error } = await (supabase.from('owner_applications') as any)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      const msg =
        error.code === 'PGRST205' || error.message.toLowerCase().includes('owner_applications')
          ? 'The public.owner_applications table does not exist yet. Apply supabase/migrations/20261214_owner_workflow_and_admin_rls.sql in Supabase SQL Editor.'
          : error.message;
      setLoadError(msg);
      setApplications([]);
    } else {
      setApplications((data || []) as OwnerApplication[]);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void fetchApplications();
    });
    return () => {
      active = false;
    };
  }, [fetchApplications]);

  const counts = useMemo(() => {
    return {
      total: applications.length,
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.owner_name.toLowerCase().includes(q) ||
        app.mess_name.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        (app.campus_area || '').toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchTerm]);

  const handleApprove = async (app: OwnerApplication) => {
    setActionStatus(null);
    setProcessingId(app.id);

    const { error } = await (supabase as any).rpc('admin_review_owner_application', {
      p_application_id: app.id,
      p_decision: 'approved',
      p_rejection_reason: null,
    });

    setProcessingId(null);

    if (error) {
      setActionStatus({
        type: 'error',
        text: `Failed to approve application: ${error.message}`,
      });
      return;
    }

    setActionStatus({
      type: 'success',
      text: `Approved "${app.mess_name}" (${app.owner_name}). Role updated to owner and notification sent.`,
    });
    await fetchApplications();
    onUpdated?.();
  };

  const openRejectModal = (app: OwnerApplication) => {
    setRejectTarget(app);
    setRejectionReason('');
    setRejectValidationError(null);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;

    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setRejectValidationError('Please enter a clear rejection reason for the applicant.');
      return;
    }

    setRejectValidationError(null);
    setActionStatus(null);
    setProcessingId(rejectTarget.id);

    const { error } = await (supabase as any).rpc('admin_review_owner_application', {
      p_application_id: rejectTarget.id,
      p_decision: 'rejected',
      p_rejection_reason: trimmed,
    });

    setProcessingId(null);

    if (error) {
      setRejectValidationError(error.message);
      return;
    }

    const rejectedMess = rejectTarget.mess_name;
    setRejectTarget(null);
    setRejectionReason('');
    setActionStatus({
      type: 'success',
      text: `Rejected application for "${rejectedMess}" and saved the reason.`,
    });
    await fetchApplications();
    onUpdated?.();
  };

  return (
    <div className="space-y-5">
      {/* Application KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5 border-slate-200">
          <p className="text-xs font-medium text-slate-500">Total Applications</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
            {isLoading ? '—' : counts.total}
          </p>
        </Card>
        <Card className="p-4 sm:p-5 border-amber-200 bg-amber-50/30">
          <p className="text-xs font-medium text-amber-800">Pending Review</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1.5">
            {isLoading ? '—' : counts.pending}
          </p>
        </Card>
        <Card className="p-4 sm:p-5 border-emerald-200 bg-emerald-50/30">
          <p className="text-xs font-medium text-emerald-800">Approved Owners</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1.5">
            {isLoading ? '—' : counts.approved}
          </p>
        </Card>
        <Card className="p-4 sm:p-5 border-rose-200 bg-rose-50/30">
          <p className="text-xs font-medium text-rose-800">Rejected</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-rose-600 mt-1.5">
            {isLoading ? '—' : counts.rejected}
          </p>
        </Card>
      </div>

      {/* Main Panel Card */}
      <Card className="border-slate-200 shadow-subtle">
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              <span>{title}</span>
              {counts.pending > 0 && (
                <Badge variant="yellow" size="sm">
                  {counts.pending} Pending
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="mt-1">
              Review new mess owner registration requests, verify details, and approve or reject partner access.
            </CardDescription>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={fetchApplications}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh List
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* Search & Status Filter Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.total})` },
                  { id: 'pending', label: `Pending (${counts.pending})` },
                  { id: 'approved', label: `Approved (${counts.approved})` },
                  { id: 'rejected', label: `Rejected (${counts.rejected})` },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    statusFilter === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="w-full md:w-80">
              <Input
                placeholder="Search by owner name, mess name, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
          </div>

          {actionStatus && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                actionStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {actionStatus.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{actionStatus.text}</span>
            </div>
          )}

          {loadError ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2">
              <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
              <p className="text-sm font-bold text-rose-900">Unable to Load Owner Applications</p>
              <p className="text-xs text-rose-700 max-w-xl mx-auto">{loadError}</p>
            </div>
          ) : isLoading ? (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
              <p className="text-xs text-slate-500">Loading applications from Supabase...</p>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
              <Clock className="h-7 w-7 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No Matching Owner Applications</p>
              <p className="text-xs text-slate-500">
                {applications.length === 0
                  ? 'New mess owner registrations will appear here automatically once submitted.'
                  : 'Try changing your status filter or search keyword.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredApplications.map((app) => {
                const isPending = app.status === 'pending';
                const isApproved = app.status === 'approved';
                const isRejected = app.status === 'rejected';

                return (
                  <div
                    key={app.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isPending
                        ? 'bg-amber-50/20 border-amber-200/90'
                        : isApproved
                        ? 'bg-white border-emerald-200/80'
                        : 'bg-slate-50/70 border-rose-200/80'
                    }`}
                  >
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                            <Store className="h-4 w-4 text-blue-600 shrink-0" />
                            {app.mess_name}
                          </span>
                          <Badge
                            variant={isApproved ? 'green' : isRejected ? 'red' : 'yellow'}
                            size="sm"
                            dot
                          >
                            {app.status.toUpperCase()}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5 truncate">
                            <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-800 truncate">{app.owner_name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{app.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono">{app.phone || 'Not provided'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{app.campus_area || 'Area not specified'}</span>
                          </div>
                        </div>

                        {app.additional_notes && (
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2">
                            <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-slate-700">Notes:</strong> {app.additional_notes}
                            </span>
                          </div>
                        )}

                        {isRejected && app.rejection_reason && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                            <strong>Rejection Reason:</strong> {app.rejection_reason}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Submitted: {app.created_at ? new Date(app.created_at).toLocaleString() : 'Recently'}
                          </span>
                          {app.reviewed_at && (
                            <span>Reviewed: {new Date(app.reviewed_at).toLocaleString()}</span>
                          )}
                        </div>
                      </div>

                      {/* Approve / Reject Controls */}
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {isPending && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              isLoading={processingId === app.id}
                              onClick={() => handleApprove(app)}
                              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            >
                              Approve Application
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={processingId === app.id}
                              onClick={() => openRejectModal(app)}
                              leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            >
                              Reject Application
                            </Button>
                          </>
                        )}
                        {!isPending && (
                          <span className="text-xs font-medium text-slate-500 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200">
                            {isApproved ? 'Access Granted (role: owner)' : 'Declined (role: rejected_owner)'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rejection Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h3 id="reject-modal-title" className="text-lg font-bold text-slate-900">
                Reject Owner Application
              </h3>
              <p className="text-xs text-slate-600">
                Provide a clear reason for rejecting <strong>{rejectTarget.mess_name}</strong> ({rejectTarget.owner_name}). This reason will be visible to the applicant.
              </p>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              {rejectValidationError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {rejectValidationError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="rejection-reason-input" className="block text-xs font-semibold text-slate-700">
                  Rejection Reason *
                </label>
                <textarea
                  id="rejection-reason-input"
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Unable to verify campus mess contact number or address details."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={processingId === rejectTarget.id}
                  onClick={() => setRejectTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  isLoading={processingId === rejectTarget.id}
                >
                  Confirm Rejection
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
