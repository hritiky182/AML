import React, { useMemo, useState } from 'react';
import { Download, Save, Trash2 } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { SavedAdHocReport } from '@/types';
import { exportToCsv } from '@/lib/utils';

type DatasetKey = SavedAdHocReport['dataset'];

const DATASET_FIELDS: Record<DatasetKey, string[]> = {
  customers: ['id', 'name', 'type', 'segment', 'countryOfResidence', 'riskRating', 'riskScore', 'kycStatus', 'expectedMonthlyVolume'],
  transactions: ['id', 'date', 'customerName', 'type', 'amount', 'currency', 'originCountry', 'destinationCountry', 'riskLevel', 'status'],
  alerts: ['id', 'type', 'customerName', 'riskLevel', 'riskScore', 'assignedAnalyst', 'status', 'createdDate'],
  investigations: ['id', 'title', 'customerName', 'caseType', 'riskLevel', 'priority', 'assignedInvestigator', 'status'],
  strReports: ['reference', 'customerName', 'relatedCaseId', 'suspiciousActivityType', 'amountInvolved', 'approvalStatus', 'submissionStatus'],
  ctrReports: ['reference', 'customerName', 'totalAmount', 'currency', 'branchOrChannel', 'approvalStatus', 'submissionStatus'],
  enterpriseRisks: ['id', 'title', 'category', 'businessUnit', 'inherentRisk', 'residualRisk', 'riskOwner', 'status'],
  trainingRecords: ['employeeName', 'department', 'audience', 'programTitle', 'dueDate', 'status', 'assessmentScore'],
};

