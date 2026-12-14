import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Edit3,
  Power,
  FileText,
  ExternalLink,
  X,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMesses } from '../../services/databaseService';
import { classifyMessDiet, formatDietTypeLabel } from '../../utils/recommendationEngine';
import type { Mess, OwnerVerificationDocument } from '../../types/database';

type StatusFilter = 'all' | 'active' | 'pending_review' | 'draft' | 'inactive';

export const MessManagementPage: React.FC = () => {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [docsByMess, setDocsByMess] = useState<Map<string, OwnerVerificationDocument[]>>(new Map());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Edit / Inspection Modal state
  const [editingMess, setEditingMess] = useState<Mess | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editMonthlyPrice, setEditMonthlyPrice] = useState('');
  const [editPerMealPrice, setEditPerMealPrice] = useState('');
  const [editVegNonVeg, setEditVegNonVeg] = useState('');
  const [editCuisine, setEditCuisine] = useState('');
  const [editSpiceLevel, setEditSpiceLevel] = useState('');
  const [editServiceType, setEditServiceType] = useState('');
  const [editStatus, setEditStatus] = useState('active');
  const [editVerificationStatus, setEditVerificationStatus] = useState('verified');
  const [editDescription, setEditDescription] = useState('');
  const [isSavingModal, setIsSavingModal] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const { data, error: fetchErr } = await fetchMesses();
    if (fetchErr) {
      setError(fetchErr.message);
      setIsLoading(false);
      return;
    }

    setMesses(data || []);

    if (isSupabaseConfigured) {
      const { data: docsData } = await (supabase.from('owner_verification_documents') as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (Array.isArray(docsData)) {
        const map = new Map<string, OwnerVerificationDocument[]>();
        for (const doc of docsData as OwnerVerificationDocument[]) {
          const key = doc.mess_id || doc.owner_id;
          const list = map.get(key) || [];
          list.push(doc);
          map.set(key, list);
        }
        setDocsByMess(map);
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAll();
    });
    return () => {
      active = false;
    };
  }, [loadAll]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messes.filter((m) => {
      const currentStatus = (m.status || 'active').toLowerCase();
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.cuisine && m.cuisine.toLowerCase().includes(q)) ||
        (m.address && m.address.toLowerCase().includes(q)) ||
        (m.phone && m.phone.toLowerCase().includes(q))
      );
    });
  }, [messes, search, statusFilter]);

  const openEditModal = (m: Mess) => {
    setEditingMess(m);
    setEditName(m.name || '');
    setEditPhone(m.phone || '');
    setEditEmail(m.email || '');
    setEditAddress(m.address || '');
    setEditMonthlyPrice(typeof m.monthly_price === 'number' ? String(m.monthly_price) : '');
    setEditPerMealPrice(typeof m.per_meal_price === 'number' ? String(m.per_meal_price) : '');
    setEditVegNonVeg(m.veg_nonveg || '');
    setEditCuisine(m.cuisine || '');
    setEditSpiceLevel(m.spice_level || '');
    setEditServiceType(m.service_type || '');
    setEditStatus(m.status || 'active');
    setEditVerificationStatus(m.verification_status || 'pending');
    setEditDescription(m.description || '');
    setActionBanner(null);
  };

  const notifyMessOwner = async (ownerId: string | undefined, title: string, message: string, type: string) => {
    if (!ownerId || !isSupabaseConfigured) return;
    await (supabase.from('notifications') as any).insert({
      user_id: ownerId,
      title,
      message,
      notification_type: type,
      is_read: false,
    });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMess) return;
    if (!editName.trim()) {
      setActionBanner({ type: 'error', text: 'Mess name cannot be empty.' });
      return;
    }

    setIsSavingModal(true);
    setActionBanner(null);

    const payload: Record<string, unknown> = {
      name: editName.trim(),
      phone: editPhone.trim() || null,
      email: editEmail.trim() || null,
      address: editAddress.trim() || null,
      monthly_price: editMonthlyPrice ? Number(editMonthlyPrice) : null,
      per_meal_price: editPerMealPrice ? Number(editPerMealPrice) : null,
      veg_nonveg: editVegNonVeg || null,
      cuisine: editCuisine.trim() || null,
      spice_level: editSpiceLevel || null,
      service_type: editServiceType.trim() || null,
      status: editStatus,
      verification_status: editVerificationStatus,
      description: editDescription.trim() || null,
      updated_at: new Date().toISOString(),
    };

    if (editVerificationStatus === 'verified') {
      payload.last_verified_at = new Date().toISOString();
    }

    const { error: updateErr } = await (supabase.from('messes') as any)
      .update(payload)
      .eq('id', editingMess.id);

    setIsSavingModal(false);

    if (updateErr) {
      setActionBanner({ type: 'error', text: `Failed saving mess: ${updateErr.message}` });
      return;
    }

    if (editingMess.owner_id && editStatus === 'active' && editVerificationStatus === 'verified') {
      await notifyMessOwner(
        editingMess.owner_id,
        'Mess Listing Verified & Published',
        `Your mess "${editName.trim()}" has been verified by an Admin and is now live in student search.`,
        'mess_verified'
      );
    }

    setEditingMess(null);
    setActionBanner({ type: 'success', text: `Saved updates for "${editName.trim()}".` });
    await loadAll();
  };

  const handleQuickStatusAction = async (
    mess: Mess,
    nextStatus: 'active' | 'inactive',
    nextVerification?: 'verified' | 'rejected'
  ) => {
    setBusyId(mess.id);
    setActionBanner(null);

    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    if (nextVerification) {
      updatePayload.verification_status = nextVerification;
      if (nextVerification === 'verified') {
        updatePayload.last_verified_at = new Date().toISOString();
      }
    }

    const { error: err } = await (supabase.from('messes') as any)
      .update(updatePayload)
      .eq('id', mess.id);

    setBusyId(null);

    if (err) {
      setActionBanner({ type: 'error', text: `Database error: ${err.message}` });
      return;
    }

    if (mess.owner_id) {
      if (nextStatus === 'active' && nextVerification === 'verified') {
        await notifyMessOwner(
          mess.owner_id,
          'Mess Listing Published',
          `Great news! Your mess "${mess.name}" passed review and is now active for students.`,
          'mess_verified'
        );
      } else if (nextStatus === 'inactive') {
        await notifyMessOwner(
          mess.owner_id,
          'Mess Listing Deactivated',
          `Your mess "${mess.name}" was set to inactive by administration.`,
          'mess_status_changed'
        );
      }
    }

    setActionBanner({
      type: 'success',
      text: `${mess.name} updated to ${nextStatus}${nextVerification ? ` (${nextVerification})` : ''}.`,
    });
    await loadAll();
  };

  const handleViewPrivateDoc = async (doc: OwnerVerificationDocument) => {
    const { data, error: urlErr } = await supabase.storage
      .from('owner-documents')
      .createSignedUrl(doc.file_path, 60);

    if (urlErr || !data?.signedUrl) {
      setActionBanner({
        type: 'error',
        text: `Unable to open private document (${urlErr?.message || 'Storage policy required'}).`,
      });
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleReviewDocument = async (
    doc: OwnerVerificationDocument,
    status: 'verified' | 'rejected'
  ) => {
    const { data: authData } = await supabase.auth.getUser();
    const { error: docErr } = await (supabase.from('owner_verification_documents') as any)
      .update({
        verification_status: status,
        reviewed_by: authData.user?.id || null,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', doc.id);

    if (docErr) {
      setActionBanner({ type: 'error', text: `Unable to update document status: ${docErr.message}` });
      return;
    }
    setActionBanner({ type: 'success', text: `Document "${doc.file_name}" marked ${status}.` });
    await loadAll();
  };

  const editingDocs = editingMess
    ? docsByMess.get(editingMess.id) || (editingMess.owner_id ? docsByMess.get(editingMess.owner_id) || [] : [])
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Management"
        description="Inspect, edit, verify, and activate/deactivate campus mess records in Supabase public.messes."
        badge={<Badge variant="blue" size="sm">{messes.length} Database Records</Badge>}
      />

      {actionBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 ${
            actionBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {actionBanner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{actionBanner.text}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Messes' },
              { id: 'active', label: 'Active' },
              { id: 'pending_review', label: 'Pending Review' },
              { id: 'draft', label: 'Drafts' },
              { id: 'inactive', label: 'Inactive' },
            ] as Array<{ id: StatusFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="w-full lg:w-80">
            <Input
              placeholder="Search mess name, address, phone, cuisine..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">
            {filtered.length} / {messes.length}
          </span>
        </div>
      </div>

      {isLoading ? (
        <Card className="p-16 text-center border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading mess records from Supabase...</p>
        </Card>
      ) : error ? (
        <Card className="p-8 bg-rose-50 border-rose-200 text-center space-y-2">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-xs text-rose-700 font-medium">{error}</p>
        </Card>
      ) : (
        <Card className="border-slate-200 shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase font-semibold">
                  <th className="p-4">Mess Name &amp; Cuisine</th>
                  <th className="p-4">Contact &amp; Location</th>
                  <th className="p-4">Food Type</th>
                  <th className="p-4">Monthly Rate</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Status &amp; Verification</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => {
                  const rating = m.public_rating ?? m.rating;
                  const dietType = classifyMessDiet(m);
                  const currentStatus = (m.status || 'active').toLowerCase();
                  const isActive = currentStatus === 'active';
                  const isPendingReview = currentStatus === 'pending_review';
                  const docs = docsByMess.get(m.id) || (m.owner_id ? docsByMess.get(m.owner_id) || [] : []);

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 text-sm">{m.name}</div>
                        <div className="text-slate-500 text-[11px]">{m.cuisine || 'Cuisine not listed'}</div>
                        {docs.length > 0 && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                            <FileText className="h-3 w-3" /> {docs.length} verification doc(s)
                          </span>
                        )}
                      </td>
                      <td className="p-4 max-w-xs">
                        <div className="text-slate-700 truncate">{m.address || 'Not listed'}</div>
                        <div className="text-slate-400 font-mono text-[11px]">{m.phone || 'No phone listed'}</div>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={
                            dietType === 'veg'
                              ? 'green'
                              : dietType === 'non_veg'
                              ? 'red'
                              : dietType === 'both'
                              ? 'yellow'
                              : 'slate'
                          }
                          size="sm"
                        >
                          {formatDietTypeLabel(dietType)}
                        </Badge>
                      </td>
                      <td className="p-4 font-semibold text-slate-900">
                        {typeof m.monthly_price === 'number' && m.monthly_price >= 500
                          ? `₹${m.monthly_price}`
                          : <span className="text-slate-400 font-normal">Not listed</span>}
                      </td>
                      <td className="p-4">
                        {rating ? (
                          <div className="flex items-center gap-1 font-bold text-amber-900">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            <span>{rating.toFixed(1)}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="p-4 space-y-1">
                        <Badge variant={isActive ? 'green' : isPendingReview ? 'yellow' : 'slate'} size="sm" dot>
                          {m.status || 'active'}
                        </Badge>
                        {m.verification_status && (
                          <div className="text-[10px] text-slate-500 capitalize">
                            Verification: <strong>{m.verification_status}</strong>
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(m)}
                            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                          >
                            Edit / View
                          </Button>
                          {isPendingReview || m.verification_status !== 'verified' ? (
                            <Button
                              size="sm"
                              variant="primary"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              isLoading={busyId === m.id}
                              onClick={() => handleQuickStatusAction(m, 'active', 'verified')}
                              leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                            >
                              Verify &amp; Publish
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant={isActive ? 'ghost' : 'secondary'}
                              isLoading={busyId === m.id}
                              onClick={() =>
                                handleQuickStatusAction(m, isActive ? 'inactive' : 'active')
                              }
                              leftIcon={<Power className="h-3.5 w-3.5" />}
                            >
                              {isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Edit & Verification Drawer Modal */}
      {editingMess && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Mess &amp; Verification</h3>
                <p className="text-xs text-slate-500">ID: {editingMess.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMess(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Private Owner Documents Section */}
            {editingDocs.length > 0 && (
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Owner Verification Documents (Private Bucket)
                </h4>
                <div className="space-y-2">
                  {editingDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{doc.file_name}</p>
                        <p className="text-[11px] text-slate-500">
                          Type: {doc.document_type} • Status:{' '}
                          <strong className="capitalize">{doc.verification_status}</strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() => handleViewPrivateDoc(doc)}
                          rightIcon={<ExternalLink className="h-3 w-3" />}
                        >
                          Signed View
                        </Button>
                        {doc.verification_status !== 'verified' && (
                          <Button
                            size="sm"
                            type="button"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => handleReviewDocument(doc, 'verified')}
                          >
                            Mark Verified
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Mess Name" required value={editName} onChange={(e) => setEditName(e.target.value)} />
                <Input label="Contact Phone" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Email" type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
                <Input label="Cuisine" value={editCuisine} onChange={(e) => setEditCuisine(e.target.value)} />
              </div>

              <Input label="Address" value={editAddress} onChange={(e) => setEditAddress(e.target.value)} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Monthly Price (₹)"
                  type="number"
                  value={editMonthlyPrice}
                  onChange={(e) => setEditMonthlyPrice(e.target.value)}
                />
                <Input
                  label="Per Meal Price (₹)"
                  type="number"
                  value={editPerMealPrice}
                  onChange={(e) => setEditPerMealPrice(e.target.value)}
                />
                <Input label="Service Type" value={editServiceType} onChange={(e) => setEditServiceType(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Food Type</label>
                  <select
                    value={editVegNonVeg}
                    onChange={(e) => setEditVegNonVeg(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Not specified</option>
                    <option value="veg">Pure Veg</option>
                    <option value="both">Veg &amp; Non-Veg</option>
                    <option value="non-veg">Non-Veg</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Spice Level</label>
                  <select
                    value={editSpiceLevel}
                    onChange={(e) => setEditSpiceLevel(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Not specified</option>
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Listing Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="draft">Draft</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Verification</label>
                  <select
                    value={editVerificationStatus}
                    onChange={(e) => setEditVerificationStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setEditingMess(null)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={isSavingModal} leftIcon={<Save className="h-4 w-4" />}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
