import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Download, FileSpreadsheet, Plus } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { CtrReport } from '@/types';
import { downloadTextFile, formatCurrency, formatDate } from '@/lib/utils';

export const CtrReportingPage: React.FC = () => {
  const { ctrReports, customers, createCtrReport, updateCtrReport, canEdit, currentUser } = useAegis();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [custId, setCustId] = useState(customers[0]?.id || '');
  const [amount, setAmount] = useState(200000);
  const [txnRef, setTxnRef] = useState('TXN-CASH-001');
  const [branch, setBranch] = useState('Lusaka Main Branch');
  const [notes, setNotes] = useState('');

  const editable = canEdit('reporting');
  const selected = ctrReports.find((c) => c.id === selectedId) || null;

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return ctrReports;
    return ctrReports.filter((c) => c.approvalStatus === statusFilter || c.submissionStatus === statusFilter);
  }, [ctrReports, statusFilter]);

  const columns: ColumnDef<CtrReport>[] = [
    { key: 'reference', header: 'CTR Reference', sortable: true, render: (c) => <span className="font-mono font-semibold text-navy-900">{c.reference}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (c) => <span className="font-semibold text-slate-900">{c.customerName}</span> },
    { key: 'totalAmount', header: 'Amount', sortable: true, render: (c) => <span className="font-semibold tabular-nums">{formatCurrency(c.totalAmount, c.currency)}</span> },
    { key: 'reportingPeriod', header: 'Period', render: (c) => c.reportingPeriod },
    { key: 'transactionDate', header: 'TXN Date', sortable: true, render: (c) => formatDate(c.transactionDate) },
    { key: 'branchOrChannel', header: 'Branch / Channel', render: (c) => c.branchOrChannel },
    { key: 'approvalStatus', header: 'Approval', sortable: true, render: (c) => <StatusBadge status={c.approvalStatus} /> },
    { key: 'submissionStatus', header: 'Submission', sortable: true, render: (c) => <StatusBadge status={c.submissionStatus} /> },
  ];

  const handleCreate = () => {
    const cust = customers.find((c) => c.id === custId);
    if (!cust) return;
    const created = createCtrReport({
      customerId: cust.id,
      customerName: cust.name,
      accountNumber: cust.accountNumbers[0] || '1004500000',
      transactionRefs: [txnRef],
      totalAmount: amount,
      currency: 'ZMW',
      reportingPeriod: 'Nov 2026 - Week 4',
      transactionDate: new Date().toISOString().slice(0, 10),
      branchOrChannel: branch,
      reportingOfficer: currentUser?.name || 'Sepiso Kaluba',
      approvalStatus: 'Draft',
      submissionStatus: 'Not Submitted',
      notes: notes || 'Cash transaction above ZMW 150,000 reporting threshold.',
    });
    toast({ variant: 'success', title: `CTR ${created.reference} Created` });
    setShowCreate(false);
    setSelectedId(created.id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Currency Transaction Reports (CTR)"
        subtitle="Statutory threshold reporting for cash transactions >= ZMW 150,000 (simulated regulatory workflow)"
        breadcrumbs={[{ label: 'Regulatory Reporting' }, { label: 'CTR Reports' }]}
        demoLabel="SIMULATED SUBMISSION"
        actions={
          editable && (
            <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md">
              <Plus className="h-4 w-4" /> Create CTR
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total CTRs" value={ctrReports.length} icon={FileSpreadsheet} tone="navy" onClick={() => setStatusFilter('All')} />
        <StatCard title="Draft / Review" value={ctrReports.filter((c) => c.approvalStatus === 'Draft' || c.approvalStatus === 'Pending Review').length} icon={Clock} tone="amber" />
        <StatCard title="Pending Approval" value={ctrReports.filter((c) => c.approvalStatus === 'Pending Approval').length} icon={Clock} tone="amber" />
        <StatCard title="Submitted (Sim)" value={ctrReports.filter((c) => c.submissionStatus === 'Submitted (Simulated)').length} icon={CheckCircle2} tone="green" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(c) => c.id}
        onRowClick={(c) => setSelectedId(c.id)}
        searchPlaceholder="Search CTR ref or customer..."
        searchFilter={(c, q) => c.reference.toLowerCase().includes(q) || c.customerName.toLowerCase().includes(q)}
        exportFilename="aegis_ctr_reports"
      />

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `CTR Record — ${selected.reference}` : ''}
        subtitle={selected ? `${selected.customerName} · ${selected.reportingPeriod}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
              <div className="text-base font-bold tabular-nums">{formatCurrency(selected.totalAmount, selected.currency)}</div>
              <div className="flex gap-1.5"><StatusBadge status={selected.approvalStatus} /><StatusBadge status={selected.submissionStatus} /></div>
            </div>
            <div className="p-3 border border-slate-200 rounded space-y-1.5">
              <div><strong>Account:</strong> <span className="font-mono">{selected.accountNumber}</span></div>
              <div><strong>Transactions:</strong> <span className="font-mono">{selected.transactionRefs.join(', ')}</span></div>
              <div><strong>Branch / Channel:</strong> {selected.branchOrChannel}</div>
              <div><strong>Notes:</strong> {selected.notes}</div>
            </div>
            <button
              onClick={() => {
                downloadTextFile(`${selected.reference}_SAMPLE_CTR.json`, JSON.stringify({ disclaimer: 'SIMULATED DEMO CTR EXPORT', ...selected }, null, 2), 'application/json');
                toast({ variant: 'info', title: 'Sample CTR Export Downloaded' });
              }}
              className="w-full py-2 border border-slate-300 rounded-md font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export Sample CTR File
            </button>
            {editable && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <button onClick={() => { updateCtrReport(selected.id, { approvalStatus: 'Pending Approval' }, 'Submitted for Approval', 'Validated threshold'); toast({ variant: 'info', title: 'Submitted for Approval' }); }} className="px-3 py-2 bg-sky-600 text-white font-semibold rounded-md">
                  Submit for Review
                </button>
                <button onClick={() => { updateCtrReport(selected.id, { approvalStatus: 'Approved', submissionStatus: 'Ready for Submission' }, 'Approved', 'Ready for FIC batch'); toast({ variant: 'success', title: 'CTR Approved' }); }} className="px-3 py-2 bg-emerald-600 text-white font-semibold rounded-md">
                  Approve
                </button>
                <button onClick={() => { updateCtrReport(selected.id, { approvalStatus: 'Approved', submissionStatus: 'Submitted (Simulated)' }, 'Submitted (Simulated)', 'Simulated submission complete'); toast({ variant: 'success', title: 'Marked Submitted (Sim)' }); }} className="col-span-2 px-3 py-2 bg-navy-800 text-white font-semibold rounded-md">
                  Mark as Submitted (Simulated)
                </button>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Currency Transaction Report (CTR)"
        footer={
          <>
            <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button onClick={handleCreate} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">Save Draft CTR</button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Customer</label>
            <select value={custId} onChange={(e) => setCustId(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              {customers.filter((c) => !c.archived).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Cash Amount (ZMW)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Transaction Ref</label>
              <input type="text" value={txnRef} onChange={(e) => setTxnRef(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Branch / Channel</label>
            <input type="text" value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