export const AdHocReportBuilderPage: React.FC = () => {
  const {
    customers,
    transactions,
    alerts,
    investigationCases,
    strReports,
    ctrReports,
    enterpriseRisks,
    trainingRecords,
    savedReports,
    saveAdHocReport,
    deleteAdHocReport,
  } = useAegis();
  const { toast } = useToast();

  const [dataset, setDataset] = useState<DatasetKey>('customers');
  const [selectedFields, setSelectedFields] = useState<string[]>(['id', 'name', 'type', 'riskRating', 'kycStatus']);
  const [filterField, setFilterField] = useState<string>('');
  const [filterValue, setFilterValue] = useState<string>('');
  const [sortField, setSortField] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [reportName, setReportName] = useState('');

  const rawRows = useMemo((): Record<string, unknown>[] => {
    const map: Record<DatasetKey, unknown[]> = {
      customers: customers.filter((c) => !c.archived),
      transactions,
      alerts,
      investigations: investigationCases,
      strReports,
      ctrReports,
      enterpriseRisks,
      trainingRecords,
    };
    return map[dataset] as Record<string, unknown>[];
  }, [dataset, customers, transactions, alerts, investigationCases, strReports, ctrReports, enterpriseRisks, trainingRecords]);

  const previewRows = useMemo(() => {
    let rows = [...rawRows];
    if (filterField && filterValue.trim()) {
      const q = filterValue.trim().toLowerCase();
      rows = rows.filter((r) => String(r[filterField] ?? '').toLowerCase().includes(q));
    }
    if (sortField) {
      rows.sort((a, b) => {
        const va = a[sortField];
        const vb = b[sortField];
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortDir === 'asc' ? va - vb : vb - va;
        }
        return sortDir === 'asc'
          ? String(va ?? '').localeCompare(String(vb ?? ''))
          : String(vb ?? '').localeCompare(String(va ?? ''));
      });
    }
    return rows.map((r) => {
      const obj: Record<string, unknown> = {};
      selectedFields.forEach((f) => {
        obj[f] = r[f] ?? '';
      });
      return obj;
    });
  }, [rawRows, filterField, filterValue, sortField, sortDir, selectedFields]);

  const handleDatasetChange = (next: DatasetKey) => {
    setDataset(next);
    setSelectedFields(DATASET_FIELDS[next].slice(0, 5));
    setFilterField('');
    setFilterValue('');
    setSortField('');
  };

  const toggleField = (field: string) => {
    setSelectedFields((prev) =>
      prev.includes(field) ? (prev.length > 1 ? prev.filter((f) => f !== field) : prev) : [...prev, field]
    );
  };

  const loadSaved = (rep: SavedAdHocReport) => {
    setDataset(rep.dataset);
    setSelectedFields(rep.fields);
    setFilterField(rep.filterField || '');
    setFilterValue(rep.filterValue || '');
    setSortField(rep.sortField || '');
    setSortDir(rep.sortDir);
    toast({ variant: 'info', title: `Loaded "${rep.name}"` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ad Hoc Report Builder"
        subtitle="Build custom compliance queries across local datasets, save reusable report definitions and export CSV"
        breadcrumbs={[{ label: 'Insights' }, { label: 'Ad Hoc Reports' }]}
        demoLabel="LOCAL QUERY BUILDER"
        actions={
          <button
            type="button"
            onClick={() => exportToCsv(`adhoc_${dataset}`, previewRows)}
            disabled={previewRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV ({previewRows.length})
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Builder Controls */}
        <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">1. Select Dataset</label>
            <select value={dataset} onChange={(e) => handleDatasetChange(e.target.value as DatasetKey)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="customers">Customers</option>
              <option value="transactions">Transactions</option>
              <option value="alerts">Alerts</option>
              <option value="investigations">Investigation Cases</option>
              <option value="strReports">STR Reports</option>
              <option value="ctrReports">CTR Reports</option>
              <option value="enterpriseRisks">Enterprise Risks</option>
              <option value="trainingRecords">Training Records</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1.5">2. Select Fields</label>
            <div className="grid grid-cols-2 gap-1.5">
              {DATASET_FIELDS[dataset].map((field) => (
                <label key={field} className="flex items-center gap-1.5 cursor-pointer p-1 rounded hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={selectedFields.includes(field)}
                    onChange={() => toggleField(field)}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  <span className="truncate font-mono text-[11px]">{field}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block font-semibold text-slate-800">3. Add Filter (Optional)</label>
            <div className="grid grid-cols-2 gap-2">
              <select value={filterField} onChange={(e) => setFilterField(e.target.value)} className="px-2 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="">No filter</option>
                {DATASET_FIELDS[dataset].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
              <input
                type="text"
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
                placeholder="Contains..."
                className="px-2 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block font-semibold text-slate-800">4. Sorting</label>
            <div className="grid grid-cols-2 gap-2">
              <select value={sortField} onChange={(e) => setSortField(e.target.value)} className="px-2 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="">Default order</option>
                {DATASET_FIELDS[dataset].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
              <select value={sortDir} onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')} className="px-2 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <label className="block font-semibold text-slate-800">5. Save Report Definition</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Report name..."
                className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md"
              />
              <button
                type="button"
                onClick={() => {
                  if (!reportName.trim()) return;
                  saveAdHocReport({
                    name: reportName.trim(),
                    dataset,
                    fields: selectedFields,
                    filterField: filterField || undefined,
                    filterValue: filterValue || undefined,
                    sortField: sortField || undefined,
                    sortDir,
                  });
                  toast({ variant: 'success', title: 'Ad Hoc Report Saved' });
                  setReportName('');
                }}
                className="px-3 py-1.5 bg-teal-600 text-white rounded-md font-semibold inline-flex items-center gap-1"
              >
                <Save className="h-3.5 w-3.5" /> Save
              </button>
            </div>
          </div>

          {savedReports.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <div className="font-semibold text-slate-700">Saved Reports ({savedReports.length})</div>
              {savedReports.map((rep) => (
                <div key={rep.id} className="p-2 bg-slate-50 border border-slate-200 rounded flex items-center justify-between gap-2">
                  <button type="button" onClick={() => loadSaved(rep)} className="text-left hover:underline font-medium text-navy-900 truncate">
                    {rep.name}
                  </button>
                  <button type="button" onClick={() => deleteAdHocReport(rep.id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-md p-4 shadow-subtle overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Live Query Preview ({previewRows.length} rows)
            </h3>
          </div>
          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  {selectedFields.map((f) => (
                    <th key={f} className="px-3 py-2 font-mono text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      {f}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {selectedFields.map((f) => (
                      <td key={f} className="px-3 py-2 text-slate-700 whitespace-nowrap max-w-[220px] truncate">
                        {String(row[f] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
