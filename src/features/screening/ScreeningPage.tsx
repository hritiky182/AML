import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Play, Radar, ShieldAlert, XCircle } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { ScreeningCategory, ScreeningRecord } from '@/types';
import { formatDateTime } from '@/lib/utils';

export const ScreeningPage: React.FC<{ historyMode?: boolean }> = ({ historyMode = false }) => {
  const { screeningRecords, customers, runSimulatedScreening, updateScreeningRecord, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRunModal, setShowRunModal] = useState(false);

  const [runCustomerId, setRunCustomerId] = useState(customers[0]?.id || '');
  const [runCategory, setRunCategory] = useState<ScreeningCategory>('Sanctions Screening');
  const [decisionNote, setDecisionNote] = useState('');

  const editable = canEdit('screening');
  const selected = screeningRecords.find((s) => s.id === selectedId) || null;

  const filtered = useMemo(() => {
    return screeningRecords.filter((s) => {
      if (categoryFilter !== 'All' && s.screeningType !== categoryFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      return true;
    });
  }, [screeningRecords, categoryFilter, statusFilter]);

  const columns: ColumnDef<ScreeningRecord>[] = [
    { key: 'id', header: 'Screening ID', sortable: true, render: (s) => <span className="font-mono font-semibold text-navy-900">{s.id}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (s) => <span className="font-semibold text-slate-900">{s.customerName}</span> },
    { key: 'screeningType', header: 'Category', sortable: true, render: (s) => s.screeningType },
    { key: 'matchedEntity', header: 'Matched Entity (Demo)', render: (s) => <span className="line-clamp-1 max-w-[200px]">{s.matchedEntity}</span> },
    { key: 'sourceList', header: 'Source List', render: (s) => <span className="text-[11px]">{s.sourceList}</span> },
    {
      key: 'matchScore',
      header: 'Match Score',
      sortable: true,
      render: (s) => <span className="font-mono font-bold text-navy-900">{s.matchScore}%</span>,
    },
    { key: 'riskLevel', header: 'Risk', sortable: true, render: (s) => <RiskBadge risk={s.riskLevel} /> },
    { key: 'screeningDate', header: 'Date', sortable: true, render: (s) => formatDateTime(s.screeningDate) },
    { key: 'status', header: 'Status', sortable: true, render: (s) => <StatusBadge status={s.status} /> },
    { key: 'assignedOfficer', header: 'Officer', render: (s) => s.assignedOfficer },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={historyMode ? 'Screening History & Audit Records' : 'Sanctions, PIP & Watchlist Screening'}
        subtitle="Simulated real-time screening across OFAC, UN, EU, Bank of Zambia, PIP and Adverse Media demo feeds"
        breadcrumbs={[{ label: 'Screening & Monitoring' }, { label: historyMode ? 'Screening History' : 'Sanctions Screening' }]}
        demoLabel="SIMULATED SCREENING"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowRunModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Play className="h-3.5 w-3.5" /> Run Simulated Screening
            </button>
          )
        }
      />

      {!historyMode && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <StatCard title="Total Screenings" value={screeningRecords.length} icon={Radar} tone="navy" />
          <StatCard title="Potential Matches" value={screeningRecords.filter((s) => s.status === 'Potential Match').length} icon={ShieldAlert} tone="amber" onClick={() => setStatusFilter('Potential Match')} />
          <StatCard title="Confirmed Matches" value={screeningRecords.filter((s) => s.status === 'Confirmed Match').length} icon={XCircle} tone="red" onClick={() => setStatusFilter('Confirmed Match')} />
          <StatCard title="False Positives" value={screeningRecords.filter((s) => s.status === 'False Positive').length} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('False Positive')} />
          <StatCard title="Pending Review" value={screeningRecords.filter((s) => s.status === 'Pending Review').length} icon={Radar} tone="amber" onClick={() => setStatusFilter('Pending Review')} />
        </div>
      )}

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(s) => s.id}
        onRowClick={(s) => setSelectedId(s.id)}
        searchPlaceholder="Search screening ID, customer, matched entity..."
        searchFilter={(s, q) =>
          s.id.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.matchedEntity.toLowerCase().includes(q)
        }
        exportFilename="aegis_screening_records"
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              <option value="All">All Categories</option>
              <option value="Sanctions Screening">Sanctions Screening</option>
              <option value="PIP Screening">PIP Screening</option>
              <option value="Adverse Media Screening">Adverse Media Screening</option>
              <option value="Local Watchlist Screening">Local Watchlist Screening</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              <option value="All">All Dispositions</option>
              <option value="Potential Match">Potential Match</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Confirmed Match">Confirmed Match</option>
              <option value="Escalated">Escalated</option>
              <option value="False Positive">False Positive</option>
            </select>
          </div>
        }
      />

      {/* Screening Detail Drawer */}
      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Screening Match — ${selected.id}` : ''}
        subtitle={selected ? `${selected.screeningType} · ${selected.sourceList}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">Match Confidence: {selected.matchScore}%</div>
                <div className="text-[11px] text-slate-500">Fictional demo match for screening workflow verification</div>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 border border-slate-200 rounded-md">
                <div className="text-[10px] font-semibold uppercase text-slate-500 mb-1">Customer Profile</div>
                <div className="font-semibold text-slate-900">{selected.customerName}</div>
                <div className="text-slate-500 font-mono">{selected.customerId}</div>
                <button onClick={() => navigate(`/customers/${selected.customerId}`)} className="mt-2 text-teal-700 hover:underline">
                  View Customer →
                </button>
              </div>
              <div className="p-3 border border-slate-200 rounded-md bg-amber-50/30">
                <div className="text-[10px] font-semibold uppercase text-slate-500 mb-1">Matched Watchlist Record (Demo)</div>
                <div className="font-semibold text-slate-900">{selected.matchedEntity}</div>
                <div className="text-slate-600">Country: {selected.matchedEntityCountry}</div>
                {selected.matchedEntityDob && <div className="text-slate-600">DOB: {selected.matchedEntityDob}</div>}
              </div>
            </div>

            <div className="p-3 border border-slate-200 rounded-md space-y-1.5">
              <div className="font-semibold text-slate-800">Similarity Breakdown</div>
              <div className="flex justify-between"><span>Name Similarity</span><strong>{selected.nameSimilarity}%</strong></div>
              {selected.dobSimilarity !== undefined && <div className="flex justify-between"><span>DOB Similarity</span><strong>{selected.dobSimilarity}%</strong></div>}
              <div className="flex justify-between"><span>Country Match</span><strong>{selected.countryMatch ? 'Yes' : 'No'}</strong></div>
              <div className="flex justify-between"><span>Matching Fields</span><strong>{selected.matchingFields.join(', ')}</strong></div>
            </div>

            {editable && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <label className="block font-semibold text-slate-700">Disposition Note</label>
                <textarea
                  rows={2}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Enter match rationale or false-positive justification..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      updateScreeningRecord(selected.id, 'False Positive', decisionNote || 'Cleared as False Positive');
                      toast({ variant: 'success', title: 'Marked False Positive' });
                      setDecisionNote('');
                    }}
                    className="px-3 py-2 bg-emerald-600 text-white font-semibold rounded-md"
                  >
                    Mark False Positive
                  </button>
                  <button
                    onClick={() => {
                      updateScreeningRecord(selected.id, 'Confirmed Match', decisionNote || 'Confirmed Match', true);
                      toast({ variant: 'error', title: 'Confirmed Match & Opened Case' });
                      setDecisionNote('');
                    }}
                    className="px-3 py-2 bg-red-600 text-white font-semibold rounded-md"
                  >
                    Confirm Match &amp; Open Case
                  </button>
                  <button
                    onClick={() => {
                      updateScreeningRecord(selected.id, 'Escalated', decisionNote || 'Escalated for investigation', true);
                      toast({ variant: 'warning', title: 'Escalated to Investigation' });
                      setDecisionNote('');
                    }}
                    className="col-span-2 px-3 py-2 bg-navy-800 text-white font-semibold rounded-md"
                  >
                    Escalate &amp; Create Investigation Case
                  </button>
                </div>
              </div>
            )}

            {selected.notes.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-semibold uppercase text-slate-700">Decision Notes</h4>
                {selected.notes.map((n) => (
                  <div key={n.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                    <div className="font-semibold">{n.user} · {formatDateTime(n.timestamp)}</div>
                    <div className="text-slate-700 mt-0.5">{n.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Run Screening Modal */}
      <Modal
        open={showRunModal}
        onClose={() => setShowRunModal(false)}
        title="Run Simulated Screening Check"
        subtitle="Demonstrates real-time screening against fictional local & global watchlist feeds"
        footer={
          <>
            <button onClick={() => setShowRunModal(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                const res = runSimulatedScreening(runCustomerId, runCategory);
                toast({
                  variant: res.status === 'Potential Match' ? 'warning' : 'success',
                  title: `Screening Complete: ${res.status}`,
                  description: `${res.customerName} (${res.matchScore}% score)`,
                });
                setShowRunModal(false);
                setSelectedId(res.id);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Execute Screening
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Target Customer</label>
            <select value={runCustomerId} onChange={(e) => setRunCustomerId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
              {customers.filter((c) => !c.archived).map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Screening Category</label>
            <select value={runCategory} onChange={(e) => setRunCategory(e.target.value as ScreeningCategory)} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
              <option value="Sanctions Screening">Sanctions Screening (OFAC / UN / EU Demo)</option>
              <option value="PIP Screening">PIP Screening (Prominent Influential Persons)</option>
              <option value="Adverse Media Screening">Adverse Media Screening</option>
              <option value="Local Watchlist Screening">Bank of Zambia &amp; Internal Watchlist</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};
