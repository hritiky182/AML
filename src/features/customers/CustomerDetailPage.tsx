import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ClipboardCheck,
  FileText,
  GitFork,
  Radar,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { CustomerAvatar, PageHeader } from '@/components/common/PageHeader';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { ActivityTimeline, DocumentList } from '@/components/common/TimelineAndMatrix';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { formatCurrency, formatDate } from '@/lib/utils';
import { RiskRating } from '@/types';

type TabKey =
  | 'overview'
  | 'kyc'
  | 'risk'
  | 'bo'
  | 'screening'
  | 'transactions'
  | 'cases'
  | 'documents'
  | 'activity';

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    customers,
    kycCases,
    riskReviews,
    beneficialOwners,
    screeningRecords,
    transactions,
    alerts,
    investigationCases,
    addRiskReview,
    runSimulatedScreening,
    updateCustomer,
    escalateKycToEdd,
    canEdit,
    currentUser,
  } = useAegis();

  const customer = customers.find((c) => c.id === id);
  const [tab, setTab] = useState<TabKey>('overview');
  const [showReviewModal, setShowReviewModal] = useState(false);

  const [newScore, setNewScore] = useState(customer?.riskScore || 50);
  const [reviewNotes, setReviewNotes] = useState('');
  const [newFactors, setNewFactors] = useState((customer?.riskFactors || []).join(', '));

  if (!customer) {
    return (
      <div className="p-8 text-center bg-white border border-slate-200 rounded-md">
        <p className="text-sm font-semibold text-slate-800">Customer not found</p>
        <button onClick={() => navigate('/customers')} className="mt-3 text-xs text-teal-700 hover:underline">
          Return to Customer Directory
        </button>
      </div>
    );
  }

  const custKyc = kycCases.filter((k) => k.customerId === customer.id);
  const custReviews = riskReviews.filter((r) => r.customerId === customer.id);
  const custBos = beneficialOwners.filter((b) => b.customerId === customer.id);
  const custScreenings = screeningRecords.filter((s) => s.customerId === customer.id);
  const custTxns = transactions.filter((t) => t.customerId === customer.id);
  const custAlerts = alerts.filter((a) => a.customerId === customer.id);
  const custCases = investigationCases.filter((c) => c.customerId === customer.id);
  const editable = canEdit('customers');

  const computedRating = (score: number): RiskRating =>
    score >= 85 ? 'Critical' : score >= 65 ? 'High' : score >= 35 ? 'Medium' : 'Low';

  const handleCompleteRiskReview = () => {
    const rating = computedRating(newScore);
    const today = new Date().toISOString().slice(0, 10);
    const next = new Date();
    next.setMonth(next.getMonth() + (rating === 'High' || rating === 'Critical' ? 6 : 12));

    addRiskReview({
      customerId: customer.id,
      reviewDate: today,
      nextReviewDate: next.toISOString().slice(0, 10),
      previousRating: customer.riskRating,
      newRating: rating,
      score: newScore,
      factors: newFactors
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      reviewer: currentUser?.name || 'Compliance Officer',
      notes: reviewNotes || 'Periodic risk review completed.',
      status: 'Completed',
    });

    toast({ variant: 'success', title: 'Risk Review Saved', description: `Updated risk rating to ${rating} (${newScore}).` });
    setShowReviewModal(false);
  };

  const handleVerifyDocument = (docId: string) => {
    const updatedDocs = customer.documents.map((d) =>
      d.id === docId ? { ...d, status: 'Verified' as const } : d
    );
    updateCustomer({ ...customer, documents: updatedDocs }, 'Document Verified');
    toast({ variant: 'success', title: 'Document Marked Verified' });
  };

  const TABS: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'kyc', label: 'KYC / CDD', count: custKyc.length },
    { key: 'risk', label: 'Risk Profile', count: custReviews.length },
    { key: 'bo', label: 'Beneficial Ownership', count: custBos.length },
    { key: 'screening', label: 'Screening', count: custScreenings.length },
    { key: 'transactions', label: 'Transactions', count: custTxns.length },
    { key: 'cases', label: 'Cases & Alerts', count: custCases.length + custAlerts.length },
    { key: 'documents', label: 'Documents', count: customer.documents.length },
    { key: 'activity', label: 'Activity', count: customer.activity.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Directory
        </button>
      </div>

      {/* Profile Header */}
      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <CustomerAvatar name={customer.name} type={customer.type} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-navy-950">{customer.name}</h1>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{customer.id}</span>
              <RiskBadge risk={customer.riskRating} score={customer.riskScore} />
              <StatusBadge status={customer.kycStatus} />
              {customer.isPip && (
                <span className="px-2 py-0.5 rounded bg-purple-50 border border-purple-200 text-purple-800 text-[11px] font-semibold">
                  PIP: {customer.pipCategory || 'Prominent Influential Person'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {customer.type} · {customer.segment} · {customer.occupationOrIndustry} · RM: <strong>{customer.relationshipManager}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editable && (
            <>
              <button
                type="button"
                onClick={() => {
                  setNewScore(customer.riskScore);
                  setShowReviewModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <ClipboardCheck className="h-3.5 w-3.5 text-navy-800" />
                Start Risk Review
              </button>
              <button
                type="button"
                onClick={() => {
                  const rec = runSimulatedScreening(customer.id, customer.isPip ? 'PIP Screening' : 'Sanctions Screening');
                  toast({
                    variant: rec.status === 'Potential Match' ? 'warning' : 'success',
                    title: `Simulated Screening: ${rec.status}`,
                    description: `${rec.matchScore}% similarity against ${rec.sourceList}`,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <Radar className="h-3.5 w-3.5 text-teal-700" />
                Run Screening
              </button>
              <button
                type="button"
                onClick={() => {
                  const edd = escalateKycToEdd(customer.id, 'Manual EDD escalation from Customer Profile');
                  toast({ variant: 'warning', title: `EDD Case ${edd.id} Opened` });
                  navigate('/edd');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Escalate to EDD
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
              tab === t.key
                ? 'border-teal-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 text-[10px]">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-md p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Customer &amp; Account Summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><span className="text-slate-500 block">Identifier (NRC / PACRA)</span><span className="font-mono font-medium">{customer.idNumber}</span></div>
              <div><span className="text-slate-500 block">Account Numbers</span><span className="font-mono font-medium">{customer.accountNumbers.join(', ')}</span></div>
              <div><span className="text-slate-500 block">Email</span><span>{customer.email}</span></div>
              <div><span className="text-slate-500 block">Phone</span><span>{customer.phone}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-500 block">Physical / Registered Address</span><span>{customer.address}</span></div>
              <div><span className="text-slate-500 block">Nationality / Residence</span><span>{customer.nationality} / {customer.countryOfResidence}</span></div>
              <div><span className="text-slate-500 block">Expected Monthly Volume</span><span className="font-semibold">{formatCurrency(customer.expectedMonthlyVolume, customer.currency)}</span></div>
              <div><span className="text-slate-500 block">Onboarding Date</span><span>{formatDate(customer.onboardingDate)}</span></div>
              <div><span className="text-slate-500 block">Next Periodic Review</span><span className="font-semibold">{formatDate(customer.nextReviewDate)}</span></div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Active Risk Factors</h3>
            <ul className="space-y-1.5 text-xs">
              {customer.riskFactors.map((f, i) => (
                <li key={i} className="p-2 rounded bg-slate-50 border border-slate-200 text-slate-700">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'kyc' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">KYC / CDD Verification Records</h3>
              <button onClick={() => navigate('/kyc')} className="text-xs text-teal-700 hover:underline">
                Open KYC Workspace
              </button>
            </div>
            {custKyc.length === 0 ? (
              <p className="text-xs text-slate-500">Current KYC Status: <strong>{customer.kycStatus}</strong></p>
            ) : (
              <div className="space-y-2">
                {custKyc.map((k) => (
                  <div key={k.id} className="p-3 border border-slate-200 rounded flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-navy-900">{k.id}</span> · Reviewer: {k.assignedReviewer}
                      <p className="text-slate-500 mt-0.5">{k.comments}</p>
                    </div>
                    <StatusBadge status={k.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <DocumentList documents={customer.documents} onVerify={editable ? handleVerifyDocument : undefined} />
        </div>
      )}

      {tab === 'risk' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Risk Assessment History</h3>
              <p className="text-xs text-slate-500">Current Rating: {customer.riskRating} (Score {customer.riskScore}) · Next Review {formatDate(customer.nextReviewDate)}</p>
            </div>
            {editable && (
              <button onClick={() => setShowReviewModal(true)} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">
                New Risk Review
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {custReviews.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No periodic reviews logged yet.</p>
            ) : (
              custReviews.map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {r.id} · {r.previousRating} → {r.newRating} (Score {r.score})
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Reviewed by {r.reviewer} on {formatDate(r.reviewDate)} · {r.notes}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'bo' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Beneficial Ownership &amp; Control</h3>
            <button onClick={() => navigate('/beneficial-ownership')} className="inline-flex items-center gap-1 text-xs text-teal-700 hover:underline">
              <GitFork className="h-3.5 w-3.5" /> Open Ownership Tree
            </button>
          </div>
          {custBos.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No separate beneficial owners registered (Natural person or pending capture).</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {custBos.map((b) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{b.ownerName}</span> · {b.ownershipPercentage}% · Level {b.level}
                    <div className="text-slate-500">{b.controlRelationship} ({b.nationality})</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge risk={b.riskRating} />
                    <StatusBadge status={b.verificationStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'screening' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Simulated Sanctions, PIP &amp; Adverse Media History</h3>
          </div>
          {custScreenings.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No screening hits recorded for this customer.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {custScreenings.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-semibold">{s.id}</span> · {s.screeningType} · Match: <strong>{s.matchedEntity}</strong> ({s.matchScore}%)
                    <div className="text-slate-500">{s.sourceList} · {formatDate(s.screeningDate)}</div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'transactions' && (
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Customer Transactions ({custTxns.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-2">ID</th>
                  <th className="p-2">Date</th>
                  <th className="p-2">Type</th>
                  <th className="p-2">Amount</th>
                  <th className="p-2">Counterparty</th>
                  <th className="p-2">Corridor</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {custTxns.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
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
        </div>
      )}

      {tab === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Linked Alerts ({custAlerts.length})</h3>
            {custAlerts.map((a) => (
              <div key={a.id} onClick={() => navigate(`/alerts?id=${a.id}`)} className="p-2.5 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-semibold">{a.id}</span> · {a.type}
                  <p className="text-slate-500">{a.triggerReason}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Investigation Cases ({custCases.length})</h3>
            {custCases.map((c) => (
              <div key={c.id} onClick={() => navigate(`/investigations/${c.id}`)} className="p-2.5 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-semibold">{c.id}</span> · {c.title}
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <DocumentList documents={customer.documents} onVerify={editable ? handleVerifyDocument : undefined} />
      )}

      {tab === 'activity' && (
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <ActivityTimeline items={customer.activity} />
        </div>
      )}

      {/* Risk Review Modal */}
      <Modal
        open={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        title={`Customer Risk Review — ${customer.name}`}
        footer={
          <>
            <button onClick={() => setShowReviewModal(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">
              Cancel
            </button>
            <button onClick={handleCompleteRiskReview} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">
              Save Risk Assessment
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded">
            <span>Previous: <RiskBadge risk={customer.riskRating} score={customer.riskScore} /></span>
            <span>Proposed: <RiskBadge risk={computedRating(newScore)} score={newScore} /></span>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Updated Risk Score (0–100): {newScore}</label>
            <input type="range" min={10} max={99} value={newScore} onChange={(e) => setNewScore(Number(e.target.value))} className="w-full accent-teal-600" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Risk Factors (comma separated)</label>
            <input type="text" value={newFactors} onChange={(e) => setNewFactors(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Review Notes</label>
            <textarea rows={3} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" placeholder="Document rationale for risk classification..." />
          </div>
        </div>
      </Modal>
    </div>
  );
};
