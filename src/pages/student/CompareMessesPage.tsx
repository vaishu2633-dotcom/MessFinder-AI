import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const CompareMessesPage: React.FC = () => {
  const [mess1, setMess1] = useState('1');
  const [mess2, setMess2] = useState('2');

  const messesData: Record<string, any> = {
    '1': {
      name: 'Annapoorna Royal Dining',
      monthlyPrice: '₹3,200',
      perMeal: '₹90',
      rating: 4.7,
      reviews: 86,
      diet: 'Pure Veg & Eggetarian',
      distance: '350m (4 min walk)',
      crowd: 'Low (~5 mins)',
      hygiene: '9.4 / 10 (Grade A)',
      unlimited: true,
      breakfastIncluded: true,
    },
    '2': {
      name: 'Shree Krishna Bhojanalaya',
      monthlyPrice: '₹2,900',
      perMeal: '₹80',
      rating: 4.5,
      reviews: 124,
      diet: 'Pure Veg (Jain available)',
      distance: '200m (2 min walk)',
      crowd: 'Moderate (~10 mins)',
      hygiene: '9.6 / 10 (Grade A+)',
      unlimited: true,
      breakfastIncluded: false,
    },
    '4': {
      name: 'Venkateshwara Andhra Mess',
      monthlyPrice: '₹3,400',
      perMeal: '₹95',
      rating: 4.8,
      reviews: 140,
      diet: 'Non-Veg & Veg Thalis',
      distance: '450m (6 min walk)',
      crowd: 'High (~15 mins)',
      hygiene: '9.0 / 10 (Grade A)',
      unlimited: true,
      breakfastIncluded: true,
    },
  };

  const m1 = messesData[mess1];
  const m2 = messesData[mess2];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compare Messes Side-by-Side"
        description="Directly evaluate pricing, hygiene scores, walk distance, and meal policies between campus dining options."
        badge={<Badge variant="blue" size="sm">Decision Matrix</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <label className="text-xs font-bold text-slate-700">Select Mess 1</label>
          <select
            value={mess1}
            onChange={(e) => setMess1(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="1">Annapoorna Royal Dining</option>
            <option value="2">Shree Krishna Bhojanalaya</option>
            <option value="4">Venkateshwara Andhra Mess</option>
          </select>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <label className="text-xs font-bold text-slate-700">Select Mess 2</label>
          <select
            value={mess2}
            onChange={(e) => setMess2(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="2">Shree Krishna Bhojanalaya</option>
            <option value="1">Annapoorna Royal Dining</option>
            <option value="4">Venkateshwara Andhra Mess</option>
          </select>
        </div>
      </div>

      <Card className="border-slate-200 overflow-hidden shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="p-4 font-bold text-slate-500 uppercase tracking-wider w-1/3">Feature</th>
                <th className="p-4 font-bold text-blue-700 text-sm w-1/3">{m1.name}</th>
                <th className="p-4 font-bold text-slate-900 text-sm w-1/3">{m2.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-medium text-slate-500">Monthly Pass</td>
                <td className="p-4 font-bold text-slate-900">{m1.monthlyPrice}</td>
                <td className="p-4 font-bold text-slate-900">{m2.monthlyPrice}</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Per-Meal Cost</td>
                <td className="p-4 font-semibold text-slate-800">{m1.perMeal}</td>
                <td className="p-4 font-semibold text-slate-800">{m2.perMeal}</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Student Rating</td>
                <td className="p-4">
                  <div className="flex items-center gap-1 font-bold text-amber-900">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    <span>{m1.rating}</span>
                    <span className="text-slate-400 font-normal">({m1.reviews} reviews)</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-1 font-bold text-amber-900">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    <span>{m2.rating}</span>
                    <span className="text-slate-400 font-normal">({m2.reviews} reviews)</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Hygiene Inspection</td>
                <td className="p-4 font-semibold text-blue-700">{m1.hygiene}</td>
                <td className="p-4 font-semibold text-emerald-700">{m2.hygiene}</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Distance from Campus</td>
                <td className="p-4 text-slate-700">{m1.distance}</td>
                <td className="p-4 text-slate-700">{m2.distance}</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Crowd & Wait</td>
                <td className="p-4 text-emerald-700 font-medium">{m1.crowd}</td>
                <td className="p-4 text-amber-700 font-medium">{m2.crowd}</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Unlimited Refills</td>
                <td className="p-4 text-emerald-600 font-semibold">Included ✓</td>
                <td className="p-4 text-emerald-600 font-semibold">Included ✓</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Breakfast Included</td>
                <td className="p-4 font-medium text-slate-700">Yes (7:30 - 9:30 AM)</td>
                <td className="p-4 font-medium text-slate-400">Optional Add-on</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
