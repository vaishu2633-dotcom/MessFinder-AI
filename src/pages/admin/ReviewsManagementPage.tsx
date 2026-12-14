import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Star,
  Loader2,
  MessageSquare,
  Search,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchMesses } from '../../services/databaseService';
import type { Feedback, Review } from '../../types/database';

interface ReviewWithMess extends Review {
  messName: string;
}

interface FeedbackWithMess extends Feedback {
  messName: string;
}

export const ReviewsManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'reviews' | 'feedback'>('reviews');
  const [reviews, setReviews] = useState<ReviewWithMess[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackWithMess[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState<'all' | 'high' | 'low'>('all');
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const { data: messData } = await fetchMesses();
    const messMap = new Map((messData || []).map((m) => [m.id, m.name]));

    if (isSupabaseConfigured) {
      const [revRes, fbRes] = await Promise.all([
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('feedback').select('*').order('created_at', { ascending: false }),
      ]);

      if (revRes.error) {
        setError(revRes.error.message);
      } else {
        setReviews(
          ((revRes.data || []) as Review[]).map((r) => ({
            ...r,
            messName: messMap.get(r.mess_id) || 'Campus Mess',
          }))
        );
      }

      if (!fbRes.error && fbRes.data) {
        setFeedbackList(
          (fbRes.data as Feedback[]).map((f) => ({
            ...f,
            messName: f.mess_id ? messMap.get(f.mess_id) || 'Campus Mess' : 'General Platform',
          }))
        );
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const filteredReviews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reviews.filter((r) => {
      const score = r.overall_rating || r.rating || 0;
      if (ratingFilter === 'high' && score < 4) return false;
      if (ratingFilter === 'low' && score >= 4) return false;
      if (!q) return true;
      return (
        r.messName.toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q) ||
        r.user_id.toLowerCase().includes(q)
      );
    });
  }, [reviews, searchTerm, ratingFilter]);

  const filteredFeedback = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return feedbackList.filter((f) => {
      const st = (f.status || 'pending').toLowerCase();
      if (feedbackStatusFilter !== 'all' && st !== feedbackStatusFilter) return false;
      if (!q) return true;
      return (
        f.messName.toLowerCase().includes(q) ||
        (f.message || '').toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q)
      );
    });
  }, [feedbackList, searchTerm, feedbackStatusFilter]);

  const handleDeleteReview = async (reviewId: string) => {
    setBusyId(reviewId);
    setBanner(null);

    const { error: delErr } = await supabase.from('reviews').delete().eq('id', reviewId);
    setBusyId(null);

    if (delErr) {
      setBanner({ type: 'error', text: `Unable to delete review: ${delErr.message}` });
      return;
    }

    setBanner({ type: 'success', text: 'Review deleted from Supabase public.reviews.' });
    await loadData();
  };

  const handleFeedbackStatus = async (item: FeedbackWithMess, nextStatus: 'reviewed' | 'resolved') => {
    setBusyId(item.id);
    setBanner(null);

    const { error: updErr } = await (supabase.from('feedback') as any)
      .update({ status: nextStatus })
      .eq('id', item.id);

    setBusyId(null);

    if (updErr) {
      setBanner({ type: 'error', text: `Unable to update feedback status: ${updErr.message}` });
      return;
    }

    setBanner({ type: 'success', text: `Feedback marked as ${nextStatus}.` });
    await loadData();
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    setBusyId(feedbackId);
    setBanner(null);

    const { error: delErr } = await supabase.from('feedback').delete().eq('id', feedbackId);
    setBusyId(null);

    if (delErr) {
      setBanner({ type: 'error', text: `Unable to delete feedback: ${delErr.message}` });
      return;
    }

    setBanner({ type: 'success', text: 'Feedback deleted from database.' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Student Feedback"
        description="Search, filter, and moderate real student ratings and feedback from Supabase."
        badge={
          <Badge variant="blue" size="sm">
            {reviews.length} Reviews • {feedbackList.length} Feedback
          </Badge>
        }
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Tabs + Search + Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-subtle space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'reviews' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Student Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('feedback')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'feedback' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Feedback Reports ({feedbackList.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'reviews' ? (
              <select
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value as 'all' | 'high' | 'low')}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="all">All Ratings</option>
                <option value="high">4+ Stars</option>
                <option value="low">Below 4 Stars</option>
              </select>
            ) : (
              <select
                value={feedbackStatusFilter}
                onChange={(e) => setFeedbackStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="resolved">Resolved</option>
              </select>
            )}

            <div className="w-full sm:w-72">
              <Input
                placeholder="Search mess, comment, category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Card className="p-16 text-center border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading reviews &amp; feedback from database...</p>
        </Card>
      ) : error ? (
        <Card className="p-8 bg-rose-50 border-rose-200 text-center space-y-2">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-xs text-rose-700 font-medium">{error}</p>
        </Card>
      ) : activeTab === 'reviews' ? (
        filteredReviews.length === 0 ? (
          <Card className="p-12 text-center border-slate-200 space-y-3">
            <MessageSquare className="h-9 w-9 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">No Matching Student Reviews</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              As students submit mess reviews, they appear here in real time.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredReviews.map((item) => (
              <Card key={item.id} className="border-slate-200 p-5 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">{item.messName}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="blue" size="sm">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500 mr-1 inline" />
                      {(item.overall_rating || item.rating || 0).toFixed(1)} / 5
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50"
                      isLoading={busyId === item.id}
                      onClick={() => handleDeleteReview(item.id)}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                {item.comment && (
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                    {item.comment}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>User ID: {item.user_id.slice(0, 8)}...</span>
                  <span>{item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}</span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : filteredFeedback.length === 0 ? (
        <Card className="p-12 text-center border-slate-200 space-y-3">
          <MessageSquare className="h-9 w-9 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No Matching Feedback Reports</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Student feedback reports submitted via the Feedback form will appear here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredFeedback.map((item) => (
            <Card key={item.id} className="border-slate-200 p-5 space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{item.messName}</span>
                  {item.category && <Badge variant="slate" size="sm">{item.category}</Badge>}
                  <Badge
                    variant={
                      item.status === 'resolved' ? 'green' : item.status === 'reviewed' ? 'blue' : 'yellow'
                    }
                    size="sm"
                  >
                    {item.status || 'pending'}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.status !== 'reviewed' && item.status !== 'resolved' && (
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === item.id}
                      onClick={() => handleFeedbackStatus(item, 'reviewed')}
                    >
                      Mark Reviewed
                    </Button>
                  )}
                  {item.status !== 'resolved' && (
                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={busyId === item.id}
                      onClick={() => handleFeedbackStatus(item, 'resolved')}
                    >
                      Resolve
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50"
                    isLoading={busyId === item.id}
                    onClick={() => handleDeleteFeedback(item.id)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>

              {item.message && (
                <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                  {item.message}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
