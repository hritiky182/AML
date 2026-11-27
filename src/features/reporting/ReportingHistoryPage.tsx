import React from 'react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { formatCurrency, formatDate } from '@/lib/utils';

interface UnifiedReportRow {
  id: string;
  reportType: 'STR' | 'CTR';
  reference: string;
  customerName: string;
  amount: number;
  currency: string;
  createdDate: string;
  reportingOfficer: string;
  approvalStatus: string;
  submissionStatus: string;
}

export const ReportingHistoryPage: React.FC = () => {
  const { strReports, ctrReports } = useAegis();

  const rows: UnifiedReportRow[] = [
    ...strReports.map((s) => ({
      id: s.id,
      reportType: 'STR' as const,
      reference: s.reference,
      customerName: s.customerName,
      amount: s.amountInvolved,
      currency: s.currency,
      createdDate: s.createdDate,
      reportingOfficer: s.reportingOfficer,
      approvalStatus: s.approvalStatus,
      submissionStatus: s.submissionStatus,
    })),
    ...ctrReports.map((c) => ({
      id: c.id,
      reportType: 'CTR' as const,
      reference: c.reference,
      customerName: c.customerName,
      amount: c.totalAmount,
      currency: c.currency,
      createdDate: c.createdDate,
      reportingOfficer: c.reportingOfficer,
      approvalStatus: c.approvalStatus,
      submissionStatus: c.submissionStatus,
    })),
  ].sort((a, b) => b.createdDate.localeCompare(a.createdDate));

  const columns: ColumnDef<UnifiedReportRow>[] = [
    { key: 'reference', header: 'Reference', sortable: true, render: (r) => <span className="font-mono font-semibold text-navy-900">{r.reference}</span> },
    { key: 'reportType', header: 'Type', sortable: true, render: (r) => <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${r.reportType === 'STR' ? 'bg-red-50 text-red-700' : 'bg-navy-50 text-navy-800'}`}>{r.reportType}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.customerName}</span> },
    { key: 'amount', header: 'Amount', sortable: true, render: (r) => <span className="tabular-nums font-medium">{formatCurrency(r.amount, r.currency)}</span> },
    { key: 'createdDate', header: 'Created', sortable: true, render: (r) => formatDate(r.createdDate) },
    { key: 'reportingOfficer', header: 'Officer', render: (r) => r.reportingOfficer },
    { key: 'approvalStatus', header: 'Approval', render: (r) => <StatusBadge status={r.approvalStatus} /> },
    { key: 'submissionStatus', header: 'Submission', render: (r) => <StatusBadge status={r.submissionStatus} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Regulatory Reporting History & Record-Keeping"
        subtitle="Consolidated archive of Suspicious Transaction Reports (STR) and Currency Transaction Reports (CTR)"
        breadcrumbs={[{ label: 'Regulatory Reporting' }, { label: 'Reporting History' }]}
        demoLabel="SIMULATED ARCHIVE"
      />
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search STR/CTR reference or customer..."
        searchFilter={(r, q) => r.reference.toLowerCase().includes(q) || r.customerName.toLowerCase().includes(q)}
        exportFilename="aegis_regulatory_reporting_history"
      />
    </div>
  );
};
