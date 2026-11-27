import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { DetailDrawer } from '@/components/common/Dialogs';
import { AuditEvent } from '@/types';
import { formatDateTime } from '@/lib/utils';

export const AuditTrailPage: React.FC = () => {
  const { auditEvents } = useAegis();
  const [moduleFilter, setModuleFilter] = useState('All');
  const [selected, setSelected] = useState<AuditEvent | null>(null);

  const modules = useMemo(() => Array.from(new Set(auditEvents.map((e) => e.module))), [auditEvents]);

  const filtered = useMemo(() => {
    if (moduleFilter === 'All') return auditEvents;
    return auditEvents.filter((e) => e.module === moduleFilter);
  }, [auditEvents, moduleFilter]);

  const columns: ColumnDef<AuditEvent>[] = [
    { key: 'id', header: 'Event ID', sortable: true, render: (e) => <span className="font-mono font-semibold text-navy-900">{e.id}</span> },
    { key: 'timestamp', header: 'Timestamp', sortable: true, render: (e) => <span className="whitespace-nowrap">{formatDateTime(e.timestamp)}</span> },
    { key: 'user', header: 'User', sortable: true, render: (e) => <span className="font-medium text-slate-900">{e.user}</span> },
    { key: 'role', header: 'Role', render: (e) => <span className="text-[11px]">{e.role}</span> },
    { key: 'module', header: 'Module', sortable: true, render: (e) => e.module },
    { key: 'action', header: 'Action', sortable: true, render: (e) => <span className="font-semibold text-navy-800">{e.action}</span> },
    { key: 'recordReference', header: 'Record Ref', render: (e) => <span className="font-mono">{e.recordReference}</span> },
    { key: 'newValue', header: 'New Value', render: (e) => <span className="line-clamp-1 max-w-[160px]">{e.newValue}</span> },
    { key: 'ipAddress', header: 'IP (Demo)', render: (e) => <span className="font-mono text-[11px] text-slate-500">{e.ipAddress}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Audit Trail"
        subtitle="Immutable-style demonstration log recording user actions, status transitions and configuration changes across modules"
        breadcrumbs={[{ label: 'Risk & Governance' }, { label: 'Audit Trail' }]}
        demoLabel="FRONTEND DEMO LOG"
      />

      <div className="p-3 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700 flex items-center gap-2">
        <Lock className="h-4 w-4 text-navy-800 shrink-0" />
        <span>
          <strong>Prototype Notice:</strong> Audit events are automatically appended when demo actions occur and stored in browser <code className="bg-white px-1 rounded">localStorage</code>. They are non-editable in the UI, but browser storage is not a tamper-proof regulatory evidence store.
        </span>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(e) => e.id}
        onRowClick={(e) => setSelected(e)}
        searchPlaceholder="Search event ID, user, action, record ref..."
        searchFilter={(e, q) =>
          e.id.toLowerCase().includes(q) ||
          e.user.toLowerCase().includes(q) ||
          e.action.toLowerCase().includes(q) ||
          e.recordReference.toLowerCase().includes(q)
        }
        exportFilename="aegis_audit_trail"
        toolbarExtra={
          <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
            <option value="All">All Modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Audit Event — ${selected.id}` : ''}
        subtitle={selected ? formatDateTime(selected.timestamp) : ''}
      >
        {selected && (
          <div className="space-y-3 text-xs">
            {[
              ['User', `${selected.user} (${selected.role})`],
              ['Module', selected.module],
              ['Action', selected.action],
              ['Record Reference', selected.recordReference],
              ['Previous Value', selected.previousValue],
              ['New Value', selected.newValue],
              ['Fictional Client IP', selected.ipAddress],
            ].map(([k, v]) => (
              <div key={k} className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-[10px] font-semibold uppercase text-slate-500">{k}</div>
                <div className="font-medium text-slate-900 mt-0.5 break-all">{v}</div>
              </div>
            ))}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
