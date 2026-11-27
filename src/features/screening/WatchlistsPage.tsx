import React, { useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { WatchlistEntry } from '@/types';
import { formatDateTime } from '@/lib/utils';

export const WatchlistsPage: React.FC = () => {
  const { watchlistSources, watchlistEntries, toggleWatchlistSource, addWatchlistEntry, toggleWatchlistEntry, canEdit } = useAegis();
  const { toast } = useToast();

  const [showAdd, setShowAdd] = useState(false);
  const [entityName, setEntityName] = useState('');
  const [entityType, setEntityType] = useState<'Individual' | 'Organization'>('Individual');
  const [category, setCategory] = useState<WatchlistEntry['category']>('Internal Blocklist');
  const [country, setCountry] = useState('Zambia');
  const [identifier, setIdentifier] = useState('');
  const [reason, setReason] = useState('');

  const editable = canEdit('screening');

  const columns: ColumnDef<WatchlistEntry>[] = [
    { key: 'id', header: 'Entry ID', sortable: true, render: (e) => <span className="font-mono font-semibold">{e.id}</span> },
    { key: 'entityName', header: 'Entity Name (Demo)', sortable: true, render: (e) => <span className="font-semibold text-slate-900">{e.entityName}</span> },
    { key: 'listName', header: 'Source Watchlist', render: (e) => <span className="text-[11px]">{e.listName}</span> },
    { key: 'category', header: 'Category', sortable: true, render: (e) => e.category },
    { key: 'country', header: 'Country', render: (e) => e.country },
    { key: 'identifier', header: 'Identifier', render: (e) => <span className="font-mono">{e.identifier}</span> },
    { key: 'active', header: 'Status', render: (e) => <StatusBadge status={e.active ? 'Active' : 'Disabled'} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (e) =>
        editable ? (
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              toggleWatchlistEntry(e.id);
              toast({ variant: 'info', title: `Entry ${e.active ? 'Disabled' : 'Enabled'}` });
            }}
            className="text-xs font-medium text-teal-700 hover:underline"
          >
            {e.active ? 'Disable' : 'Enable'}
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Watchlist Management"
        subtitle="Configure illustrative global/local watchlist categories (OFAC, UN, EU, Bank of Zambia) & internal blocklist entries"
        breadcrumbs={[{ label: 'Screening & Monitoring' }, { label: 'Watchlist Management' }]}
        demoLabel="FICTIONAL DEMO LISTS"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Plus className="h-4 w-4" /> Add Internal Watchlist Entry
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {watchlistSources.map((src) => (
          <div key={src.id} className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-navy-800 shrink-0" />
                  <h3 className="text-xs font-bold text-slate-900">{src.name}</h3>
                </div>
                <StatusBadge status={src.updateStatus} />
              </div>
              <p className="text-[11px] text-slate-600 mt-1.5">{src.description}</p>
              <div className="grid grid-cols-2 gap-2 mt-3 p-2 bg-slate-50 rounded text-[11px]">
                <div><span className="text-slate-500 block">Records (Demo)</span><strong>{src.recordCount.toLocaleString()}</strong></div>
                <div><span className="text-slate-500 block">Simulated Sync</span><strong>{formatDateTime(src.lastUpdated)}</strong></div>
              </div>
            </div>
            {editable && (
              <button
                type="button"
                onClick={() => {
                  toggleWatchlistSource(src.id);
                  toast({ variant: 'info', title: `${src.category} List ${src.enabled ? 'Disabled' : 'Enabled'}` });
                }}
                className="text-xs font-medium text-teal-700 hover:underline self-start"
              >
                {src.enabled ? 'Disable Screening Against List' : 'Enable Screening Against List'}
              </button>
            )}
          </div>
        ))}
      </div>

      <DataTable
        data={watchlistEntries}
        columns={columns}
        rowKey={(e) => e.id}
        searchPlaceholder="Search watchlist entries..."
        searchFilter={(e, q) => e.entityName.toLowerCase().includes(q) || e.listName.toLowerCase().includes(q)}
        exportFilename="aegis_watchlist_entries_demo"
      />

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Internal Watchlist Entry (Demo)"
        footer={
          <>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                if (!entityName.trim()) return;
                addWatchlistEntry({
                  listId: 'WL-INT',
                  listName: 'Aegis Internal Compliance Blocklist (Demo)',
                  entityName: entityName.trim(),
                  entityType,
                  category,
                  country,
                  identifier: identifier || 'INT-DEMO',
                  reason: reason || 'Internal compliance watch entry (Demo)',
                  active: true,
                });
                toast({ variant: 'success', title: 'Internal Watchlist Entry Added' });
                setEntityName('');
                setShowAdd(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Add Entry
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Entity Name *</label>
            <input type="text" value={entityName} onChange={(e) => setEntityName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Entity Type</label>
              <select value={entityType} onChange={(e) => setEntityType(e.target.value as 'Individual' | 'Organization')} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="Individual">Individual</option>
                <option value="Organization">Organization</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as WatchlistEntry['category'])} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
                <option value="Internal Blocklist">Internal Blocklist</option>
                <option value="PIP">PIP</option>
                <option value="Adverse Media">Adverse Media</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Country</label>
              <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Identifier</label>
              <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Reason</label>
            <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
