import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { CustomerRiskReview } from '@/types';
import { formatDate } from '@/lib/utils';

export const CustomerRiskReviewsPage: React.FC = () => {
  const { riskReviews, customers } = useAegis();
  const navigate = useNavigate();

  const enriched = riskReviews.map((r) => {
    const c = customers.find((x) => x.id === r.customerId);
    return { ...r, customerName: c?.name || r.customerId };
  });

  const columns: ColumnDef<(typeof enriched)[number]>[] = [
    { key: 'id', header: 'Review ID', sortable: true, render: (r) => <span className="font-mono font-semibold text-navy-900">{r.id}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.customerName}</span> },
    { key: 'previousRating', header: 'Previous Risk', render: (r) => <RiskBadge risk={r.previousRating} /> },
    { key: 'newRating', header: 'Assessed Risk', render: (r) => <RiskBadge risk={r.newRating} score={r.score} /> },
    { key: 'reviewDate', header: 'Review Date', sortable: true, render: (r) => formatDate(r.reviewDate) },
    { key: 'nextReviewDate', header: 'Next Review', sortable: true, render: (r) => formatDate(r.nextReviewDate) },
    { key: 'reviewer', header: 'Reviewer', render: (r) => r.reviewer },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Risk Reviews"
        subtitle="Periodic customer risk profiling schedule, rating transitions and review history. Click a record to open the customer profile."
        breadcrumbs={[{ label: 'Customer Compliance' }, { label: 'Customer Risk Reviews' }]}
      />
      <DataTable
        data={enriched}
        columns={columns}
        rowKey={(r) => r.id}
        onRowClick={(r) => navigate(`/customers/${r.customerId}`)}
        searchPlaceholder="Search review ID or customer..."
        searchFilter={(r, q) => r.id.toLowerCase().includes(q) || r.customerName.toLowerCase().includes(q)}
        exportFilename="aegis_customer_risk_reviews"
      />
    </div>
  );
};
