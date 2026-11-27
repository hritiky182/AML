import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, CheckCircle2, Play, Settings2, ShieldAlert, Sliders } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { MonitoringRule, RiskRating, Transaction } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export const TransactionMonitoringPage: React.FC = () => {
  const { transactions, monitoringRules, alerts, updateMonitoringRule, runTransactionMonitoring, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'transactions' | 'rules'>('transactions');
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(searchParams.get('txn'));
  const [editingRule, setEditingRule] = useState<MonitoringRule | null>(null);
  const [runSummary, setRunSummary] = useState<ReturnType<typeof runTransactionMonitoring> | null>(null);

  const editable = canEdit('transaction_monitoring');
  const selectedTxn = transactions.find((t) => t.id === selectedTxnId) || null;

  const relatedTxns = useMemo(() => {
    if (!selectedTxn) return [];
    return transactions.filter((t) => t.customerId === selectedTxn.customerId && t.id !== selectedTxn.id).slice(0, 6);
  }, [transactions, selectedTxn]);

  const relatedAlerts = useMemo(() => {
    if (!selectedTxn) return [];
    return alerts.filter((a) => a.relatedTransactionId === selectedTxn.id);
  }, [alerts, selectedTxn]);

  const filteredTxns = useMemo(() => {
    return transactions.filter((t) => {
      if (riskFilter !== 'All' && t.riskLevel !== riskFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      return true;
    });
  }, [transactions, riskFilter, statusFilter, typeFilter]);

  const handleRunEngine = () => {
    const summary = runTransactionMonitoring();
    setRunSummary(summary);
    toast({
      variant: summary.newAlertsCreated > 0 ? 'warning' : 'success',
      title: 'Simulated Monitoring Run Complete',
      description: `Evaluated ${summary.evaluatedTransactions} transactions; generated ${summary.newAlertsCreated} new alert(s).`,
    });
  };

  const txnColumns: ColumnDef<Transaction>[] = [
    { key: 'id', header: 'TXN ID', sortable: true, render: (t) => <span className="font-mono font-semibold text-navy-900">{t.id}</span> },
    { key: 'date', header: 'Date / Time', sortable: true, render: (t) => <span className="whitespace-nowrap">{formatDateTime(t.date)}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (t) => <span className="font-semibold text-slate-900">{t.customerName}</span> },
    { key: 'type', header: 'Type', sortable: true, render: (t) => t.type },
    {
      key: 'amountZmwEquivalent',
      header: 'Amount',
      sortable: true,
      sortValue: (t) => t.amountZmwEquivalent,
      render: (t) => (
        <div className="tabular-nums">
          <div className="font-semibold text-slate-900">{formatCurrency(t.amount, t.currency)}</div>
          {t.currency !== 'ZMW' && <div className="text-[10px] text-slate-500">≈ {formatCurrency(t.amountZmwEquivalent, 'ZMW')}</div>}
        </div>
      ),
    },
    { key: 'counterparty', header: 'Counterparty', render: (t) => <span className="line-clamp-1 max-w-[160px]">{t.counterparty}</span> },
    {
      key: 'corridor',
      header: 'Corridor',
      render: (t) => (
        <span className="text-[11px] whitespace-nowrap">
          {t.originCountry} → {t.destinationCountry}
        </span>
      ),
    },
    { key: 'monitoringRuleName', header: 'Triggered Rule', render: (t) => t.monitoringRuleName ? <span className="text-[11px] font-medium text-navy-800">{t.monitoringRuleName}</span> : <span className="text-slate-400">—</span> },
    { key: 'riskScore', header: 'Risk', sortable: true, render: (t) => <RiskBadge risk={t.riskLevel} score={t.riskScore} /> },
    { key: 'status', header: 'Status', sortable: true, render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transaction Monitoring System (TMS)"
        subtitle="Rule-based behavioral monitoring, structuring detection, high-risk corridor tracking & simulated rule engine"
        breadcrumbs={[{ label: 'Screening & Monitoring' }, { label: 'Transaction Monitoring' }]}
        demoLabel="SIMULATED ENGINE"
        actions={
          <button
            type="button"
            onClick={handleRunEngine}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md shadow-sm"
          >
            <Play className="h-3.5 w-3.5" />
            Run Transaction Monitoring
          </button>
        }
      />

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard title="Total Monitored" value={transactions.length} icon={Activity} tone="navy" />
        <StatCard title="Flagged Txns" value={transactions.filter((t) => t.status === 'Flagged').length} icon={AlertTriangle} tone="red" onClick={() => setStatusFilter('Flagged')} />
        <StatCard title="High / Critical Risk" value={transactions.filter((t) => t.riskLevel === 'High' || t.riskLevel === 'Critical').length} icon={ShieldAlert} tone="red" />
        <StatCard title="Pending Review" value={transactions.filter((t) => t.status === 'Pending Review').length} icon={Activity} tone="amber" onClick={() => setStatusFilter('Pending Review')} />
        <StatCard title="Cleared Txns" value={transactions.filter((t) => t.status === 'Cleared').length} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('Cleared')} />
        <StatCard title="Active Rules" value={`${monitoringRules.filter((r) => r.enabled).length} / ${monitoringRules.length}`} icon={Sliders} tone="teal" onClick={() => setTab('rules')} />
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-4">
        <button
          type="button"
          onClick={() => setTab('transactions')}
          className={`py-2 text-xs font-semibold border-b-2 ${tab === 'transactions' ? 'border-teal-600 text-navy-900' : 'border-transparent text-slate-500'}`}
        >
          Monitored Transactions ({transactions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`py-2 text-xs font-semibold border-b-2 ${tab === 'rules' ? 'border-teal-600 text-navy-900' : 'border-transparent text-slate-500'}`}
        >
          Monitoring Rules Configuration ({monitoringRules.length})
        </button>
      </div>

      {tab === 'transactions' ? (
        <DataTable
          data={filteredTxns}
          columns={txnColumns}
          rowKey={(t) => t.id}
          onRowClick={(t) => setSelectedTxnId(t.id)}
          searchPlaceholder="Search TXN ID, customer, counterparty, country..."
          searchFilter={(t, q) =>
            t.id.toLowerCase().includes(q) ||
            t.customerName.toLowerCase().includes(q) ||
            t.counterparty.toLowerCase().includes(q) ||
            t.destinationCountry.toLowerCase().includes(q)
          }
          exportFilename="aegis_monitored_transactions"
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
                <option value="All">All Types</option>
                <option value="Cash Deposit">Cash Deposit</option>
                <option value="Cash Withdrawal">Cash Withdrawal</option>
                <option value="Wire Transfer">Wire Transfer</option>
                <option value="RTGS">RTGS</option>
                <option value="FX Trade">FX Trade</option>
                <option value="Mobile Money">Mobile Money</option>
              </select>
              <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
                <option value="All">All Risk Levels</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
                <option value="All">All Statuses</option>
                <option value="Flagged">Flagged</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Under Investigation">Under Investigation</option>
                <option value="Escalated">Escalated</option>
                <option value="Cleared">Cleared</option>
              </select>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {monitoringRules.map((rule) => (
            <div key={rule.id} className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">{rule.id} · {rule.category}</span>
                    <h4 className="text-sm font-semibold text-slate-900 mt-0.5">{rule.name}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge risk={rule.riskLevel} />
                    <StatusBadge status={rule.enabled ? 'Active' : 'Disabled'} />
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2">{rule.description}</p>
                <div className="grid grid-cols-3 gap-2 mt-3 p-2.5 bg-slate-50 rounded border border-slate-100 text-[11px]">
                  <div><span className="text-slate-500 block">Threshold</span><strong>{formatCurrency(rule.thresholdAmount, 'ZMW')}</strong></div>
                  <div><span className="text-slate-500 block">Segment</span><strong>{rule.segment}</strong></div>
                  <div><span className="text-slate-500 block">Total Hits</span><strong className="tabular-nums">{rule.hitsCount}</strong></div>
                </div>
              </div>
              {editable && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      updateMonitoringRule(rule.id, { enabled: !rule.enabled });
                      toast({ variant: 'info', title: `${rule.id} ${!rule.enabled ? 'Enabled' : 'Disabled'}` });
                    }}
                    className="font-medium text-slate-700 hover:text-navy-900"
                  >
                    {rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRule(rule)}
                    className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                  >
                    <Settings2 className="h-3.5 w-3.5" /> Configure Threshold
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Transaction Detail Drawer */}
      <DetailDrawer
        open={Boolean(selectedTxn)}
        onClose={() => setSelectedTxnId(null)}
        title={selectedTxn ? `Transaction Detail — ${selectedTxn.id}` : ''}
        subtitle={selectedTxn ? `${selectedTxn.customerName} · ${formatDateTime(selectedTxn.date)}` : ''}
      >
        {selectedTxn && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-slate-900 tabular-nums">
                  {formatCurrency(selectedTxn.amount, selectedTxn.currency)}
                </div>
                <div className="text-slate-500">{selectedTxn.type} via {selectedTxn.channel}</div>
              </div>
              <div className="flex items-center gap-2">
                <RiskBadge risk={selectedTxn.riskLevel} score={selectedTxn.riskScore} />
                <StatusBadge status={selectedTxn.status} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 p-3 border border-slate-200 rounded-md">
              <div><span className="text-slate-500 block">Customer</span><button onClick={() => navigate(`/customers/${selectedTxn.customerId}`)} className="font-semibold text-teal-700 hover:underline">{selectedTxn.customerName}</button></div>
              <div><span className="text-slate-500 block">Account</span><span className="font-mono">{selectedTxn.accountNumber}</span></div>
              <div><span className="text-slate-500 block">Counterparty</span><span>{selectedTxn.counterparty}</span></div>
              <div><span className="text-slate-500 block">Counterparty Acct</span><span className="font-mono">{selectedTxn.counterpartyAccount}</span></div>
              <div><span className="text-slate-500 block">Corridor</span><span>{selectedTxn.originCountry} → {selectedTxn.destinationCountry}</span></div>
              <div><span className="text-slate-500 block">Narrative</span><span>{selectedTxn.narrative}</span></div>
            </div>

            {selectedTxn.flagReasons.length > 0 && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <h4 className="font-semibold text-red-800 mb-1">Monitoring Rule &amp; Risk Indicators</h4>
                <ul className="list-disc pl-4 space-y-1 text-red-700">
                  {selectedTxn.flagReasons.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}

            {relatedAlerts.length > 0 && (
              <div>
                <h4 className="font-semibold uppercase text-slate-700 mb-1.5">Linked Alerts</h4>
                {relatedAlerts.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => navigate(`/alerts?id=${a.id}`)}
                    className="p-2.5 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-mono font-semibold text-navy-900">{a.id} — {a.monitoringRuleName}</span>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-1.5">Related Customer Transactions</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                {relatedTxns.length === 0 ? (
                  <p className="p-3 text-slate-500">No other recent transactions for this customer.</p>
                ) : (
                  relatedTxns.map((rt) => (
                    <div key={rt.id} onClick={() => setSelectedTxnId(rt.id)} className="p-2 hover:bg-slate-50 cursor-pointer flex items-center justify-between">
                      <span><strong className="font-mono">{rt.id}</strong> · {rt.type}</span>
                      <span className="tabular-nums font-medium">{formatCurrency(rt.amount, rt.currency)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Edit Rule Modal */}
      {editingRule && (
        <Modal
          open={Boolean(editingRule)}
          onClose={() => setEditingRule(null)}
          title={`Configure Rule — ${editingRule.id}`}
          footer={
            <>
              <button onClick={() => setEditingRule(null)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
              <button
                onClick={() => {
                  updateMonitoringRule(editingRule.id, {
                    thresholdAmount: editingRule.thresholdAmount,
                    riskLevel: editingRule.riskLevel,
                    description: editingRule.description,
                  });
                  toast({ variant: 'success', title: 'Monitoring Rule Updated' });
                  setEditingRule(null);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
              >
                Save Rule
              </button>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Threshold Amount (ZMW)</label>
              <input
                type="number"
                value={editingRule.thresholdAmount}
                onChange={(e) => setEditingRule({ ...editingRule, thresholdAmount: Number(e.target.value) })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Rule Risk Level</label>
              <select
                value={editingRule.riskLevel}
                onChange={(e) => setEditingRule({ ...editingRule, riskLevel: e.target.value as RiskRating })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={editingRule.description}
                onChange={(e) => setEditingRule({ ...editingRule, description: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Simulated Monitoring Run Summary */}
      {runSummary && (
        <Modal
          open={Boolean(runSummary)}
          onClose={() => setRunSummary(null)}
          title="Simulated Transaction Monitoring Run Summary"
          subtitle="Illustrative rule evaluation against seeded transactions (non-duplicate)"
          footer={
            <button onClick={() => setRunSummary(null)} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">
              Close
            </button>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded"><div className="text-lg font-bold">{runSummary.evaluatedTransactions}</div><div className="text-slate-500">Transactions Checked</div></div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded"><div className="text-lg font-bold">{runSummary.rulesApplied}</div><div className="text-slate-500">Active Rules</div></div>
              <div className="p-3 bg-teal-50 border border-teal-200 rounded"><div className="text-lg font-bold text-teal-800">{runSummary.newAlertsCreated}</div><div className="text-teal-700">New Alerts Created</div></div>
            </div>
            {runSummary.alerts.length === 0 ? (
              <p className="text-slate-600">All matching transactions already have active alerts logged (deduplication prevented duplicate alerts).</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                {runSummary.alerts.map((a) => (
                  <div key={a.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-semibold">{a.id}</span> · {a.customerName}
                      <p className="text-slate-500">{a.triggerReason}</p>
                    </div>
                    <RiskBadge risk={a.riskLevel} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
