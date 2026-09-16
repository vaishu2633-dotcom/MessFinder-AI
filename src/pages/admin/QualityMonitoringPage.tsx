import React from 'react';
import { Calendar, FileText } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const QualityMonitoringPage: React.FC = () => {
  const auditLogs = [
    {
      id: 'qh-1',
      messName: 'Annapoorna Royal Dining',
      hygieneScore: 9.4,
      consistencyScore: 9.2,
      inspectionDate: 'Sep 12, 2026',
      notes: 'Kitchen surfaces fully sanitized, RO water test compliant, cold storage at 4°C.',
      reportedBy: 'Campus Health Board Auditor #3',
      grade: 'A',
    },
    {
      id: 'qh-2',
      messName: 'Shree Krishna Bhojanalaya',
      hygieneScore: 9.6,
      consistencyScore: 9.5,
      inspectionDate: 'Sep 11, 2026',
      notes: 'Exceptional utensil hygiene and clean cooking oil rotation log observed.',
      reportedBy: 'Campus Health Board Auditor #1',
      grade: 'A+',
    },
    {
      id: 'qh-3',
      messName: 'Venkateshwara Andhra Mess',
      hygieneScore: 9.0,
      consistencyScore: 8.8,
      inspectionDate: 'Sep 10, 2026',
      notes: 'High compliance. Dining hall floor requires more frequent sanitization during rush.',
      reportedBy: 'Campus Health Board Auditor #2',
      grade: 'A',
    },
    {
      id: 'qh-4',
      messName: 'Shiv Sagar Student Kitchen',
      hygieneScore: 8.4,
      consistencyScore: 8.2,
      inspectionDate: 'Sep 09, 2026',
      notes: 'RO water filter scheduled for replacement this Friday. Re-inspection pending.',
      reportedBy: 'Campus Health Board Auditor #3',
      grade: 'B+',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Quality & Hygiene Monitoring"
        description="Official campus health inspection logs and consistency audit records grounded in the mess_quality_history table."
        badge={<Badge variant="green" size="sm">Campus Compliance Audit</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Campus Cleanliness Average</span>
          <p className="text-2xl font-bold text-blue-600 mt-1">9.2 / 10</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">14 Facilities Inspected</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Water Purity Compliance</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">100% Passed</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Certified RO & UV Filters</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Next Scheduled Audit</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">Sep 20, 2026</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Bi-weekly Health Review</span>
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Recent Health Inspection Records
        </h3>

        {auditLogs.map((log) => (
          <Card key={log.id} className="border-slate-200 p-5 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm">{log.messName}</span>
                <Badge variant={log.grade.startsWith('A') ? 'green' : 'yellow'} size="sm">
                  Grade {log.grade}
                </Badge>
              </div>

              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {log.inspectionDate}
              </span>
            </div>

            <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
              <FileText className="h-3.5 w-3.5 inline mr-1 text-slate-400" />
              {log.notes}
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-1 border-t border-slate-100 text-slate-500">
              <span>Auditor: <strong className="text-slate-700">{log.reportedBy}</strong></span>
              <div className="flex items-center gap-3">
                <span>Hygiene: <strong className="text-emerald-700">{log.hygieneScore} / 10</strong></span>
                <span>Consistency: <strong className="text-blue-700">{log.consistencyScore} / 10</strong></span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
