import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Briefcase, CheckCircle2, Clock, ShieldAlert, UserPlus } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer } from '@/components/common/Dialogs';
import { ActivityTimeline } from '@/components/common/TimelineAndMatrix';
import { useToast } from '@/components/ui/Toast';
import { Alert } from '@/types';
import { formatDateTime } from '@/lib/utils';

export const AlertsPage: React.FC = () => {
  const { alerts, users, updateAlert, createCaseFromAlert, canEdit, currentUser } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [assignee, setAssignee] = useState('Kabwe Lungu');

  const editable = canEdit('alerts');
  const selected = alerts.find((a) => a.id === selectedId) || null;
  const analysts = users.filter((u) => u.status === 'Active' && (u.role === 'investigation_analyst' || u.role === 'aml_officer'));

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (typeFilter !== 'All' && a.type !== typeFilter) return false;
      if (riskFilter !== 'All' && a.riskLevel !== riskFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      return true;
    });
  }, [alerts, typeFilter, riskFilter, statusFilter]);

  const columns: ColumnDef<Alert>[] = [
    { key: 'id', header: 'Alert ID', sortable: true, render: (a) => <span className="font-mono font-semibold text-navy-900">{a.id}</span> },
    { key: 'type', header: 'Alert Type', sortable: true, render: (a) => a.type },
    { key: 'customerName', header: 'Customer', sortable: true, render: (a) => <span className="font-semibold text-slate-900">{a.customerName}</span> },
    { key: 'relatedTransactionId', header: 'Related Ref', render: (a) => <span className="font-mono text-[11px]">{a.relatedTransactionId || a.relatedScreeningId || '—'}</span> },
    { key: 'riskLevel', header: 'Risk', sortable: true, sortValue: (a) => a.riskScore, render: (a) => <RiskBadge risk={a.riskLevel} score={a.riskScore} /> },
    { key: 'triggerReason', header: 'Trigger Reason', render: (a) => <span className="line-clamp-1 max-w-xs">{a.triggerReason}</span> },
    { key: 'assignedAnalyst', header: 'Analyst', sortable: true, render: (a) => a.assignedAnalyst },
    { key: 'createdDate', header: 'Created', sortable: true, render: (a) => formatDateTime(a.createdDate) },
    { key: 'status', header: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Alert Management Operations Center"
        subtitle="Unified triage queue across Transaction Monitoring, Sanctions, PIP, Adverse Media and Customer Risk Reviews"
        breadcrumbs={[{ label: 'Screening & Monitoring' }, { label: 'Alert Management' }]}
        demoLabel="DEMO QUEUE"
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard title="Open Alerts" value={alerts.filter((a) => a.status === 'Open' || a.status === 'In Review').length} icon={AlertTriangle} tone="amber" onClick={() => setStatusFilter('Open')} />
        <StatCard title="Critical Alerts" value={alerts.filter((a) => a.riskLevel === 'Critical' && a.status !== 'Closed').length} icon={ShieldAlert} tone="red" onClick={() => setRiskFilter('Critical')} />
        <StatCard title="High Priority" value={alerts.filter((a) => a.riskLevel === 'High' && a.status !== 'Closed').length} icon={AlertTriangle} tone="red" onClick={() => setRiskFilter('High')} />
        <StatCard title="Unassigned" value={alerts.filter((a) => a.assignedAnalyst === 'Unassigned').length} icon={UserPlus} tone="amber" />
        <StatCard title="Escalated" value={alerts.filter((a) => a.status === 'Escalated').length} icon={Clock} tone="navy" onClick={() => setStatusFilter('Escalated')} />
        <StatCard title="Closed / FP" value={alerts.filter((a) => a.status === 'Closed' || a.status === 'False Positive').length} icon={CheckCircle2} tone="green" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(a) => a.id}
        onRowClick={(a) => setSelectedId(a.id)}
        searchPlaceholder="Search alert ID, customer, trigger..."
        searchFilter={(a, q) =>
          a.id.toLowerCase().includes(q) ||
          a.customerName.toLowerCase().includes(q) ||
          a.triggerReason.toLowerCase().includes(q)
        }
        exportFilename="aegis_alerts_queue"
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              <option value="All">All Alert Types</option>
              <option value="Transaction Monitoring">Transaction Monitoring</option>
              <option value="Sanctions Screening">Sanctions Screening</option>
              <option value="PIP Screening">PIP Screening</option>
              <option value="Adverse Media">Adverse Media</option>
              <option value="Customer Risk Review">Customer Risk Review</option>
            </select>
            <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              <option value="All">All Risks</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="Escalated">Escalated</option>
              <option value="False Positive">False Positive</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Alert Triage — ${selected.id}` : ''}
        subtitle={selected ? `${selected.type} · ${selected.customerName}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RiskBadge risk={selected.riskLevel} score={selected.riskScore} />
                <StatusBadge status={selected.status} />
              </div>
              <button onClick={() => navigate(`/customers/${selected.customerId}`)} className="text-teal-700 font-medium hover:underline">
                View Customer →
              </button>
            </div>

            <div className="p-3 border border-slate-200 rounded-md space-y-2">
              <div className="font-semibold text-slate-900">Trigger Summary</div>
              <p className="text-slate-700">{selected.triggerReason}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selected.indicators.map((ind, i) => (
                  <span key={i} className="px-2 py-0.5 bg-navy-50 text-navy-800 rounded text-[11px] font-medium">
                    {ind}
                  </span>
                ))}
              </div>
            </div>

            {selected.linkedCaseId && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-md flex items-center justify-between">
                <span className="font-medium text-teal-900">Linked Investigation: <strong className="font-mono">{selected.linkedCaseId}</strong></span>
                <button onClick={() => navigate(`/investigations/${selected.linkedCaseId}`)} className="text-teal-800 font-semibold hover:underline">
                  Open Case →
                </button>
              </div>
            )}

            {editable && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex gap-2">
                  <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white">
                    {analysts.map((u) => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      updateAlert(selected.id, { assignedAnalyst: assignee, status: 'In Review' }, `Assigned to ${assignee}`);
                      toast({ variant: 'success', title: `Assigned to ${assignee}` });
                    }}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-md font-semibold hover:bg-slate-50"
                  >
                    Assign
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      updateAlert(selected.id, { status: 'In Review', assignedAnalyst: selected.assignedAnalyst === 'Unassigned' ? (currentUser?.name || 'Kabwe Lungu') : selected.assignedAnalyst }, 'Marked In Review');
                      toast({ variant: 'info', title: 'Alert In Review' });
                    }}
                    className="px-3 py-2 bg-sky-600 text-white font-semibold rounded-md"
                  >
                    Mark In Review
                  </button>
                  <button
                    onClick={() => {
                      updateAlert(selected.id, { status: 'False Positive' }, 'Marked False Positive');
                      toast({ variant: 'success', title: 'Marked False Positive' });
                    }}
                    className="px-3 py-2 bg-slate-600 text-white font-semibold rounded-md"
                  >
                    Mark False Positive
                  </button>
                  {!selected.linkedCaseId && (
                    <button
                      onClick={() => {
                        const created = createCaseFromAlert(selected.id, assignee, selected.riskLevel === 'Critical' ? 'Critical' : 'High');
                        if (created) {
                          toast({ variant: 'warning', title: `Case ${created.id} Created` });
                          navigate(`/investigations/${created.id}`);
                        }
                      }}
                      className="col-span-2 px-3 py-2 bg-navy-800 hover:bg-navy-900 text-white font-semibold rounded-md inline-flex items-center justify-center gap-1.5"
                    >
                      <Briefcase className="h-3.5 w-3.5" /> Create Investigation Case &amp; Escalate
                    </button>
                  )}
                  <button
                    onClick={() => {
                      updateAlert(selected.id, { status: 'Closed' }, 'Alert Closed');
                      toast({ variant: 'success', title: 'Alert Closed' });
                    }}
                    className="col-span-2 px-3 py-2 bg-emerald-600 text-white font-semibold rounded-md"
                  >
                    Close Alert
                  </button>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-2">Alert Activity Timeline</h4>
              <ActivityTimeline
                items={selected.timeline.map((t) => ({
                  id: t.id,
                  timestamp: t.timestamp,
                  actor: t.user,
                  action: t.action,
                  details: t.notes,
                }))}
              />
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
