import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, FileWarning, ShieldAlert, UserCheck, XCircle } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { DetailDrawer } from '@/components/common/Dialogs';
import { ActivityTimeline, DocumentList } from '@/components/common/TimelineAndMatrix';
import { useToast } from '@/components/ui/Toast';
import { KycCase } from '@/types';
import { formatDate } from '@/lib/utils';

export const KycPage: React.FC = () => {
  const { kycCases, customers, updateKycCase, updateCustomer, escalateKycToEdd, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedKycId, setSelectedKycId] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  const editable = canEdit('kyc');
  const selectedKyc = kycCases.find((k) => k.id === selectedKycId) || null;
  const selectedCustomer = selectedKyc ? customers.find((c) => c.id === selectedKyc.customerId) : null;

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return kycCases;
    return kycCases.filter((k) => k.status === statusFilter);
  }, [kycCases, statusFilter]);

  const columns: ColumnDef<KycCase>[] = [
    { key: 'id', header: 'KYC ID', sortable: true, render: (k) => <span className="font-mono font-semibold text-navy-900">{k.id}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (k) => <span className="font-semibold text-slate-900">{k.customerName}</span> },
    { key: 'customerType', header: 'Type', sortable: true, render: (k) => k.customerType },
    {
      key: 'checks',
      header: 'Checklist',
      render: (k) => (
        <div className="flex items-center gap-1.5 text-[11px]">
          <span className={k.identityVerified ? 'text-emerald-700 font-medium' : 'text-slate-400'}>ID</span>·
          <span className={k.addressVerified ? 'text-emerald-700 font-medium' : 'text-slate-400'}>Addr</span>·
          <span className={k.profileVerified ? 'text-emerald-700 font-medium' : 'text-slate-400'}>Prof</span>
        </div>
      ),
    },
    { key: 'assignedReviewer', header: 'Reviewer', sortable: true, render: (k) => k.assignedReviewer },
    { key: 'dueDate', header: 'Due Date', sortable: true, render: (k) => formatDate(k.dueDate) },
    { key: 'status', header: 'Status', sortable: true, render: (k) => <StatusBadge status={k.status} /> },
  ];

  const handleAction = (status: KycCase['status'], label: string) => {
    if (!selectedKyc) return;
    updateKycCase(
      selectedKyc.id,
      {
        status,
        identityVerified: status === 'Verified' ? true : selectedKyc.identityVerified,
        addressVerified: status === 'Verified' ? true : selectedKyc.addressVerified,
        profileVerified: status === 'Verified' ? true : selectedKyc.profileVerified,
      },
      label,
      comment || undefined
    );
    toast({ variant: status === 'Failed' ? 'error' : 'success', title: `KYC ${label}`, description: selectedKyc.customerName });
    setComment('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="KYC & Customer Due Diligence (CDD)"
        subtitle="Manage customer identity verification, document checklists, expired records and EDD escalations"
        breadcrumbs={[{ label: 'Customer Compliance' }, { label: 'KYC & CDD' }]}
        demoLabel="DEMO WORKSPACE"
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard title="Pending / Review" value={kycCases.filter((k) => k.status === 'Pending' || k.status === 'Under Review').length} icon={Clock} tone="amber" onClick={() => setStatusFilter('Pending')} />
        <StatCard title="Completed / Verified" value={kycCases.filter((k) => k.status === 'Verified').length} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('Verified')} />
        <StatCard title="Incomplete Profiles" value={kycCases.filter((k) => k.status === 'Incomplete').length} icon={AlertCircle} tone="amber" onClick={() => setStatusFilter('Incomplete')} />
        <StatCard title="Expired Documents" value={kycCases.filter((k) => k.status === 'Expired').length} icon={FileWarning} tone="red" onClick={() => setStatusFilter('Expired')} />
        <StatCard title="Verification Failed" value={kycCases.filter((k) => k.status === 'Failed').length} icon={XCircle} tone="red" onClick={() => setStatusFilter('Failed')} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(k) => k.id}
        onRowClick={(k) => setSelectedKycId(k.id)}
        searchPlaceholder="Search KYC ID or customer..."
        searchFilter={(k, q) => k.id.toLowerCase().includes(q) || k.customerName.toLowerCase().includes(q)}
        exportFilename="aegis_kyc_cases"
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
          >
            <option value="All">All KYC States</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Incomplete">Incomplete</option>
            <option value="Expired">Expired</option>
            <option value="Failed">Failed</option>
            <option value="Verified">Verified</option>
          </select>
        }
      />

      <DetailDrawer
        open={Boolean(selectedKyc)}
        onClose={() => setSelectedKycId(null)}
        title={selectedKyc ? `KYC Review — ${selectedKyc.id}` : ''}
        subtitle={selectedKyc ? `${selectedKyc.customerName} (${selectedKyc.customerType})` : ''}
      >
        {selectedKyc && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div>
                <div className="font-semibold text-slate-900">{selectedKyc.customerName}</div>
                <button onClick={() => navigate(`/customers/${selectedKyc.customerId}`)} className="text-teal-700 hover:underline">
                  View Full Customer Profile →
                </button>
              </div>
              <StatusBadge status={selectedKyc.status} />
            </div>

            {/* Verification Checkboxes */}
            <div className="p-3 border border-slate-200 rounded-md space-y-2">
              <h4 className="font-semibold uppercase tracking-wider text-slate-700">Verification Checklist</h4>
              {(
                [
                  ['identityVerified', 'Identity Verification (NRC / Passport / PACRA)'],
                  ['addressVerified', 'Address Verification (Utility Bill / Site Visit)'],
                  ['profileVerified', 'Customer Profile & Expected Volume Verification'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!editable}
                    checked={selectedKyc[field]}
                    onChange={(e) =>
                      updateKycCase(selectedKyc.id, { [field]: e.target.checked }, `Updated ${field}`)
                    }
                    className="rounded border-slate-300 text-teal-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            {/* Documents */}
            {selectedCustomer && (
              <div>
                <h4 className="font-semibold uppercase tracking-wider text-slate-700 mb-2">Customer Documents</h4>
                <DocumentList
                  documents={selectedCustomer.documents}
                  onVerify={
                    editable
                      ? (docId) => {
                          const updatedDocs = selectedCustomer.documents.map((d) =>
                            d.id === docId ? { ...d, status: 'Verified' as const } : d
                          );
                          updateCustomer({ ...selectedCustomer, documents: updatedDocs }, 'KYC Document Verified');
                          toast({ variant: 'success', title: 'Document Verified' });
                        }
                      : undefined
                  }
                />
              </div>
            )}

            {/* Reviewer Comments & Actions */}
            {editable && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <label className="block font-semibold text-slate-700">Reviewer Comment</label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Enter review observations or missing document request..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction('Verified', 'KYC Approved')}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md inline-flex items-center justify-center gap-1"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Approve KYC
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction('Incomplete', 'Requested Additional Info')}
                    className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-md"
                  >
                    Request Info / Send Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction('Failed', 'Marked Verification Failed')}
                    className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md"
                  >
                    Mark Verification Failed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const edd = escalateKycToEdd(selectedKyc.customerId, comment || `Escalated from KYC case ${selectedKyc.id}`);
                      updateKycCase(selectedKyc.id, { status: 'Under Review' }, `Escalated to ${edd.id}`, comment);
                      toast({ variant: 'warning', title: `Escalated to EDD (${edd.id})` });
                      setSelectedKycId(null);
                      navigate('/edd');
                    }}
                    className="px-3 py-2 bg-navy-800 hover:bg-navy-900 text-white font-semibold rounded-md inline-flex items-center justify-center gap-1"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" /> Escalate for EDD
                  </button>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase tracking-wider text-slate-700 mb-2">Review Timeline</h4>
              <ActivityTimeline
                items={selectedKyc.timeline.map((t) => ({
                  id: t.id,
                  timestamp: t.timestamp,
                  actor: t.user,
                  action: t.action,
                  details: t.comment,
                }))}
              />
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
