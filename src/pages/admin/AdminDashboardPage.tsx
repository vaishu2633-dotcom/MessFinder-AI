import React from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  MessageSquare,
  Activity,
  Database,
  MapPin
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export const AdminDashboardPage: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Database: MessFinder_AI</h2>
              <Badge variant="green" size="sm" dot>Connected</Badge>
            </div>
            <p className="text-xs text-slate-500">
              Single source of truth with 14 verified mess records and 1 campus reference location.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/admin/messes">
            <Button size="sm" variant="outline">
              Inspect Mess Records
            </Button>
          </Link>
          <Link to="/admin/data-sources">
            <Button size="sm">Data Sources</Button>
          </Link>
        </div>
      </div>

      <PageHeader
        title="Admin Operations Console"
        description="Monitor campus mess health, audit student dining feedback, and inspect active database synchronizations."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Verified Messes</span>
            <Store className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">14</p>
          <span className="text-[11px] text-emerald-600 font-medium mt-1 block">14 / 14 Active in database</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Campus Reference Point</span>
            <MapPin className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">1 Anchor</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Central Academic Plaza</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Average Campus Hygiene</span>
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-blue-600 mt-2">9.2 / 10</p>
          <span className="text-[11px] text-slate-500 mt-1 block">From mess_quality_history</span>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Student Feedback Logged</span>
            <MessageSquare className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">48</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Pending & reviewed entries</span>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
              <Store className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Mess Management</CardTitle>
            <CardDescription>
              Review all 14 mess entries, operating hours, active cuisine tags, and meal rates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/messes">
              <Button size="sm" variant="outline" className="w-full justify-center">
                Manage Messes
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
              <MessageSquare className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Reviews & Moderation</CardTitle>
            <CardDescription>
              Inspect verified student reviews, report resolution status, and quality flags.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/reviews">
              <Button size="sm" variant="outline" className="w-full justify-center">
                Inspect Feedback
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card hoverEffect className="border-slate-200">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
              <Activity className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Quality & Hygiene Audits</CardTitle>
            <CardDescription>
              Audit records from mess_quality_history, water purity logs, and campus health compliance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/quality">
              <Button size="sm" variant="outline" className="w-full justify-center">
                Quality Logs
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
