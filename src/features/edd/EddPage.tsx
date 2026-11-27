import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ShieldAlert } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { CommentThread } from '@/components/common/TimelineAndMatrix';
import { useToast } from '@/components/ui/Toast';
import { EddCase, EddStatus } from '@/types';
import { formatDate } from '@/lib/utils';

export const EddPage: React.FC = () => {
  const { eddCases, customers, createEddCase, updateEddCase, canEdit, currentUser } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [newCustomerId, setNewCustomerId] = useState(customers[0]?.id || '');
  const [newReason, setNewReason] = useState('');

  const editable = canEdit('edd');
  const selected = eddCases.find((e) => e.id === selectedId) || null;

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return eddCases;
    return eddCases.filter((e) => e.status === statusFilter);
  }, [eddCases, statusFilter]);

  const columns: ColumnDef<EddCase>[] = [
    { key: 'id', header: 'EDD Case ID', sortable: true, render: (e) => <span className="font-mono font-semibold text-navy-900">{e.id}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (e) => <span className="font-semibold text-slate-900">{e.customerName}</span> },
    { key: 'riskCategory', header: 'Risk', sortable: true, render: (e) => <RiskBadge risk={e.riskCategory} /> },
    { key: 'reason', header: 'Reason for EDD', render: (e) => <span className="line-clamp-1 max-w-xs">{e.reason}</span> },
    { key: 'assignedOfficer', header: 'Officer', sortable: true, render: (e) => e.assignedOfficer },
    { key: 'reviewDeadline', header: 'Deadline', sortable: true, render: (e) => formatDate(e.reviewDeadline) },
    { key: 'status', header: 'Status', sortable: true, render: (e) => <StatusBadge status={e.status} /> },
  ];

  const handleTransition = (status: EddStatus, note: string) => {
    if (!selected) return;
    updateEddCase(
      selected.id,
      {
        status,
        finalDecision: status === 'Approved' ? 'Approved under enhanced monitoring' : status === 'Rejected' ? 'Rejected / Returned for additional documentation' : selected.finalDecision,
      },
      note
    );
    toast({ variant: status === 'Approved' ? 'success' : 'info', title: `EDD Status: ${status}` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Enhanced Due Diligence (EDD)"
        subtitle="Deep-dive Source of Funds, Source of Wealth and geographic scrutiny for high-risk and PIP relationships"
        breadcrumbs={[{ label: 'Customer Compliance' }, { label: 'Enhanced Due Diligence' }]}
        demoLabel="DEMO WORKSPACE"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Plus className="h-4 w-4" /> Start EDD Case
            </button>
          )
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(e) => e.id}
        onRowClick={(e) => setSelectedId(e.id)}
        searchPlaceholder="Search EDD ID, customer, reason..."
        searchFilter={(e, q) => e.id.toLowerCase().includes(q) || e.customerName.toLowerCase().includes(q) || e.reason.toLowerCase().includes(q)}
        exportFilename="aegis_edd_cases"
        toolbarExtra={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Review">In Review</option>
            <option value="Awaiting Documents">Awaiting Documents</option>
            <option value="Escalated">Escalated</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `EDD Review — ${selected.id}` : ''}
        subtitle={selected ? `${selected.customerName} · Assigned to ${selected.assignedOfficer}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div className="flex items-center gap-2">
                <RiskBadge risk={selected.riskCategory} />
                <StatusBadge status={selected.status} />
              </div>
              <button onClick={() => navigate(`/customers/${selected.customerId}`)} className="text-teal-700 font-medium hover:underline">
                Open Customer Profile →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {[
                ['Reason for EDD', selected.reason],
                ['Source of Funds', selected.sourceOfFunds],
                ['Source of Wealth', selected.sourceOfWealth],
                ['Business Activity', selected.businessActivity],
                ['Expected Transaction Behavior', selected.expectedTransactionBehavior],
                ['Geographic Exposure', selected.geographicExposure],
                ['Ownership Structure', selected.ownershipSummary],
                ['Screening Findings', selected.screeningFindings],
              ].map(([label, val]) => (
                <div key={label} className="p-2.5 bg-white border border-slate-200 rounded">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">{label}</div>
                  <div className="text-slate-800 mt-0.5">{val}</div>
                </div>
              ))}
            </div>

            {editable && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <button onClick={() => handleTransition('In Review', 'EDD review commenced')} className="px-3 py-2 bg-sky-600 text-white font-semibold rounded-md">
                  Mark In Review
                </button>
                <button onClick={() => handleTransition('Awaiting Documents', 'Requested supporting SoF/SoW documentation')} className="px-3 py-2 bg-amber-500 text-white font-semibold rounded-md">
                  Request Supporting Docs
                </button>
                <button onClick={() => handleTransition('Approved', 'EDD approved by Compliance Officer')} className="px-3 py-2 bg-emerald-600 text-white font-semibold rounded-md">
                  Approve EDD
                </button>
                <button onClick={() => handleTransition('Escalated', 'Escalated to Senior Compliance Officer / MLRO')} className="px-3 py-2 bg-navy-800 text-white font-semibold rounded-md inline-flex items-center justify-center gap-1">
                  <ShieldAlert className="h-3.5 w-3.5" /> Escalate to MLRO
                </button>
                <button onClick={() => handleTransition('Rejected', 'Returned / Rejected pending remediation')} className="col-span-2 px-3 py-2 bg-red-600 text-white font-semibold rounded-md">
                  Reject / Return for Additional Info
                </button>
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase tracking-wider text-slate-700 mb-2">Reviewer Notes</h4>
              <CommentThread
                comments={selected.comments}
                onSubmit={editable ? (text) => updateEddCase(selected.id, {}, text) : undefined}
              />
            </div>
          </div>
        )}
      </DetailDrawer>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Initiate New EDD Case"
        footer={
          <>
            <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                const cust = customers.find((c) => c.id === newCustomerId);
                if (!cust || !newReason.trim()) return;
                const created = createEddCase({
                  customerId: cust.id,
                  customerName: cust.name,
                  riskCategory: cust.riskRating,
                  reason: newReason.trim(),
                  assignedOfficer: currentUser?.name || 'Mutale Sichone',
                  reviewDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                  status: 'Open',
                  sourceOfFunds: 'Pending declaration',
                  sourceOfWealth: 'Pending verification',
                  businessActivity: cust.occupationOrIndustry,
                  expectedTransactionBehavior: `ZMW ${cust.expectedMonthlyVolume.toLocaleString()}/mo`,
                  geographicExposure: cust.countryOfResidence,
                  ownershipSummary: cust.type === 'Individual' ? 'Individual' : 'See Beneficial Ownership',
                  screeningFindings: 'Pending EDD screening check',
                  supportingDocs: cust.documents.map((d) => d.documentType),
                });
                toast({ variant: 'success', title: `EDD Case ${created.id} Created` });
                setShowCreate(false);
                setSelectedId(created.id);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Create EDD Case
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Select Customer</label>
            <select value={newCustomerId} onChange={(e) => setNewCustomerId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
              {customers.filter((c) => !c.archived).map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.riskRating})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Reason for Enhanced Due Diligence</label>
            <textarea rows={3} value={newReason} onChange={(e) => setNewReason(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" placeholder="e.g. High-value cross-border trade with offshore intermediary..." />
          </div>
        </div>
      </Modal>
    </div>
  );
};
