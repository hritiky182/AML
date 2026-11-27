import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Database, FileWarning } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { DataQualityIssue } from '@/types';
import { formatDate } from '@/lib/utils';

export const DataQualityPage: React.FC = () => {
  const { dataQualityIssues, customers, updateDataQualityIssue, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<DataQualityIssue | null>(null);
  const [resNote, setResNote] = useState('');
  const editable = canEdit('integrations');

  const columns: ColumnDef<DataQualityIssue>[] = [
    { key: 'id', header: 'Issue ID', sortable: true, render: (d) => <span className="font-mono font-semibold text-navy-900">{d.id}</span> },
    { key: 'recordType', header: 'Record Type', sortable: true, render: (d) => d.recordType },
    { key: 'recordReference', header: 'Reference', render: (d) => <span className="font-mono">{d.recordReference}</span> },
    { key: 'recordName', header: 'Record Name', sortable: true, render: (d) => <span className="font-semibold text-slate-900">{d.recordName}</span> },
    { key: 'issueCategory', header: 'Issue Category', sortable: true, render: (d) => d.issueCategory },
    { key: 'severity', header: 'Severity', sortable: true, render: (d) => <RiskBadge risk={d.severity} /> },
    { key: 'detectedDate', header: 'Detected', sortable: true, render: (d) => formatDate(d.detectedDate) },
    { key: 'assignedUser', header: 'Assigned', render: (d) => d.assignedUser },
    { key: 'status', header: 'Status', sortable: true, render: (d) => <StatusBadge status={d.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Quality & Completeness Management"
        subtitle="Identify and remediate incomplete KYC fields, expired documents, duplicate identifiers and schema validation failures"
        breadcrumbs={[{ label: 'System' }, { label: 'Data Quality' }]}
        demoLabel="DEMO METRICS"
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard title="Records Reviewed" value={customers.length + 48} icon={Database} tone="navy" />
        <StatCard title="Open Issues" value={dataQualityIssues.filter((d) => d.status === 'Open').length} icon={AlertCircle} tone="red" />
        <StatCard title="In Remediation" value={dataQualityIssues.filter((d) => d.status === 'In Progress').length} icon={FileWarning} tone="amber" />
        <StatCard title="Invalid Docs" value={dataQualityIssues.filter((d) => d.issueCategory === 'Invalid Document').length} icon={FileWarning} tone="red" />
        <StatCard title="Resolved" value={dataQualityIssues.filter((d) => d.status === 'Resolved').length} icon={CheckCircle2} tone="green" />
      </div>

      <DataTable
        data={dataQualityIssues}
        columns={columns}
        rowKey={(d) => d.id}
        onRowClick={(d) => {
          setSelected(d);
          setResNote(d.resolutionNote || '');
        }}
        searchPlaceholder="Search issue ID, reference, name..."
        searchFilter={(d, q) => d.id.toLowerCase().includes(q) || d.recordName.toLowerCase().includes(q) || d.recordReference.toLowerCase().includes(q)}
        exportFilename="aegis_data_quality_issues"
      />

      {selected && (
        <Modal
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={`Data Quality Issue — ${selected.id}`}
          subtitle={`${selected.recordType} ${selected.recordReference} (${selected.recordName})`}
          footer={
            <>
              <button
                onClick={() => {
                  if (selected.recordReference.startsWith('CUS-')) {
                    navigate(`/customers/${selected.recordReference}`);
                  }
                  setSelected(null);
                }}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              >
                Open Affected Record
              </button>
              {editable && (
                <button
                  onClick={() => {
                    updateDataQualityIssue(selected.id, { status: 'Resolved', resolutionNote: resNote || 'Remediated in demo workflow' });
                    toast({ variant: 'success', title: 'Data Quality Issue Resolved' });
                    setSelected(null);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-md"
                >
                  Mark as Resolved
                </button>
              )}
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded flex justify-between items-center">
              <span><strong>Category:</strong> {selected.issueCategory}</span>
              <StatusBadge status={selected.status} />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Resolution Note</label>
              <textarea rows={3} value={resNote} onChange={(e) => setResNote(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" placeholder="Document data correction..." />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
