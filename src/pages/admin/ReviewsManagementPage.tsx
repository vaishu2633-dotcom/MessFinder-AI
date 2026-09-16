import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const ReviewsManagementPage: React.FC = () => {
  const [filter, setFilter] = useState('all');

  const feedbackList = [
    {
      id: 'fb-1',
      messName: 'Annapoorna Royal Dining',
      student: 'Karan Patel',
      category: 'Taste & Quality',
      tasteRating: 5,
      hygieneRating: 5,
      comment: 'The unlimited lunch thali is genuinely fresh. Rotis are served hot right off the tawa.',
      status: 'resolved',
      date: 'Sep 13, 2026',
    },
    {
      id: 'fb-2',
      messName: 'Venkateshwara Andhra Mess',
      student: 'Rohan Verma',
      category: 'Crowd & Wait Times',
      tasteRating: 4,
      hygieneRating: 4,
      comment: 'Extremely crowded between 1:15 - 1:45 PM. Additional serving counter needed.',
      status: 'reviewed',
      date: 'Sep 12, 2026',
    },
    {
      id: 'fb-3',
      messName: 'Shree Krishna Bhojanalaya',
      student: 'Sneha Rao',
      category: 'Taste & Quality',
      tasteRating: 5,
      hygieneRating: 5,
      comment: 'Authentic Gujarati dal and very hygienic stainless steel utensils.',
      status: 'resolved',
      date: 'Sep 11, 2026',
    },
    {
      id: 'fb-4',
      messName: 'Shiv Sagar Student Kitchen',
      student: 'Aditya Deshmukh',
      category: 'Hygiene & Cleanliness',
      tasteRating: 3,
      hygieneRating: 3,
      comment: 'Drinking water dispenser filters require scheduled maintenance.',
      status: 'pending',
      date: 'Sep 10, 2026',
    },
  ];

  const filtered = feedbackList.filter(
    (item) => filter === 'all' || item.status === filter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Student Feedback Moderation"
        description="Monitor dining satisfaction ratings and complaints recorded in reviews and feedback tables."
        badge={<Badge variant="purple" size="sm">Feedback Processing</Badge>}
      />

      <div className="flex items-center gap-2">
        {['all', 'pending', 'reviewed', 'resolved'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
              filter === st
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <Card key={item.id} className="border-slate-200 p-5 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm">{item.messName}</span>
                <Badge variant="blue" size="sm">{item.category}</Badge>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={item.status === 'resolved' ? 'green' : item.status === 'pending' ? 'yellow' : 'blue'}
                  size="sm"
                  dot
                >
                  Status: {item.status}
                </Badge>
                <span className="text-slate-400 text-[11px]">{item.date}</span>
              </div>
            </div>

            <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
              &ldquo;{item.comment}&rdquo;
            </p>

            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="text-slate-500">
                Submitted by: <strong className="text-slate-700">{item.student}</strong> (Verified Student)
              </span>

              <div className="flex items-center gap-3">
                <span className="text-slate-500">
                  Taste: <strong className="text-amber-600">{item.tasteRating}/5</strong>
                </span>
                <span className="text-slate-500">
                  Hygiene: <strong className="text-blue-600">{item.hygieneRating}/5</strong>
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
