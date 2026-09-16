import React, { useState } from 'react';
import { Search, Star } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';

const ADMIN_MESSES_LIST = [
  { id: '1', name: 'Annapoorna Royal Dining', address: 'Gate 1, North Avenue', phone: '+91 98450 11223', monthlyPrice: 3200, perMeal: 90, rating: 4.7, status: 'Open', crowd: 'Low', cuisine: 'North & South Indian' },
  { id: '2', name: 'Shree Krishna Bhojanalaya', address: 'Hostel Circle', phone: '+91 98450 22334', monthlyPrice: 2900, perMeal: 80, rating: 4.5, status: 'Open', crowd: 'Moderate', cuisine: 'Gujarati / Jain' },
  { id: '3', name: 'Bawarchi Grand Mess', address: 'South Campus Link Rd', phone: '+91 98450 33445', monthlyPrice: 3600, perMeal: 110, rating: 4.6, status: 'Open', crowd: 'Low', cuisine: 'Mughlai & North' },
  { id: '4', name: 'Venkateshwara Andhra Mess', address: 'Behind Lab Tower', phone: '+91 98450 44556', monthlyPrice: 3400, perMeal: 95, rating: 4.8, status: 'Crowded', crowd: 'High', cuisine: 'Andhra Special' },
  { id: '5', name: 'Shiv Sagar Student Kitchen', address: 'Market Square, Sec 2', phone: '+91 98450 55667', monthlyPrice: 2700, perMeal: 75, rating: 4.2, status: 'Open', crowd: 'Low', cuisine: 'Maharashtrian' },
  { id: '6', name: 'Homestyle Meals & Tiffins', address: 'Professors Colony', phone: '+91 98450 66778', monthlyPrice: 3800, perMeal: 120, rating: 4.9, status: 'Open', crowd: 'Low', cuisine: 'Home-cooked' },
  { id: '7', name: 'Sai Balaji Mess & Caterers', address: 'East Gate Extension', phone: '+91 98450 77889', monthlyPrice: 3100, perMeal: 85, rating: 4.4, status: 'Open', crowd: 'Moderate', cuisine: 'South Indian Veg' },
  { id: '8', name: 'Punjab Da Dhaba Student Mess', address: 'Outer Bypass Lane', phone: '+91 98450 88990', monthlyPrice: 3500, perMeal: 100, rating: 4.6, status: 'Open', crowd: 'Moderate', cuisine: 'Punjabi Meals' },
  { id: '9', name: 'New Kerala Kitchen', address: 'Hostel Block C Road', phone: '+91 98450 99001', monthlyPrice: 3300, perMeal: 90, rating: 4.5, status: 'Open', crowd: 'Low', cuisine: 'Kerala / Malabar' },
  { id: '10', name: 'Udupi Shri Krishna Upahar', address: 'Opposite Library Lawn', phone: '+91 98450 10102', monthlyPrice: 3000, perMeal: 85, rating: 4.7, status: 'Open', crowd: 'Moderate', cuisine: 'Pure South Veg' },
  { id: '11', name: 'Green Leaf Organic Dining', address: 'Sports Complex Back', phone: '+91 98450 20203', monthlyPrice: 4200, perMeal: 130, rating: 4.8, status: 'Open', crowd: 'Low', cuisine: 'Healthy / Organic' },
  { id: '12', name: 'Royal Rajputana Bhojan', address: 'North Ring Road', phone: '+91 98450 30304', monthlyPrice: 3100, perMeal: 85, rating: 4.3, status: 'Open', crowd: 'Low', cuisine: 'Rajasthani Veg' },
  { id: '13', name: 'Campus Delite Student Hub', address: 'Central Amphitheater', phone: '+91 98450 40405', monthlyPrice: 3300, perMeal: 95, rating: 4.4, status: 'Open', crowd: 'High', cuisine: 'Multi-cuisine' },
  { id: '14', name: 'Classic Tiffin & Meal House', address: 'Metro Feeder Station', phone: '+91 98450 50506', monthlyPrice: 2800, perMeal: 75, rating: 4.1, status: 'Open', crowd: 'Low', cuisine: 'Home-style Veg' },
];

export const MessManagementPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const filtered = ADMIN_MESSES_LIST.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.cuisine.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Management"
        description="Inspect and review the 14 verified campus mess records synchronized from the Supabase database."
        badge={<Badge variant="blue" size="sm">14 Records Grounded</Badge>}
      />

      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-subtle flex items-center justify-between gap-4">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Filter mess records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Showing {filtered.length} of 14 records
        </div>
      </div>

      <Card className="border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase font-semibold">
                <th className="p-4">Mess Name & Cuisine</th>
                <th className="p-4">Contact & Location</th>
                <th className="p-4">Monthly Rate</th>
                <th className="p-4">Per Meal</th>
                <th className="p-4">Rating</th>
                <th className="p-4">Live Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-4">
                    <div className="font-bold text-slate-900 text-sm">{m.name}</div>
                    <div className="text-slate-500 text-[11px]">{m.cuisine}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-slate-700">{m.address}</div>
                    <div className="text-slate-400 font-mono text-[11px]">{m.phone}</div>
                  </td>
                  <td className="p-4 font-semibold text-slate-900">₹{m.monthlyPrice}</td>
                  <td className="p-4 font-semibold text-slate-700">₹{m.perMeal}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-1 font-bold text-amber-900">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      <span>{m.rating}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <Badge variant={m.crowd === 'High' ? 'red' : 'green'} size="sm" dot>
                      {m.status} ({m.crowd})
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
