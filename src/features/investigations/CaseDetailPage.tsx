import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, FileWarning, Link2, Plus, ShieldAlert } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PriorityBadge, RiskBadge, StatusBadge } from '@/components/common/Badges';
import { ActivityTimeline, CommentThread } from '@/components/common/TimelineAndMatrix';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { CaseStatus, EvidenceItem, InvestigationCase } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';

type CaseTab = 'overview' | 'investigation' | 'transactions' | 'evidence' | 'notes' | 'decision' | 'activity';

const ALLOWED_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  New: ['Assigned', 'Under Investigation'],
  Assigned: ['Under Investigation', 'Pending Review'],
  'Under Investigation': ['Pending Review', 'Escalated', 'Resolved'],
  'Pending Review': ['Escalated', 'Resolved', 'Under Investigation'],
  Escalated: ['Resolved', 'Closed', 'Pending Review'],
  Resolved: ['Closed', 'Under Investigation'],
  Closed: [],
};

export const CaseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    investigationCases,
    customers,
    alerts,
    transactions,
    users,
    updateInvestigationCase,
    addCaseNote,
    addCaseEvidence,
    recommendStrFromCase,
    canEdit,
  } = useAegis();

  const kase = investigationCases.find((c) => c.id === id);
  const [tab, setTab] = useState<CaseTab>('overview');
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showLinkAlertModal, setShowLinkAlertModal] = useState(false);

  const [evTitle, setEvTitle] = useState('');
  const [evCat, setEvCat] = useState<EvidenceItem['category']>('Bank Statement');
  const [evDesc, setEvDesc] = useState('');
  const [evRef, setEvRef] = useState('');

  const [conclusion, setConclusion] = useState(kase?.conclusion || '');
  const [recAction, setRecAction] = useState<NonNullable<InvestigationCase['recommendedAction']>>(
    kase?.recommendedAction || 'Enhanced Monitoring'
  );
  const [reviewerComments, setReviewerComments] = useState(kase?.reviewerComments || '');

  if (!kase) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-md text-center">
        <p className="text-sm font-semibold">Investigation Case not found</p>
        <button onClick={() => navigate('/investigations')} className="mt-2 text-xs text-teal-700 hover:underline">
          Back to Investigations
        </button>
      </div>
    );
  }

  const customer = customers.find((c) => c.id === kase.customerId);
  const linkedAlerts = alerts.filter((a) => kase.linkedAlertIds.includes(a.id));
  const linkedTxns = transactions.filter((t) => kase.linkedTransactionIds.includes(t.id) || (t.customerId === kase.customerId && t.status !== 'Cleared'));
  const unlinkedAlerts = alerts.filter((a) => !kase.linkedAlertIds.includes(a.id) && a.status !== 'Closed');
  const investigators = users.filter((u) => u.status === 'Active' && (u.role === 'investigation_analyst' || u.role === 'aml_officer'));
  const editable = canEdit('investigations');

  const transitions = ALLOWED_TRANSITIONS[kase.status] || [];

  const handleRecommendStr = () => {
    const str = recommendStrFromCase(kase.id);
    if (str) {
      toast({ variant: 'warning', title: `STR Draft ${str.reference} Generated`, description: 'Linked to investigation case.' });
      navigate('/reporting/str');
    }
  };

  const TABS: { key: CaseTab; label: string }[] = [
    { key: 'overview', label: 'Case Overview' },
    { key: 'investigation', label: 'Investigation' },
    { key: 'transactions', label: `Transactions (${linkedTxns.length})` },
    { key: 'evidence', label: `Evidence (${kase.evidence.length})` },
    { key: 'notes', label: `Notes (${kase.notes.length})` },
    { key: 'decision', label: 'Decision & STR' },
    { key: 'activity', label: 'Activity' },
  ];

  return (
    <div className="space-y-4">
      <button onClick={() => navigate('/investigations')} className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Investigation Cases
      </button>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-navy-900 text-white">{kase.id}</span>
            <h1 className="text-base font-bold text-slate-900">{kase.title}</h1>
            <RiskBadge risk={kase.riskLevel} />
            <PriorityBadge priority={kase.priority} />
            <StatusBadge status={kase.status} />
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Customer: <button onClick={() => navigate(`/customers/${kase.customerId}`)} className="text-teal-700 font-semibold hover:underline">{kase.customerName}</button> · Type: {kase.caseType} · Investigator: <strong>{kase.assignedInvestigator}</strong> · Due {formatDate(kase.dueDate)}
          </p>
        </div>

        {editable && (
          <div className="flex flex-wrap items-center gap-2">
            {transitions.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                onClick={() => {
                  updateInvestigationCase(kase.id, { status: nextStatus }, `Status changed to ${nextStatus}`);
                  toast({ variant: 'info', title: `Case ${nextStatus}` });
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  nextStatus === 'Escalated'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : nextStatus === 'Closed' || nextStatus === 'Resolved'
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                Move to {nextStatus}
              </button>
            ))}
            {!kase.linkedStrId && kase.status !== 'Closed' && (
              <button
                type="button"
                onClick={handleRecommendStr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
              >
                <FileWarning className="h-3.5 w-3.5" /> Recommend STR
              </button>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 ${
              tab === t.key ? 'border-teal-600 text-navy-900 font-semibold' : 'border-transparent text-slate-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-md p-4 space-y-3">
            <h3 className="font-semibold uppercase tracking-wider text-slate-700">Case Summary</h3>
            <p className="text-slate-700 leading-relaxed">{kase.description}</p>
            {kase.linkedStrId && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded flex items-center justify-between">
                <span>Linked STR Draft: <strong className="font-mono">{kase.linkedStrId}</strong></span>
                <button onClick={() => navigate('/reporting/str')} className="font-semibold text-amber-900 hover:underline">Open STR Reporting →</button>
              </div>
            )}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-slate-800">Linked Alerts ({linkedAlerts.length})</h4>
                {editable && (
                  <button onClick={() => setShowLinkAlertModal(true)} className="inline-flex items-center gap-1 text-teal-700 font-medium hover:underline">
                    <Link2 className="h-3.5 w-3.5" /> Link Alert
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {linkedAlerts.length === 0 ? (
                  <p className="text-slate-500">No alerts linked.</p>
                ) : (
                  linkedAlerts.map((a) => (
                    <div key={a.id} className="p-2.5 border border-slate-200 rounded flex items-center justify-between">
                      <div><span className="font-mono font-semibold">{a.id}</span> · {a.triggerReason}</div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
            <h3 className="font-semibold uppercase tracking-wider text-slate-700">Case Assignment &amp; Controls</h3>
            {editable && (
              <div className="space-y-2">
                <label className="block font-medium text-slate-600">Assigned Investigator</label>
                <select
                  value={kase.assignedInvestigator}
                  onChange={(e) => {
                    updateInvestigationCase(kase.id, { assignedInvestigator: e.target.value }, `Reassigned to ${e.target.value}`);
                    toast({ variant: 'info', title: `Assigned to ${e.target.value}` });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Unassigned">Unassigned</option>
                  {investigators.map((u) => (
                    <option key={u.id} value={u.name}>{u.name}</option>
                  ))}
                </select>
                <label className="block font-medium text-slate-600 pt-1">Priority</label>
                <select
                  value={kase.priority}
                  onChange={(e) => updateInvestigationCase(kase.id, { priority: e.target.value as InvestigationCase['priority'] }, `Priority updated to ${e.target.value}`)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
            )}
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <div><span className="text-slate-500">Customer Segment:</span> <strong>{customer?.segment}</strong></div>
              <div><span className="text-slate-500">Customer KYC:</span> <strong>{customer?.kycStatus}</strong></div>
              <div><span className="text-slate-500">Opened:</span> <strong>{formatDate(kase.openedDate)}</strong></div>
            </div>
          </div>
        </div>
      )}

      {tab === 'investigation' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
            <h3 className="font-semibold uppercase text-slate-700">Suspicious Activity Indicators</h3>
            <ul className="space-y-1.5">
              {kase.suspiciousIndicators.map((ind, i) => (
                <li key={i} className="p-2 bg-red-50/50 border border-red-100 rounded text-red-900 flex items-center gap-2">
                  <ShieldAlert className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  <span>{ind}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
            <h3 className="font-semibold uppercase text-slate-700">Related Counterparties &amp; Entities</h3>
            {kase.relatedEntities.length === 0 ? (
              <p className="text-slate-500">No external counterparties recorded yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {kase.relatedEntities.map((ent, i) => (
                  <li key={i} className="p-2 bg-slate-50 border border-slate-200 rounded font-medium text-slate-800">{ent}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-2">TXN ID</th>
                <th className="p-2">Date</th>
                <th className="p-2">Type</th>
                <th className="p-2">Amount</th>
                <th className="p-2">Counterparty</th>
                <th className="p-2">Corridor</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {linkedTxns.map((t) => (
                <tr key={t.id}>
                  <td className="p-2 font-mono font-semibold">{t.id}</td>
                  <td className="p-2">{formatDate(t.date)}</td>
                  <td className="p-2">{t.type}</td>
                  <td className="p-2 font-semibold tabular-nums">{formatCurrency(t.amount, t.currency)}</td>
                  <td className="p-2">{t.counterparty}</td>
                  <td className="p-2">{t.originCountry} → {t.destinationCountry}</td>
                  <td className="p-2"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'evidence' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold uppercase text-slate-700">Evidence &amp; Supporting Documents (Demo Metadata)</h3>
            {editable && (
              <button onClick={() => setShowEvidenceModal(true)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-navy-800 text-white font-semibold rounded-md">
                <Plus className="h-3.5 w-3.5" /> Attach Evidence
              </button>
            )}
          </div>
          {kase.evidence.length === 0 ? (
            <p className="text-slate-500 py-4 text-center">No evidence attached yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded">
              {kase.evidence.map((ev) => (
                <div key={ev.id} className="p-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FileText className="h-4 w-4 text-navy-700 mt-0.5" />
                    <div>
                      <div className="font-semibold text-slate-900">{ev.title} <span className="font-mono text-slate-500">({ev.fileRef})</span></div>
                      <div className="text-slate-600 mt-0.5">{ev.description}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{ev.category} · Added by {ev.addedBy} on {formatDate(ev.uploadedDate)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <CommentThread
            comments={kase.notes.map((n) => ({ id: n.id, user: n.user, role: n.role, timestamp: n.timestamp, text: n.content }))}
            onSubmit={editable ? (txt) => addCaseNote(kase.id, txt) : undefined}
            placeholder="Record investigative findings or collaboration note..."
          />
        </div>
      )}

      {tab === 'decision' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3 text-xs max-w-2xl">
          <h3 className="font-semibold uppercase text-slate-700">Investigation Conclusion &amp; Recommendation</h3>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Recommended Action</label>
            <select
              disabled={!editable}
              value={recAction}
              onChange={(e) => setRecAction(e.target.value as NonNullable<InvestigationCase['recommendedAction']>)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="No Further Action">No Further Action</option>
              <option value="Enhanced Monitoring">Enhanced Monitoring</option>
              <option value="Recommend STR">Recommend STR (Regulatory Escalation)</option>
              <option value="Account Restriction">Account Restriction</option>
              <option value="Exit Relationship">Exit Relationship</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Investigation Conclusion</label>
            <textarea
              disabled={!editable}
              rows={3}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
              placeholder="Summarize analytical findings and rationale..."
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Reviewer / MLRO Comments</label>
            <textarea
              disabled={!editable}
              rows={2}
              value={reviewerComments}
              onChange={(e) => setReviewerComments(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          {editable && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  updateInvestigationCase(kase.id, { conclusion, recommendedAction: recAction, reviewerComments }, 'Saved Case Decision');
                  toast({ variant: 'success', title: 'Investigation Decision Saved' });
                }}
                className="px-4 py-2 bg-navy-800 text-white font-semibold rounded-md"
              >
                Save Decision
              </button>
              {recAction === 'Recommend STR' && !kase.linkedStrId && (
                <button
                  type="button"
                  onClick={handleRecommendStr}
                  className="px-4 py-2 bg-red-600 text-white font-semibold rounded-md"
                >
                  Generate STR Draft from Case
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'activity' && (
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <ActivityTimeline
            items={kase.timeline.map((t) => ({
              id: t.id,
              timestamp: t.timestamp,
              actor: t.user,
              action: t.action,
            }))}
          />
        </div>
      )}

      {/* Attach Evidence Modal */}
      <Modal
        open={showEvidenceModal}
        onClose={() => setShowEvidenceModal(false)}
        title="Attach Evidence Record (Demo)"
        footer={
          <>
            <button onClick={() => setShowEvidenceModal(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                if (!evTitle.trim()) return;
                addCaseEvidence(kase.id, {
                  title: evTitle.trim(),
                  category: evCat,
                  description: evDesc || 'Supporting investigation artifact',
                  fileRef: evRef || `EVIDENCE-${Date.now().toString().slice(-4)}.pdf`,
                });
                toast({ variant: 'success', title: 'Evidence Attached' });
                setEvTitle('');
                setEvDesc('');
                setShowEvidenceModal(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Attach
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Evidence Title *</label>
            <input type="text" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Category</label>
              <select value={evCat} onChange={(e) => setEvCat(e.target.value as EvidenceItem['category'])} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="Bank Statement">Bank Statement</option>
                <option value="SWIFT Message">SWIFT Message</option>
                <option value="ID Document">ID Document</option>
                <option value="Corporate Registry">Corporate Registry</option>
                <option value="Screening Output">Screening Output</option>
                <option value="Interview Note">Interview Note</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">File Reference</label>
              <input type="text" value={evRef} onChange={(e) => setEvRef(e.target.value)} placeholder="e.g. SWIFT-MT103.pdf" className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>

      {/* Link Alert Modal */}
      <Modal
        open={showLinkAlertModal}
        onClose={() => setShowLinkAlertModal(false)}
        title="Link Additional Alert to Case"
      >
        <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
          {unlinkedAlerts.map((a) => (
            <div key={a.id} className="p-2.5 border border-slate-200 rounded flex items-center justify-between gap-2">
              <div>
                <span className="font-mono font-semibold">{a.id}</span> · {a.customerName}
                <p className="text-slate-500">{a.triggerReason}</p>
              </div>
              <button
                onClick={() => {
                  updateInvestigationCase(kase.id, { linkedAlertIds: [...kase.linkedAlertIds, a.id] }, `Linked alert ${a.id}`);
                  toast({ variant: 'success', title: `Linked ${a.id}` });
                  setShowLinkAlertModal(false);
                }}
                className="px-2.5 py-1 bg-navy-800 text-white rounded font-medium shrink-0"
              >
                Link
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};
