import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { OwnerApplicationsPanel } from '../../components/admin/OwnerApplicationsPanel';

export const OwnerApplicationsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Owner Application Management"
        description="Review mess owner registration requests, verify submitted details, and approve or reject partner access."
        badge={<Badge variant="blue" size="sm" dot>Admin Verification Queue</Badge>}
      />

      <OwnerApplicationsPanel title="All Mess Owner Applications" />
    </div>
  );
};
