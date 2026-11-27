import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Code2, Download, FileWarning, Plus, Send, XCircle } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { DetailDrawer, Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { StrReport } from '@/types';
import { downloadTextFile, formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

const STR_STEPS = [
  '1. Investigation',
  '2. Subject',
  '3. Transactions',
  '4. Activity',
  '5. Evidence',
  '6. Review',
  '7. Preview',
];

function buildSampleGoAmlXml(str: StrReport): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- SAMPLE DEMO PREVIEW ONLY — Not validated against official FIC GoAML XSD specification -->
<report>
  <rentity_id>AEGIS-DEMO-BANK-ZM</rentity_id>
  <submission_code>STR</submission_code>
  <report_code>${str.reference}</report_code>
  <submission_date>${new Date().toISOString()}</submission_date>
  <currency_code_local>${str.currency}</currency_code_local>
  <reporting_person>
    <officer_name>${str.reportingOfficer}</officer_name>
  </reporting_person>
  <reason>${str.suspiciousActivityType}</reason>
  <action>${str.reportingRationale}</action>
  <subject>
    <customer_id>${str.customerId}</customer_id>
    <customer_name>${str.customerName}</customer_name>
    <accounts>${str.accountNumbers.join(', ')}</accounts>
  </subject>
  <transactions>
    <total_amount_zmw>${str.amountInvolved}</total_amount_zmw>
    <transaction_refs>${str.transactionRefs.join(', ')}</transaction_refs>
  </transactions>
  <narrative>${str.narrative}</narrative>
</report>`;
}

export const StrReportingPage: React.FC = () => {
  const { strReports, investigationCases, customers, createStrReport, updateStrReport, canEdit, currentUser } = useAegis();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGoAml, setShowGoAml] = useState<StrReport | null>(null);
  const [showCreateWizard, setShowCreateWizard] = useState(false);

  // 7-Step Wizard state
  const [wStep, setWStep] = useState(0);
  const [wCaseId, setWCaseId] = useState(investigationCases[0]?.id || '');
  const [wActivityType, setWActivityType] = useState('Suspected Structuring / Layering');
  const [wNarrative, setWNarrative] = useState('');
  const [wRationale, setWRationale] = useState('');
  const [wRelatedEntities, setWRelatedEntities] = useState('');
  const [wReviewNotes, setWReviewNotes] = useState('');

  const editable = canEdit('reporting');
  const selected = strReports.find((s) => s.id === selectedId) || null;
  const wizardCase = investigationCases.find((c) => c.id === wCaseId);
  const wizardCust = customers.find((c) => c.id === wizardCase?.customerId);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return strReports;
    return strReports.filter((s) => s.approvalStatus === statusFilter || s.submissionStatus === statusFilter);
  }, [strReports, statusFilter]);

  const columns: ColumnDef<StrReport>[] = [
    { key: 'reference', header: 'STR Reference', sortable: true, render: (s) => <span className="font-mono font-semibold text-navy-900">{s.reference}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (s) => <span className="font-semibold text-slate-900">{s.customerName}</span> },
    { key: 'relatedCaseId', header: 'Case Ref', render: (s) => <span className="font-mono">{s.relatedCaseId}</span> },
    { key: 'suspiciousActivityType', header: 'Suspicious Activity Type', render: (s) => <span className="line-clamp-1 max-w-[180px]">{s.suspiciousActivityType}</span> },
    { key: 'amountInvolved', header: 'Amount', sortable: true, render: (s) => <span className="tabular-nums font-medium">{formatCurrency(s.amountInvolved, s.currency)}</span> },
    { key: 'riskLevel', header: 'Risk', sortable: true, render: (s) => <RiskBadge risk={s.riskLevel} /> },
    { key: 'reportingOfficer', header: 'Officer', render: (s) => s.reportingOfficer },
    { key: 'approvalStatus', header: 'Approval', sortable: true, render: (s) => <StatusBadge status={s.approvalStatus} /> },
    { key: 'submissionStatus', header: 'Submission', sortable: true, render: (s) => <StatusBadge status={s.submissionStatus} /> },
  ];

  const handleWizardSubmit = (asDraft: boolean) => {
    if (!wizardCase || !wizardCust) return;
    const created = createStrReport({
      customerId: wizardCust.id,
      customerName: wizardCust.name,
      accountNumbers: wizardCust.accountNumbers,
      relatedCaseId: wizardCase.id,
      suspiciousActivityType: wActivityType,
      riskLevel: wizardCase.riskLevel,
      amountInvolved: wizardCust.expectedMonthlyVolume,
      currency: 'ZMW',
      transactionRefs: wizardCase.linkedTransactionIds,
      narrative: wNarrative || wizardCase.description,
      reportingRationale: wRationale || 'Escalated from internal financial crime investigation.',
      relatedEntities: wRelatedEntities || wizardCase.relatedEntities.join(', '),
      supportingEvidence: wizardCase.evidence.map((e) => e.fileRef),
      reportingOfficer: currentUser?.name || 'Mutale Sichone',
      internalReviewNotes: wReviewNotes,
      approvalStatus: asDraft ? 'Draft' : 'Pending Review',
      submissionStatus: 'Not Submitted',
    });
    toast({ variant: 'success', title: `STR ${created.reference} Created` });
    setShowCreateWizard(false);
    setWStep(0);
    setSelectedId(created.id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suspicious Transaction Reports (STR)"
        subtitle="End-to-end STR preparation, internal MLRO approval workflow, simulated submission & GoAML sample export preview"
        breadcrumbs={[{ label: 'Regulatory Reporting' }, { label: 'STR Reports' }]}
        demoLabel="SIMULATED SUBMISSION"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowCreateWizard(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Plus className="h-4 w-4" /> Prepare New STR
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard title="Draft STRs" value={strReports.filter((s) => s.approvalStatus === 'Draft').length} icon={FileWarning} tone="default" onClick={() => setStatusFilter('Draft')} />
        <StatCard title="Pending Review" value={strReports.filter((s) => s.approvalStatus === 'Pending Review').length} icon={Clock} tone="amber" onClick={() => setStatusFilter('Pending Review')} />
        <StatCard title="Pending Approval" value={strReports.filter((s) => s.approvalStatus === 'Pending Approval').length} icon={Clock} tone="amber" onClick={() => setStatusFilter('Pending Approval')} />
        <StatCard title="Ready to Submit" value={strReports.filter((s) => s.submissionStatus === 'Ready for Submission').length} icon={Send} tone="teal" />
        <StatCard title="Submitted (Sim)" value={strReports.filter((s) => s.submissionStatus === 'Submitted (Simulated)').length} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('Submitted (Simulated)')} />
        <StatCard title="Returned" value={strReports.filter((s) => s.approvalStatus === 'Returned for Correction').length} icon={XCircle} tone="red" onClick={() => setStatusFilter('Returned for Correction')} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(s) => s.id}
        onRowClick={(s) => setSelectedId(s.id)}
        searchPlaceholder="Search STR ref, customer, case..."
        searchFilter={(s, q) => s.reference.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q) || s.relatedCaseId.toLowerCase().includes(q)}
        exportFilename="aegis_str_reports"
        toolbarExtra={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
            <option value="All">All STR States</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Returned for Correction">Returned for Correction</option>
            <option value="Submitted (Simulated)">Submitted (Simulated)</option>
          </select>
        }
      />

      {/* Detail Drawer */}
      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `STR Record — ${selected.reference}` : ''}
        subtitle={selected ? `${selected.customerName} · Case ${selected.relatedCaseId}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.approvalStatus} />
                <StatusBadge status={selected.submissionStatus} />
              </div>
              <button
                type="button"
                onClick={() => setShowGoAml(selected)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded font-semibold text-navy-800 hover:bg-slate-50"
              >
                <Code2 className="h-3.5 w-3.5" /> GoAML Sample Preview
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 border border-slate-200 rounded">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Suspicious Activity Type &amp; Amount</div>
                <div className="font-semibold text-slate-900 mt-0.5">{selected.suspiciousActivityType} · {formatCurrency(selected.amountInvolved, selected.currency)}</div>
                <div className="text-slate-500 font-mono mt-0.5">Transactions: {selected.transactionRefs.join(', ') || 'None'}</div>
              </div>
              <div className="p-3 border border-slate-200 rounded">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Suspicious Activity Narrative</div>
                <p className="text-slate-800 mt-1 whitespace-pre-wrap">{selected.narrative}</p>
              </div>
              <div className="p-3 border border-slate-200 rounded">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Reporting Rationale</div>
                <p className="text-slate-800 mt-1">{selected.reportingRationale}</p>
              </div>
            </div>

            {editable && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => {
                    updateStrReport(selected.id, { approvalStatus: 'Pending Approval' }, 'Submitted for MLRO Approval', 'Validated report structure');
                    toast({ variant: 'info', title: 'Submitted for Internal Approval' });
                  }}
                  className="px-3 py-2 bg-sky-600 text-white font-semibold rounded-md"
                >
                  Submit for Approval
                </button>
                <button
                  onClick={() => {
                    updateStrReport(selected.id, { approvalStatus: 'Approved', submissionStatus: 'Ready for Submission' }, 'Approved by MLRO', 'Cleared for simulated FIC GoAML dispatch');
                    toast({ variant: 'success', title: 'STR Approved' });
                  }}
                  className="px-3 py-2 bg-emerald-600 text-white font-semibold rounded-md"
                >
                  Approve STR
                </button>
                <button
                  onClick={() => {
                    updateStrReport(selected.id, { approvalStatus: 'Returned for Correction' }, 'Returned for Correction', 'Requires additional narrative detail');
                    toast({ variant: 'warning', title: 'Returned for Correction' });
                  }}
                  className="px-3 py-2 bg-amber-500 text-white font-semibold rounded-md"
                >
                  Return for Correction
                </button>
                <button
                  onClick={() => {
                    updateStrReport(selected.id, { approvalStatus: 'Approved', submissionStatus: 'Submitted (Simulated)' }, 'Submitted (Simulated)', 'Simulated FIC submission logged in demo');
                    toast({ variant: 'success', title: 'Simulated Submission Complete' });
                  }}
                  className="px-3 py-2 bg-navy-800 text-white font-semibold rounded-md"
                >
                  Mark as Submitted (Sim)
                </button>
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-2">Submission &amp; Approval History</h4>
              <div className="space-y-1.5">
                {selected.submissionHistory.map((h) => (
                  <div key={h.id} className="p-2 bg-slate-50 border border-slate-200 rounded">
                    <div className="flex justify-between font-semibold"><span>{h.status}</span><span className="text-slate-400">{formatDateTime(h.timestamp)}</span></div>
                    <div className="text-slate-600">{h.user} — {h.notes}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* GoAML Sample Preview Modal */}
      {showGoAml && (
        <Modal
          open={Boolean(showGoAml)}
          onClose={() => setShowGoAml(null)}
          title={`GoAML Sample Export Preview — ${showGoAml.reference}`}
          subtitle="Sample XML representation ONLY — requires mapping and validation against the official FIC GoAML specification before live regulatory use."
          size="lg"
          footer={
            <>
              <button onClick={() => setShowGoAml(null)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Close</button>
              <button
                onClick={() => {
                  downloadTextFile(`${showGoAml.reference}_SAMPLE_PREVIEW.xml`, buildSampleGoAmlXml(showGoAml), 'application/xml');
                  toast({ variant: 'info', title: 'Sample XML Downloaded', description: 'Demo GoAML preview file exported.' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
              >
                <Download className="h-3.5 w-3.5" /> Download Sample XML
              </button>
            </>
          }
        >
          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-amber-900">
              <strong>Compliance Notice:</strong> This is an illustrative sample export preview. It is not certified as officially GoAML-compliant and must be mapped against the Financial Intelligence Centre (FIC) XML schema specification.
            </div>
            <pre className="p-3 bg-navy-950 text-teal-200 rounded-md overflow-x-auto text-[11px] font-mono leading-relaxed">
              {buildSampleGoAmlXml(showGoAml)}
            </pre>
          </div>
        </Modal>
      )}

      {/* 7-Step STR Creation Wizard */}
      <Modal
        open={showCreateWizard}
        onClose={() => setShowCreateWizard(false)}
        title="Prepare Suspicious Transaction Report (STR)"
        subtitle={`Step ${wStep + 1} of 7: ${STR_STEPS[wStep]}`}
        size="lg"
        footer={
          <div className="w-full flex justify-between">
            <button disabled={wStep === 0} onClick={() => setWStep((s) => s - 1)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md disabled:opacity-40">
              Previous
            </button>
            <div className="flex gap-2">
              {wStep === 6 ? (
                <>
                  <button onClick={() => handleWizardSubmit(true)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md font-medium">
                    Save Draft
                  </button>
                  <button onClick={() => handleWizardSubmit(false)} className="px-3 py-1.5 text-xs bg-navy-800 text-white rounded-md font-semibold">
                    Submit for Review
                  </button>
                </>
              ) : (
                <button onClick={() => setWStep((s) => s + 1)} className="px-4 py-1.5 text-xs bg-navy-800 text-white rounded-md font-semibold">
                  Next
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-7 gap-1">
            {STR_STEPS.map((st, idx) => (
              <div key={st} className={`p-1.5 rounded text-center text-[10px] font-medium truncate border ${idx === wStep ? 'bg-navy-800 text-white border-navy-800' : idx < wStep ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                {st}
              </div>
            ))}
          </div>

          {wStep === 0 && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Select Related Investigation Case</label>
              <select value={wCaseId} onChange={(e) => setWCaseId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
                {investigationCases.map((c) => (
                  <option key={c.id} value={c.id}>{c.id} — {c.title}</option>
                ))}
              </select>
            </div>
          )}
          {wStep === 1 && wizardCust && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <div><strong>Subject Name:</strong> {wizardCust.name} ({wizardCust.id})</div>
              <div><strong>ID / Reg:</strong> {wizardCust.idNumber}</div>
              <div><strong>Accounts:</strong> {wizardCust.accountNumbers.join(', ')}</div>
              <div><strong>Address:</strong> {wizardCust.address}</div>
            </div>
          )}
          {wStep === 2 && wizardCase && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <div><strong>Linked Transactions:</strong> {wizardCase.linkedTransactionIds.join(', ') || 'None specified'}</div>
              <div><strong>Estimated Exposure:</strong> {formatCurrency(wizardCust?.expectedMonthlyVolume || 0, 'ZMW')}</div>
            </div>
          )}
          {wStep === 3 && (
            <div className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Suspicious Activity Type</label>
                <input type="text" value={wActivityType} onChange={(e) => setWActivityType(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Suspicious Activity Narrative</label>
                <textarea rows={3} value={wNarrative} onChange={(e) => setWNarrative(e.target.value)} placeholder={wizardCase?.description} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Reporting Rationale</label>
                <textarea rows={2} value={wRationale} onChange={(e) => setWRationale(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
              </div>
            </div>
          )}
          {wStep === 4 && (
            <div className="space-y-2">
              <label className="block font-medium text-slate-700">Related Entities / Counterparties</label>
              <input type="text" value={wRelatedEntities} onChange={(e) => setWRelatedEntities(e.target.value)} placeholder={wizardCase?.relatedEntities.join(', ')} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">Evidence on file: {wizardCase?.evidence.map((e) => e.fileRef).join(', ') || 'Case record'}</div>
            </div>
          )}
          {wStep === 5 && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Internal Review Notes for MLRO</label>
              <textarea rows={3} value={wReviewNotes} onChange={(e) => setWReviewNotes(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
          )}
          {wStep === 6 && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <div><strong>Case:</strong> {wizardCase?.id} · <strong>Subject:</strong> {wizardCust?.name}</div>
              <div><strong>Activity Type:</strong> {wActivityType}</div>
              <div><strong>Narrative:</strong> {wNarrative || wizardCase?.description}</div>
              <div className="text-amber-700 pt-1">Submission is simulated locally for demonstration purposes.</div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
