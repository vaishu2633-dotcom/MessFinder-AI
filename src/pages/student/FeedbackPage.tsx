import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, Send, AlertCircle } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses } from '../../services/databaseService';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { Mess } from '../../types/database';

export const FeedbackPage: React.FC = () => {
  const { user } = useAuth();
  const [messes, setMesses] = useState<Mess[]>([]);
  const [selectedMess, setSelectedMess] = useState('');
  const [feedbackType, setFeedbackType] = useState('taste');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await fetchMesses();
      if (data && data.length > 0) {
        setMesses(data);
        setSelectedMess(data[0].id);
      }
    }
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedMess) {
      setErrorMsg('Please select a campus mess.');
      return;
    }

    setIsSubmitting(true);

    if (isSupabaseConfigured && user?.id) {
      const [{ error: reviewErr }, { error: fbErr }] = await Promise.all([
        (supabase.from('reviews') as any).insert({
          user_id: user.id,
          mess_id: selectedMess,
          overall_rating: rating,
          taste_rating: feedbackType === 'taste' ? rating : null,
          hygiene_rating: feedbackType === 'hygiene' ? rating : null,
          comment: message.trim(),
        }),
        (supabase.from('feedback') as any).insert({
          user_id: user.id,
          mess_id: selectedMess,
          feedback_type: feedbackType,
          rating,
        }),
      ]);

      if (reviewErr && fbErr) {
        setErrorMsg(reviewErr.message || 'Unable to submit review right now.');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(false);
    setSubmitted(true);
    setMessage('');
    setTimeout(() => setSubmitted(false), 4500);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <PageHeader
        title="Share Your Mess Feedback"
        description="Share your dining experience to help fellow students find reliable, clean, and tasty messes."
        badge={<Badge variant="blue" size="sm" dot>Student Feedback</Badge>}
      />

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {submitted && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Thank you! Your feedback has been received and helps keep campus dining reviews up to date.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Card className="border-slate-200 shadow-subtle p-6 sm:p-8 space-y-6">
          {/* Select Mess from real database records */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-900 block">
              1. Select Campus Mess
            </label>
            <select
              value={selectedMess}
              onChange={(e) => setSelectedMess(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Select Campus Mess"
            >
              {messes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.address ? `(${m.address.split(',')[0]})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Feedback Category */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-900 block">
              2. Feedback Topic
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'taste', label: 'Taste & Quality' },
                { id: 'hygiene', label: 'Hygiene' },
                { id: 'service', label: 'Daily Service' },
                { id: 'pricing', label: 'Pricing / Plans' },
              ].map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setFeedbackType(cat.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                    feedbackType === cat.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rating */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-900 block">
              3. Overall Experience Rating
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-1 rounded-lg hover:scale-110 transition-transform"
                  aria-label={`Rate ${star} star`}
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= rating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-slate-700 ml-2">
                {rating} of 5 stars
              </span>
            </div>
          </div>

          {/* Comment Message */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-900 block">
              4. Comments & Suggestions
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell other students about the food quality, daily chapati freshness, cleanliness, or portion sizes..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              required
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button
              type="submit"
              size="md"
              isLoading={isSubmitting}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              Submit Feedback
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
};
