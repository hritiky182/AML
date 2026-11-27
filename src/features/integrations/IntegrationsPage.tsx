import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Database, Network, RefreshCw, XCircle } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/Badges';
import { DetailDrawer } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/utils';

export const IntegrationsPage: React.FC = () => {
  const { integrations, simulateIntegrationSync, dataQualityIssues, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const editable = canEdit('integrations');
  const selected = integrations.find((i) => i.id === selectedId) || null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Integration Management"
        subtitle="Integration readiness adapters for Core Banking, CRM, Payment Switches, BI Warehouses and Cybersecurity SIEM"
        breadcrumbs={[{ label: 'System' }, { label: 'Integrations' }]}
        demoLabel="MOCK INTEGRATION"
        actions={
          <button
            type="button"
            onClick={() => navigate('/data-quality')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Database className="h-4 w-4 text-navy-800" />
            Data Quality Issues ({dataQualityIssues.filter((d) => d.status !== 'Resolved').length})
          </button>
        }
      />

      <div className="p-3 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700">
        <strong>Simulated Integrations Notice:</strong> These adapters model enterprise banking interface readiness (ISO 20022, Core CIF, CRM, BI &amp; SIEM). No external systems are connected and no real credentials are stored.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((sys) => (
          <div key={sys.id} className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded bg-navy-50 text-navy-800"><Network className="h-4 w-4" /></div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{sys.name}</h3>
                    <span className="text-[11px] text-slate-500">{sys.category}</span>
                  </div>
                </div>
                <StatusBadge status={sys.status} />
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-slate-50 rounded border border-slate-100 text-[11px]">
                <div><span className="text-slate-500 block">Processed</span><strong className="tabular-nums">{sys.recordsProcessed.toLocaleString()}</strong></div>
                <div><span className="text-slate-500 block">Failed</span><strong className={sys.failedRecords > 0 ? 'text-red-600' : ''}>{sys.failedRecords}</strong></div>
                <div className="col-span-2"><span className="text-slate-500 block">Last Sync</span><span>{formatDateTime(sys.lastSync)}</span></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">{sys.mode}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <button onClick={() => setSelectedId(sys.id)} className="font-semibold text-navy-800 hover:underline">
                View Details &amp; Mapping
              </button>
              {editable && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      simulateIntegrationSync(sys.id, 'success');
                      toast({ variant: 'success', title: `${sys.id} Sync Succeeded (Simulated)` });
                    }}
                    className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded hover:bg-emerald-100 text-[11px] font-medium"
                  >
                    Sim Success
                  </button>
                  <button
                    onClick={() => {
                      simulateIntegrationSync(sys.id, 'fail');
                      toast({ variant: 'error', title: `${sys.id} Sync Failed (Simulated)` });
                    }}
                    className="px-2 py-1 bg-red-50 text-red-700 border border-red-200 rounded hover:bg-red-100 text-[11px] font-medium"
                  >
                    Sim Failure
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.name : ''}
        subtitle={selected ? `${selected.category} · ${selected.mode}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <div className="flex justify-between"><span>Connection Status</span><StatusBadge status={selected.status} /></div>
              <div><span className="text-slate-500">Mock Endpoint Placeholder:</span><div className="font-mono text-[11px] bg-white p-1.5 border border-slate-200 rounded mt-1">{selected.endpointPlaceholder}</div></div>
            </div>

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-1.5">Schema / Data Mapping Preview</h4>
              <div className="space-y-1">
                {selected.dataMappingSummary.map((m, idx) => (
                  <div key={idx} className="p-2 bg-slate-50 border border-slate-200 rounded font-mono text-[11px]">{m}</div>
                ))}
              </div>
            </div>

            {editable && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    simulateIntegrationSync(selected.id, 'success');
                    toast({ variant: 'success', title: 'Retry Sync Succeeded (Simulated)' });
                  }}
                  className="flex-1 py-2 bg-navy-800 text-white rounded-md font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry Sync (Simulated)
                </button>
                <button
                  onClick={() => navigate('/data-quality')}
                  className="flex-1 py-2 border border-slate-300 rounded-md font-semibold hover:bg-slate-50"
                >
                  Data Quality Issues
                </button>
              </div>
            )}

            <div>
              <h4 className="font-semibold uppercase text-slate-700 mb-2">Synchronization History</h4>
              <div className="space-y-2">
                {selected.syncHistory.length === 0 ? (
                  <p className="text-slate-500">No recent sync events.</p>
                ) : (
                  selected.syncHistory.map((h) => (
                    <div key={h.id} className="p-2.5 border border-slate-200 rounded">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="inline-flex items-center gap-1">
                          {h.status === 'Success' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-red-600" />}
                          {h.status} ({h.records} recs, {h.failed} failed)
                        </span>
                        <span className="text-slate-400">{formatDateTime(h.timestamp)}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{h.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
