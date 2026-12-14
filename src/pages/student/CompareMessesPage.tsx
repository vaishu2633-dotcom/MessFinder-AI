import React, { useState, useEffect } from 'react';
import { Star, Loader2, MapPin, Phone } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses, fetchPrimaryReferenceLocation } from '../../services/databaseService';
import {
  classifyMessDiet,
  formatDietTypeLabel,
  calculateDistanceKm,
} from '../../utils/recommendationEngine';
import type { Mess, ReferenceLocation } from '../../types/database';

export const CompareMessesPage: React.FC = () => {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [refLoc, setRefLoc] = useState<ReferenceLocation | null>(null);
  const [mess1Id, setMess1Id] = useState('');
  const [mess2Id, setMess2Id] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setIsLoading(true);
      const [messRes, refRes] = await Promise.all([
        fetchMesses(),
        fetchPrimaryReferenceLocation(),
      ]);
      if (!isMounted) return;
      const list = messRes.data || [];
      setMesses(list);
      setRefLoc(refRes.data);
      if (list.length >= 2) {
        setMess1Id(list[0].id);
        setMess2Id(list[1].id);
      } else if (list.length === 1) {
        setMess1Id(list[0].id);
        setMess2Id(list[0].id);
      }
      setIsLoading(false);
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const m1 = messes.find((m) => m.id === mess1Id);
  const m2 = messes.find((m) => m.id === mess2Id);

  const renderDistance = (mess?: Mess) => {
    if (!mess) return 'Unavailable';
    const d = calculateDistanceKm(
      refLoc?.latitude ?? 18.64496,
      refLoc?.longitude ?? 73.75824,
      mess.latitude,
      mess.longitude
    );
    return d !== null ? `${d.toFixed(2)} km (~${Math.round(d * 12)} min walk)` : 'Not available yet';
  };

  return (
    <div className="w-full space-y-6 pb-8">
      <PageHeader
        title="Compare Messes Side-by-Side"
        description="Directly compare verified campus messes using real Supabase attributes and college distances."
        badge={<Badge variant="blue" size="sm">Database Comparison</Badge>}
      />

      {isLoading ? (
        <Card className="p-16 text-center border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading campus messes for comparison...</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2">
              <label className="text-xs font-bold text-slate-700">Select Mess 1</label>
              <select
                value={mess1Id}
                onChange={(e) => setMess1Id(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {messes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2">
              <label className="text-xs font-bold text-slate-700">Select Mess 2</label>
              <select
                value={mess2Id}
                onChange={(e) => setMess2Id(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {messes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {m1 && m2 && (
            <Card className="border-slate-200 overflow-hidden shadow-subtle">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <th className="p-4 font-bold text-slate-500 uppercase tracking-wider w-1/4">Feature</th>
                      <th className="p-4 font-bold text-blue-700 text-sm w-3/8">{m1.name}</th>
                      <th className="p-4 font-bold text-slate-900 text-sm w-3/8">{m2.name}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Food Type</td>
                      <td className="p-4 font-semibold text-slate-900">
                        {formatDietTypeLabel(classifyMessDiet(m1))}
                      </td>
                      <td className="p-4 font-semibold text-slate-900">
                        {formatDietTypeLabel(classifyMessDiet(m2))}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Monthly Fee</td>
                      <td className="p-4 font-bold text-slate-900">
                        {typeof m1.monthly_price === 'number' && m1.monthly_price >= 500
                          ? `₹${m1.monthly_price}/mo`
                          : 'Not available yet'}
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        {typeof m2.monthly_price === 'number' && m2.monthly_price >= 500
                          ? `₹${m2.monthly_price}/mo`
                          : 'Not available yet'}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Student Rating</td>
                      <td className="p-4">
                        {m1.public_rating ? (
                          <div className="flex items-center gap-1 font-bold text-amber-900">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            <span>{m1.public_rating.toFixed(1)}</span>
                            {m1.public_review_count ? (
                              <span className="text-slate-400 font-normal">({m1.public_review_count})</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-slate-400">Not available yet</span>
                        )}
                      </td>
                      <td className="p-4">
                        {m2.public_rating ? (
                          <div className="flex items-center gap-1 font-bold text-amber-900">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            <span>{m2.public_rating.toFixed(1)}</span>
                            {m2.public_review_count ? (
                              <span className="text-slate-400 font-normal">({m2.public_review_count})</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-slate-400">Not available yet</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Cuisine</td>
                      <td className="p-4 text-slate-700">{m1.cuisine || 'Not available yet'}</td>
                      <td className="p-4 text-slate-700">{m2.cuisine || 'Not available yet'}</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Distance from College</td>
                      <td className="p-4 text-slate-700">{renderDistance(m1)}</td>
                      <td className="p-4 text-slate-700">{renderDistance(m2)}</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Spice Level</td>
                      <td className="p-4 text-slate-700">{m1.spice_level || 'Not available yet'}</td>
                      <td className="p-4 text-slate-700">{m2.spice_level || 'Not available yet'}</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Hygiene Score</td>
                      <td className="p-4 text-slate-700">
                        {m1.hygiene_score ? `${m1.hygiene_score}` : 'Not available yet'}
                      </td>
                      <td className="p-4 text-slate-700">
                        {m2.hygiene_score ? `${m2.hygiene_score}` : 'Not available yet'}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Phone</td>
                      <td className="p-4 font-mono text-slate-700">
                        {m1.phone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-blue-600" />
                            {m1.phone}
                          </span>
                        ) : (
                          'Not available yet'
                        )}
                      </td>
                      <td className="p-4 font-mono text-slate-700">
                        {m2.phone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-blue-600" />
                            {m2.phone}
                          </span>
                        ) : (
                          'Not available yet'
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-500">Address</td>
                      <td className="p-4 text-slate-600">
                        <span className="inline-flex items-start gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          {m1.address || 'Not available yet'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600">
                        <span className="inline-flex items-start gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          {m2.address || 'Not available yet'}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
