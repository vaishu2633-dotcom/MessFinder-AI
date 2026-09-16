import React, { useState } from 'react';
import { Database, RefreshCw, Clock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const DataSourcesPage: React.FC = () => {
  const [sources] = useState([
    {
      id: 'ds-1',
      name: 'MessFinder_AI Supabase Core',
      sourceType: 'PostgreSQL Database',
      status: 'active',
      recordCount: 15,
      description: 'Primary PostgreSQL instance holding all 15 operational tables.',
      lastSynced: '2 mins ago',
    },
    {
      id: 'ds-2',
      name: 'Campus Academic Block Reference Geocoder',
      sourceType: 'Spatial Anchor',
      status: 'synced',
      recordCount: 1,
      description: 'Single reference campus coordinate for walking distance calculations.',
      lastSynced: '1 hour ago',
    },
    {
      id: 'ds-3',
      name: 'Daily Mess Menu & Specials Pipeline',
      sourceType: 'Scheduled Ingestion',
      status: 'synced',
      recordCount: 42,
      description: 'Periodic sync of daily breakfast, lunch, and dinner menu tables.',
      lastSynced: '15 mins ago',
    },
    {
      id: 'ds-4',
      name: 'Student Feedback & Preference Stream',
      sourceType: 'Real-time Event Feed',
      status: 'active',
      recordCount: 68,
      description: 'Live ingestion of student ratings, taste preferences, and feedback logs.',
      lastSynced: 'Just now',
    },
  ]);

  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncAll = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Sources & Database Synchronizations"
        description="Active backend connectors and pipeline feeds grounded in the data_sources table."
        badge={<Badge variant="blue" size="sm">Single Source of Truth</Badge>}
        actions={
          <Button
            size="sm"
            isLoading={isSyncing}
            onClick={handleSyncAll}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh Pipeline
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sources.map((src) => (
          <Card key={src.id} className="border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200 shrink-0">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{src.name}</h3>
                  <span className="text-[11px] text-slate-400 font-mono">{src.sourceType}</span>
                </div>
              </div>

              <Badge variant={src.status === 'active' ? 'green' : 'blue'} size="sm" dot>
                {src.status}
              </Badge>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{src.description}</p>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                  Record Count
                </span>
                <span className="font-bold text-slate-900">{src.recordCount} items</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                  Last Sync
                </span>
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {src.lastSynced}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
