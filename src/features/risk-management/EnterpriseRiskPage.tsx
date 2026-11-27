import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Scale, ShieldAlert } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { RiskMatrix, calculateEnterpriseRiskLevel } from '@/components/common/TimelineAndMatrix';
import { useToast } from '@/components/ui/Toast';
import { EnterpriseRisk, EnterpriseRiskCategory } from '@/types';
import { formatDate, generateId } from '@/lib/utils';

export const EnterpriseRiskPage: React.FC<{ assessmentsMode?: boolean }> = ({
  assessmentsMode = false,
}) => {
  const { enterpriseRisks, createEnterpriseRisk, updateEnterpriseRisk, canEdit, currentUser } = useAegis();
  const { toast } = useToast();

  const [catFilter, setCatFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EnterpriseRiskCategory>('Cyber Risk');
  const [businessUnit, setBusinessUnit] = useState('Information Security & Compliance Tech');
  const [description, setDescription] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [potentialImpact, setPotentialImpact] = useState('');
  const [likelihood, setLikelihood] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [impact, setImpact] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [controls, setControls] = useState('');
  const [resL, setResL] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [resI, setResI] = useState<1 | 2 | 3 | 4 | 5>(3);

  // Mitigation add
  const [newActionText, setNewActionText] = useState('');
  const [newActionDue, setNewActionDue] = useState('2026-12-30');

  const editable = canEdit('risk_management');
  const selected = enterpriseRisks.find((r) => r.id === selectedId) || null;

  const filtered = useMemo(() => {
    if (catFilter === 'All') return enterpriseRisks;
    return enterpriseRisks.filter((r) => r.category === catFilter);
  }, [enterpriseRisks, catFilter]);

  const countsGrid = useMemo(() => {
    const grid: Record<string, number> = {};
    enterpriseRisks.forEach((r) => {
      const k = `${r.residualLikelihood}-${r.residualImpact}`;
      grid[k] = (grid[k] || 0) + 1;
    });
    return grid;
  }, [enterpriseRisks]);

  const overdueMitigations = enterpriseRisks.reduce(
    (sum, r) => sum + r.mitigationActions.filter((m) => m.status === 'Overdue').length,
    0
  );

  const columns: ColumnDef<EnterpriseRisk>[] = [
    { key: 'id', header: 'Risk ID', sortable: true, render: (r) => <span className="font-mono font-semibold text-navy-900">{r.id}</span> },
    { key: 'title', header: 'Risk Title', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.title}</span> },
    { key: 'category', header: 'Category', sortable: true, render: (r) => r.category },
    { key: 'businessUnit', header: 'Business Unit', render: (r) => <span className="text-[11px]">{r.businessUnit}</span> },
    { key: 'inherentRisk', header: 'Inherent', sortable: true, sortValue: (r) => r.inherentScore, render: (r) => <RiskBadge risk={r.inherentRisk} score={r.inherentScore} /> },
    { key: 'residualRisk', header: 'Residual', sortable: true, sortValue: (r) => r.residualScore, render: (r) => <RiskBadge risk={r.residualRisk} score={r.residualScore} /> },
    { key: 'riskOwner', header: 'Owner', sortable: true, render: (r) => r.riskOwner },
    { key: 'reviewDate', header: 'Review Date', sortable: true, render: (r) => formatDate(r.reviewDate) },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  const handleCreate = () => {
    if (!title.trim()) return;
    const inhScore = likelihood * impact;
    const resScore = resL * resI;
    const created = createEnterpriseRisk({
      title: title.trim(),
      category,
      businessUnit,
      description: description || 'Enterprise risk logged via register.',
      rootCause: rootCause || 'Pending root cause validation',
      potentialImpact: potentialImpact || 'Operational or regulatory impact',
      likelihood,
      impact,
      inherentScore: inhScore,
      inherentRisk: calculateEnterpriseRiskLevel(inhScore),
      existingControls: controls || 'Standard internal controls',
      controlEffectiveness: 'Adequate',
      residualLikelihood: resL,
      residualImpact: resI,
      residualScore: resScore,
      residualRisk: calculateEnterpriseRiskLevel(resScore),
      riskOwner: currentUser?.name || 'Thandiwe Zulu',
      status: 'Open',
      reviewDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      mitigationActions: [],
    });
    toast({ variant: 'success', title: `Risk ${created.id} Added` });
    setTitle('');
    setShowCreate(false);
    setSelectedId(created.id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={assessmentsMode ? 'Enterprise Risk Assessments & Matrix' : 'Enterprise Risk Register'}
        subtitle="Centralized tracking across Cyber Risk, Operational Risk, Credit Risk and Financial Risk with Likelihood × Impact scoring"
        breadcrumbs={[{ label: 'Risk & Governance' }, { label: assessmentsMode ? 'Risk Assessments' : 'Enterprise Risk Register' }]}
        demoLabel="DEMO SCORING MODEL"
        actions={
          editable && (
            <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md">
              <Plus className="h-4 w-4" /> Register Risk
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard title="Total Risks" value={enterpriseRisks.length} icon={Scale} tone="navy" onClick={() => setCatFilter('All')} />
        <StatCard title="Critical (Residual)" value={enterpriseRisks.filter((r) => r.residualRisk === 'Critical').length} icon={ShieldAlert} tone="red" />
        <StatCard title="High (Residual)" value={enterpriseRisks.filter((r) => r.residualRisk === 'High').length} icon={AlertTriangle} tone="amber" />
        <StatCard title="Under Mitigation" value={enterpriseRisks.filter((r) => r.status === 'Mitigating' || r.status === 'Open').length} icon={Scale} tone="teal" />
        <StatCard title="Overdue Mitigations" value={overdueMitigations} icon={AlertTriangle} tone="red" />
      </div>

      {/* Category Filter + Risk Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Residual Risk Heatmap (L × I)</h3>
          <RiskMatrix countsGrid={countsGrid} />
          <p className="text-[11px] text-slate-500">
            Scoring formula: <strong>Likelihood (1–5) × Impact (1–5)</strong>. 1–4 Low, 5–9 Medium, 10–15 High, 16–25 Critical.
          </p>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-md p-4 shadow-subtle">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">Coverage by Tender Risk Domain</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['Cyber Risk', 'Operational Risk', 'Credit Risk', 'Financial Risk'] as EnterpriseRiskCategory[]).map((cat) => {
              const items = enterpriseRisks.filter((r) => r.category === cat);
              const highOrCrit = items.filter((r) => r.inherentRisk === 'High' || r.inherentRisk === 'Critical').length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter((prev) => (prev === cat ? 'All' : cat))}
                  className={`p-3 rounded-md border text-left transition-all ${
                    catFilter === cat ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-600' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{cat}</div>
                  <div className="text-xl font-bold text-navy-900 mt-1 tabular-nums">{items.length}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{highOrCrit} High/Critical inherent</div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Active category filter: <strong>{catFilter}</strong></span>
            {catFilter !== 'All' && (
              <button onClick={() => setCatFilter('All')} className="text-teal-700 font-medium hover:underline">
                Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        onRowClick={(r) => setSelectedId(r.id)}
        searchPlaceholder="Search risk ID, title, business unit, owner..."
        searchFilter={(r, q) => r.id.toLowerCase().includes(q) || r.title.toLowerCase().includes(q) || r.businessUnit.toLowerCase().includes(q)}
        exportFilename="aegis_enterprise_risk_register"
      />

      {/* Risk Detail Drawer */}
      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${selected.id} — ${selected.title}` : ''}
        subtitle={selected ? `${selected.category} · Owner: ${selected.riskOwner}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="flex items-center gap-2">
                <span>Inherent: <RiskBadge risk={selected.inherentRisk} score={selected.inherentScore} /></span>
                <span>Residual: <RiskBadge risk={selected.residualRisk} score={selected.residualScore} /></span>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="p-2.5 border border-slate-200 rounded"><strong className="block text-slate-500 uppercase text-[10px]">Description</strong>{selected.description}</div>
              <div className="p-2.5 border border-slate-200 rounded"><strong className="block text-slate-500 uppercase text-[10px]">Root Cause</strong>{selected.rootCause}</div>
              <div className="p-2.5 border border-slate-200 rounded"><strong className="block text-slate-500 uppercase text-[10px]">Potential Impact</strong>{selected.potentialImpact}</div>
              <div className="p-2.5 border border-slate-200 rounded"><strong className="block text-slate-500 uppercase text-[10px]">Existing Controls ({selected.controlEffectiveness})</strong>{selected.existingControls}</div>
            </div>

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-2">Position on 5×5 Residual Risk Matrix</h4>
              <RiskMatrix selectedLikelihood={selected.residualLikelihood} selectedImpact={selected.residualImpact} />
            </div>

            {/* Mitigation Actions */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <h4 className="font-semibold uppercase text-slate-700">Mitigation Actions</h4>
              {selected.mitigationActions.map((m) => (
                <div key={m.id} className="p-2.5 border border-slate-200 rounded space-y-1">
                  <div className="flex justify-between font-semibold"><span>{m.action}</span><StatusBadge status={m.status} /></div>
                  <div className="text-slate-500">Owner: {m.owner} · Due {formatDate(m.dueDate)} · Progress: {m.progress}%</div>
                  {editable && m.status !== 'Completed' && (
                    <button
                      onClick={() => {
                        const nextActions = selected.mitigationActions.map((x) =>
                          x.id === m.id ? { ...x, status: 'Completed' as const, progress: 100 } : x
                        );
                        updateEnterpriseRisk(selected.id, { mitigationActions: nextActions }, `Completed mitigation: ${m.action}`);
                        toast({ variant: 'success', title: 'Mitigation Marked Completed' });
                      }}
                      className="text-emerald-700 font-medium hover:underline inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Mark Completed
                    </button>
                  )}
                </div>
              ))}
              {editable && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newActionText}
                    onChange={(e) => setNewActionText(e.target.value)}
                    placeholder="Add mitigation action..."
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                  <input
                    type="date"
                    value={newActionDue}
                    onChange={(e) => setNewActionDue(e.target.value)}
                    className="px-2 py-1.5 border border-slate-300 rounded"
                  />
                  <button
                    onClick={() => {
                      if (!newActionText.trim()) return;
                      updateEnterpriseRisk(
                        selected.id,
                        {
                          status: 'Mitigating',
                          mitigationActions: [
                            ...selected.mitigationActions,
                            {
                              id: generateId('MA'),
                              action: newActionText.trim(),
                              owner: selected.riskOwner,
                              dueDate: newActionDue,
                              status: 'In Progress',
                              progress: 15,
                            },
                          ],
                        },
                        `Added mitigation action: ${newActionText.trim()}`
                      );
                      setNewActionText('');
                      toast({ variant: 'success', title: 'Mitigation Action Added' });
                    }}
                    className="px-3 py-1.5 bg-navy-800 text-white rounded font-semibold"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>

            {editable && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => {
                    updateEnterpriseRisk(selected.id, { status: 'Monitored', reviewDate: new Date().toISOString().slice(0, 10) }, 'Periodic risk review completed');
                    toast({ variant: 'success', title: 'Risk Review Recorded' });
                  }}
                  className="px-3 py-2 bg-teal-600 text-white font-semibold rounded-md"
                >
                  Complete Risk Review
                </button>
                <button
                  onClick={() => {
                    updateEnterpriseRisk(selected.id, { status: 'Closed' }, 'Risk closed');
                    toast({ variant: 'info', title: 'Risk Closed' });
                  }}
                  className="px-3 py-2 bg-slate-700 text-white font-semibold rounded-md"
                >
                  Close Risk
                </button>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Create Risk Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Register New Enterprise Risk"
        size="lg"
        footer={
          <>
            <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button onClick={handleCreate} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">Save Risk</button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Risk Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as EnterpriseRiskCategory)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="Cyber Risk">Cyber Risk</option>
              <option value="Operational Risk">Operational Risk</option>
              <option value="Credit Risk">Credit Risk</option>
              <option value="Financial Risk">Financial Risk</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Business Unit</label>
            <input type="text" value={businessUnit} onChange={(e) => setBusinessUnit(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Inherent Likelihood (1–5): {likelihood}</label>
            <input type="range" min={1} max={5} value={likelihood} onChange={(e) => setLikelihood(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full accent-navy-800" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Inherent Impact (1–5): {impact}</label>
            <input type="range" min={1} max={5} value={impact} onChange={(e) => setImpact(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full accent-navy-800" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Residual Likelihood (1–5): {resL}</label>
            <input type="range" min={1} max={5} value={resL} onChange={(e) => setResL(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full accent-teal-600" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Residual Impact (1–5): {resI}</label>
            <input type="range" min={1} max={5} value={resI} onChange={(e) => setResI(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full accent-teal-600" />
          </div>
          <div className="sm:col-span-2 p-2.5 bg-slate-50 border border-slate-200 rounded flex justify-between">
            <span>Calculated Inherent: <strong>{likelihood * impact} ({calculateEnterpriseRiskLevel(likelihood * impact)})</strong></span>
            <span>Calculated Residual: <strong>{resL * resI} ({calculateEnterpriseRiskLevel(resL * resI)})</strong></span>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Existing Controls</label>
            <input type="text" value={controls} onChange={(e) => setControls(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
