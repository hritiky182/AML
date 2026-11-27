import React, { useMemo, useState } from 'react';
import { Download, FileBarChart, Printer } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { exportToCsv, formatCurrency, formatDate } from '@/lib/utils';

type ReportCategory =
  | 'Customer Compliance'
  | 'Transaction Monitoring'
  | 'Screening'
  | 'Investigation'
  | 'Regulatory Reporting'
  | 'Enterprise Risk'
  | 'Training';

const REPORT_CATALOG: Record<ReportCategory, string[]> = {
  'Customer Compliance': ['Customer Risk Distribution', 'KYC Completion Status', 'EDD Cases Summary', 'Beneficial Ownership Status', 'Upcoming Customer Reviews'],
  'Transaction Monitoring': ['Transaction Monitoring Summary', 'Alerts by Monitoring Rule', 'Flagged Transactions by Risk', 'False Positive Analysis'],
  Screening: ['Screening Summary', 'Potential Match Report', 'Confirmed Match Report', 'Screening False Positive Report'],
  Investigation: ['Open Investigation Cases', 'Investigator Workload Summary', 'Escalation Summary'],
  'Regulatory Reporting': ['STR Summary Report', 'CTR Summary Report', 'Submission History'],
  'Enterprise Risk': ['Enterprise Risk Register', 'Critical & High Risk Summary', 'Mitigation Actions Progress'],
  Training: ['Training Completion Summary', 'Overdue Training Report', 'Employee Training History'],
};

