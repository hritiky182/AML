import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CheckCircle2, Clock, FolderSearch, Plus, ShieldAlert, UserCog } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { PriorityBadge, RiskBadge, StatusBadge } from '@/components/common/Badges';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { InvestigationCase, PriorityLevel } from '@/types';
import { formatDate } from '@/lib/utils';

export const InvestigationsPage: React.FC<{ viewMode?: 'all' | 'assignments' | 'evidence' }> = ({
  viewMode = 'all',
}) => {
  const { investigationCases, customers, users, createInvestigationCase, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [caseType, setCaseType] = useState<InvestigationCase['caseType']>('Structuring / Smurfing');
  const [priority, setPriority] = useState<PriorityLevel>('High');
  const [investigator, setInvestigator] = useState('Kabwe Lungu');
  const [description, setDescription] = useState('');

  const editable = canEdit('investigations');
  const investigators = users.filter((u) => u.status === 'Active' && (u.role === 'investigation_analyst' || u.role === 'aml_officer'));

  const filtered = useMemo(() => {
    return investigationCases.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (viewMode === 'evidence' && c.evidence.length === 0 && c.notes.length === 0) return false;
      return true;
    });
  }, [investigationCases, statusFilter, viewMode]);

  const columns: ColumnDef<InvestigationCase>[] = [
    { key: 'id', header: 'Case ID', sortable: true, render: (c) => <span className="font-mono font-semibold text-navy-900">{c.id}</span> },
    { key: 'title', header: 'Case Title', sortable: true, render: (c) => <span className="font-semibold text-slate-900">{c.title}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (c) => c.customerName },
    { key: 'caseType', header: 'Case Type', sortable: true, render: (c) => c.caseType },
    { key: 'riskLevel', header: 'Risk', sortable: true, render: (c) => <RiskBadge risk={c.riskLevel} /> },
    { key: 'priority', header: 'Priority', sortable: true, render: (c) => <PriorityBadge priority={c.priority} /> },
    { key: 'assignedInvestigator', header: 'Investigator', sortable: true, render: (c) => c.assignedInvestigator },
    { key: 'evidenceCount', header: 'Evidence / Notes', render: (c) => <span className="text-[11px] font-mono">{c.evidence.length} docs · {c.notes.length} notes</span> },
    { key: 'dueDate', header: 'Due Date', sortable: true, render: (c) => formatDate(c.dueDate) },
    { key: 'status', header: 'Status', sortable: true, render: (c) => <StatusBadge status={c.status} /> },
  ];

  const handleCreate = () => {
    const cust = customers.find((c) => c.id === customerId);
    if (!title.trim() || !cust) return;
    const created = createInvestigationCase({
      title: title.trim(),
      customerId: cust.id,
      customerName: cust.name,
      caseType,
      description: description.trim() || 'Manual investigation opened from FIU queue.',
      riskLevel: cust.riskRating,
      priority,
      assignedInvestigator: investigator,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: investigator === 'Unassigned' ? 'New' : 'Assigned',
      linkedAlertIds: [],
      linkedTransactionIds: [],
      suspiciousIndicators: ['Manual FIU Escalation'],
      relatedEntities: [],
    });
    toast({ variant: 'success', title: `Investigation Case ${created.id} Created` });
    setShowCreate(false);
    navigate(`/investigations/${created.id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          viewMode === 'assignments'
            ? 'Case Assignments & Workload'
            : viewMode === 'evidence'
            ? 'Case Evidence & Investigation Notes'
            : 'Investigation & Case Management'
        }
        subtitle="Centralized financial crime investigation workspace with linked alerts, evidence repository, collaboration notes and STR escalation"
        breadcrumbs={[{ label: 'Investigations' }, { label: viewMode === 'assignments' ? 'Case Assignments' : viewMode === 'evidence' ? 'Evidence & Notes' : 'Investigation Cases' }]}
        demoLabel="FIU WORKSPACE"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Plus className="h-4 w-4" /> New Investigation Case
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard title="Open Cases" value={investigationCases.filter((c) => c.status !== 'Closed').length} icon={Briefcase} tone="navy" onClick={() => setStatusFilter('All')} />
        <StatCard title="Critical Cases" value={investigationCases.filter((c) => c.riskLevel === 'Critical' && c.status !== 'Closed').length} icon={ShieldAlert} tone="red" />
        <StatCard title="Under Investigation" value={investigationCases.filter((c) => c.status === 'Under Investigation').length} icon={FolderSearch} tone="teal" onClick={() => setStatusFilter('Under Investigation')} />
        <StatCard title="Pending Review" value={investigationCases.filter((c) => c.status === 'Pending Review').length} icon={Clock} tone="amber" onClick={() => setStatusFilter('Pending Review')} />
        <StatCard title="Escalated" value={investigationCases.filter((c) => c.status === 'Escalated').length} icon={UserCog} tone="red" onClick={() => setStatusFilter('Escalated')} />
        <StatCard title="Closed / Resolved" value={investigationCases.filter((c) => c.status === 'Closed' || c.status === 'Resolved').length} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('Closed')} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(c) => c.id}
        onRowClick={(c) => navigate(`/investigations/${c.id}`)}
        searchPlaceholder="Search case ID, title, customer, investigator..."
        searchFilter={(c, q) =>
          c.id.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.customerName.toLowerCase().includes(q) ||
          c.assignedInvestigator.toLowerCase().includes(q)
        }
        exportFilename="aegis_investigation_cases"
        toolbarExtra={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
            <option value="All">All Case Statuses</option>
            <option value="New">New</option>
            <option value="Assigned">Assigned</option>
            <option value="Under Investigation">Under Investigation</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Escalated">Escalated</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        }
      />

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Open New Investigation Case"
        footer={
          <>
            <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button onClick={handleCreate} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">Open Case</button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Case Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Unexplained Cross-Border Remittances" className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Customer</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                {customers.filter((c) => !c.archived).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Case Type</label>
              <select value={caseType} onChange={(e) => setCaseType(e.target.value as InvestigationCase['caseType'])} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="Structuring / Smurfing">Structuring / Smurfing</option>
                <option value="Sanctions Match">Sanctions Match</option>
                <option value="PIP Exposure">PIP Exposure</option>
                <option value="Unusual Cross-Border Wire">Unusual Cross-Border Wire</option>
                <option value="Trade-Based ML">Trade-Based ML</option>
                <option value="Adverse Media">Adverse Media</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Assign Investigator</label>
              <select value={investigator} onChange={(e) => setInvestigator(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                {investigators.map((u) => (
                  <option key={u.id} value={u.name}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Initial Summary</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