export const ReportsAnalyticsPage: React.FC = () => {
  const {
    customers,
    kycCases,
    eddCases,
    beneficialOwners,
    transactions,
    monitoringRules,
    alerts,
    screeningRecords,
    investigationCases,
    strReports,
    ctrReports,
    enterpriseRisks,
    trainingRecords,
  } = useAegis();

  const [category, setCategory] = useState<ReportCategory>('Customer Compliance');
  const [reportName, setReportName] = useState<string>('Customer Risk Distribution');
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [generatedAt, setGeneratedAt] = useState<string>(new Date().toISOString());

  const reportRows = useMemo((): Record<string, string | number>[] => {
    if (reportName === 'Customer Risk Distribution') {
      return customers
        .filter((c) => !c.archived && (riskFilter === 'All' || c.riskRating === riskFilter))
        .map((c) => ({
          CustomerID: c.id,
          Name: c.name,
          Type: c.type,
          Segment: c.segment,
          RiskRating: c.riskRating,
          RiskScore: c.riskScore,
          KYCStatus: c.kycStatus,
          ExpectedMonthlyZMW: c.expectedMonthlyVolume,
        }));
    }
    if (reportName === 'KYC Completion Status') {
      return kycCases.map((k) => ({
        KycID: k.id,
        Customer: k.customerName,
        Type: k.customerType,
        Reviewer: k.assignedReviewer,
        DueDate: formatDate(k.dueDate),
        Status: k.status,
      }));
    }
    if (reportName === 'EDD Cases Summary') {
      return eddCases.map((e) => ({
        EddID: e.id,
        Customer: e.customerName,
        Risk: e.riskCategory,
        Officer: e.assignedOfficer,
        Deadline: formatDate(e.reviewDeadline),
        Status: e.status,
      }));
    }
    if (reportName === 'Beneficial Ownership Status') {
      return beneficialOwners.map((b) => ({
        BoID: b.id,
        Company: b.customerName,
        Owner: b.ownerName,
        OwnershipPct: `${b.ownershipPercentage}%`,
        Verification: b.verificationStatus,
        Risk: b.riskRating,
      }));
    }
    if (reportName === 'Upcoming Customer Reviews') {
      return customers
        .filter((c) => !c.archived)
        .map((c) => ({
          CustomerID: c.id,
          Name: c.name,
          Risk: c.riskRating,
          LastReview: formatDate(c.lastReviewDate),
          NextReview: formatDate(c.nextReviewDate),
          RM: c.relationshipManager,
        }));
    }
    if (reportName === 'Alerts by Monitoring Rule') {
      return monitoringRules.map((r) => ({
        RuleID: r.id,
        RuleName: r.name,
        Category: r.category,
        RiskLevel: r.riskLevel,
        ThresholdZMW: r.thresholdAmount,
        Enabled: r.enabled ? 'Yes' : 'No',
        TotalHits: r.hitsCount,
      }));
    }
    if (category === 'Transaction Monitoring') {
      return transactions
        .filter((t) => riskFilter === 'All' || t.riskLevel === riskFilter)
        .map((t) => ({
          TxnID: t.id,
          Date: formatDate(t.date),
          Customer: t.customerName,
          Type: t.type,
          Amount: formatCurrency(t.amount, t.currency),
          Risk: t.riskLevel,
          Status: t.status,
        }));
    }
    if (category === 'Screening') {
      return screeningRecords
        .filter((s) => {
          if (reportName === 'Potential Match Report') return s.status === 'Potential Match';
          if (reportName === 'Confirmed Match Report') return s.status === 'Confirmed Match';
          if (reportName === 'Screening False Positive Report') return s.status === 'False Positive';
          return true;
        })
        .map((s) => ({
          ScreeningID: s.id,
          Customer: s.customerName,
          Category: s.screeningType,
          MatchedEntity: s.matchedEntity,
          MatchScore: `${s.matchScore}%`,
          Status: s.status,
        }));
    }
    if (category === 'Investigation') {
      return investigationCases.map((c) => ({
        CaseID: c.id,
        Title: c.title,
        Customer: c.customerName,
        Investigator: c.assignedInvestigator,
        Priority: c.priority,
        Status: c.status,
        DueDate: formatDate(c.dueDate),
      }));
    }
    if (category === 'Regulatory Reporting') {
      if (reportName === 'CTR Summary Report') {
        return ctrReports.map((c) => ({
          Reference: c.reference,
          Customer: c.customerName,
          Amount: formatCurrency(c.totalAmount, c.currency),
          Approval: c.approvalStatus,
          Submission: c.submissionStatus,
        }));
      }
      return strReports.map((s) => ({
        Reference: s.reference,
        Customer: s.customerName,
        CaseRef: s.relatedCaseId,
        Amount: formatCurrency(s.amountInvolved, s.currency),
        Approval: s.approvalStatus,
        Submission: s.submissionStatus,
      }));
    }
    if (category === 'Enterprise Risk') {
      return enterpriseRisks
        .filter((r) => riskFilter === 'All' || r.residualRisk === riskFilter)
        .map((r) => ({
          RiskID: r.id,
          Title: r.title,
          Category: r.category,
          Inherent: `${r.inherentRisk} (${r.inherentScore})`,
          Residual: `${r.residualRisk} (${r.residualScore})`,
          Owner: r.riskOwner,
          Status: r.status,
        }));
    }
    return trainingRecords
      .filter((t) => (reportName === 'Overdue Training Report' ? t.status === 'Overdue' : true))
      .map((t) => ({
        Employee: t.employeeName,
        Department: t.department,
        Audience: t.audience,
        Program: t.programTitle,
        DueDate: formatDate(t.dueDate),
        Status: t.status,
        Score: t.assessmentScore ? `${t.assessmentScore}%` : '—',
      }));
  }, [
    category,
    reportName,
    riskFilter,
    customers,
    kycCases,
    eddCases,
    beneficialOwners,
    transactions,
    monitoringRules,
    screeningRecords,
    investigationCases,
    strReports,
    ctrReports,
    enterpriseRisks,
    trainingRecords,
    alerts,
  ]);

  const headers = reportRows.length > 0 ? Object.keys(reportRows[0]) : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Standard Compliance & Risk Reports"
        subtitle="Generate structured management & regulatory oversight reports across all AML/CFTP and enterprise risk domains"
        breadcrumbs={[{ label: 'Insights' }, { label: 'Reports & Analytics' }]}
        demoLabel="SAMPLE REPORT"
        actions={
          <div className="flex gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" /> Print Report
            </button>
            <button
              type="button"
              onClick={() => exportToCsv(reportName.toLowerCase().replace(/\s+/g, '_'), reportRows)}
              disabled={reportRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        }
      />

      {/* Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle grid grid-cols-1 md:grid-cols-4 gap-3 items-end no-print">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Report Category</label>
          <select
            value={category}
            onChange={(e) => {
              const nextCat = e.target.value as ReportCategory;
              setCategory(nextCat);
              setReportName(REPORT_CATALOG[nextCat][0]);
            }}
            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
          >
            {(Object.keys(REPORT_CATALOG) as ReportCategory[]).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Standard Report</label>
          <select
            value={reportName}
            onChange={(e) => setReportName(e.target.value)}
            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
          >
            {REPORT_CATALOG[category].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Risk Level Filter</label>
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white">
            <option value="All">All Risk Levels</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setGeneratedAt(new Date().toISOString())}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md"
        >
          <FileBarChart className="h-3.5 w-3.5" /> Generate Report
        </button>
      </div>

      {/* Report Preview */}
      <div className="bg-white border border-slate-200 rounded-md shadow-subtle p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-navy-950">{reportName}</h2>
            <p className="text-[11px] text-slate-500">
              Category: {category} · Generated {new Date(generatedAt).toLocaleString()} · {reportRows.length} rows
            </p>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-600">
            AEGIS COMPLIANCE DEMO REPORT
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {headers.map((h) => (
                  <th key={h} className="px-3 py-2 text-[11px] font-semibold uppercase text-slate-600 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportRows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(1, headers.length)} className="p-6 text-center text-slate-500">
                    No records match the selected filters.
                  </td>
                </tr>
              ) : (
                reportRows.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    {headers.map((h) => (
                      <td key={h} className="px-3 py-2 text-slate-700">
                        {String(row[h])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
