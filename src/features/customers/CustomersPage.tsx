import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Archive, Edit3, Eye, Plus } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { CustomerAvatar } from '@/components/common/PageHeader';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { ConfirmDialog, Modal } from '@/components/common/Dialogs';
import { CustomerOnboardingModal } from './CustomerOnboardingModal';
import { useToast } from '@/components/ui/Toast';
import { Customer } from '@/types';
import { formatDate } from '@/lib/utils';

export const CustomersPage: React.FC = () => {
  const { customers, updateCustomer, archiveCustomer, canEdit } = useAegis();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [riskFilter, setRiskFilter] = useState<string>(searchParams.get('risk') || 'All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [kycFilter, setKycFilter] = useState<string>('All');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Customer | null>(null);

  const editable = canEdit('customers');

  const filteredData = useMemo(() => {
    return customers.filter((c) => {
      if (c.archived) return false;
      if (riskFilter !== 'All') {
        if (riskFilter === 'High' && c.riskRating !== 'High' && c.riskRating !== 'Critical' && searchParams.get('risk') === 'High') {
          return false;
        } else if (searchParams.get('risk') !== 'High' && c.riskRating !== riskFilter) {
          return false;
        }
      }
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (kycFilter !== 'All' && c.kycStatus !== kycFilter) return false;
      return true;
    });
  }, [customers, riskFilter, typeFilter, kycFilter, searchParams]);

  const columns: ColumnDef<Customer>[] = [
    {
      key: 'id',
      header: 'Customer ID',
      sortable: true,
      render: (c) => <span className="font-mono font-semibold text-navy-900">{c.id}</span>,
    },
    {
      key: 'name',
      header: 'Customer Name',
      sortable: true,
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <CustomerAvatar name={c.name} type={c.type} />
          <div>
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <span>{c.name}</span>
              {c.isPip && (
                <span className="px-1.5 py-0.2 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[10px] font-semibold">
                  PIP
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">{c.occupationOrIndustry}</div>
          </div>
        </div>
      ),
    },
    { key: 'type', header: 'Type', sortable: true, render: (c) => c.type },
    { key: 'segment', header: 'Segment', sortable: true, render: (c) => c.segment },
    {
      key: 'countryOfResidence',
      header: 'Nationality / Country',
      sortable: true,
      render: (c) => (
        <div>
          <div>{c.countryOfResidence}</div>
          <div className="text-[11px] text-slate-400">{c.nationality}</div>
        </div>
      ),
    },
    {
      key: 'onboardingDate',
      header: 'Onboarded',
      sortable: true,
      hiddenByDefault: true,
      render: (c) => formatDate(c.onboardingDate),
    },
    {
      key: 'riskRating',
      header: 'Risk Rating',
      sortable: true,
      sortValue: (c) => c.riskScore,
      render: (c) => <RiskBadge risk={c.riskRating} score={c.riskScore} />,
    },
    {
      key: 'kycStatus',
      header: 'KYC Status',
      sortable: true,
      render: (c) => <StatusBadge status={c.kycStatus} />,
    },
    {
      key: 'lastReviewDate',
      header: 'Last Review',
      sortable: true,
      render: (c) => formatDate(c.lastReviewDate),
    },
    {
      key: 'relationshipManager',
      header: 'RM',
      sortable: true,
      render: (c) => c.relationshipManager,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/customers/${c.id}`)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
            title="View Customer"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {editable && (
            <>
              <button
                type="button"
                onClick={() => setEditingCustomer(c)}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                title="Edit Customer"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setArchiveTarget(c)}
                className="p-1.5 rounded hover:bg-red-50 text-red-600"
                title="Archive Customer"
              >
                <Archive className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Customer Directory"
        subtitle="Manage individual, corporate, partnership and institutional customer profiles with live KYC and risk states"
        breadcrumbs={[{ label: 'Customer Compliance' }, { label: 'Customer Directory' }]}
        demoLabel="DEMO DATA"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Onboard Customer
            </button>
          )
        }
      />

      <DataTable
        data={filteredData}
        columns={columns}
        rowKey={(c) => c.id}
        onRowClick={(c) => navigate(`/customers/${c.id}`)}
        searchPlaceholder="Search ID, name, account, NRC/PACRA..."
        searchFilter={(c, q) =>
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.idNumber.toLowerCase().includes(q) ||
          c.accountNumbers.some((a) => a.includes(q))
        }
        exportFilename="aegis_customers_export"
        enableColumnToggle
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="All">All Types</option>
              <option value="Individual">Individual</option>
              <option value="Corporate">Corporate</option>
              <option value="Partnership">Partnership</option>
              <option value="Other Organization">Other Organization</option>
            </select>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="All">All Risk Levels</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
            <select
              value={kycFilter}
              onChange={(e) => setKycFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="All">All KYC Statuses</option>
              <option value="Verified">Verified</option>
              <option value="Pending">Pending</option>
              <option value="Under Review">Under Review</option>
              <option value="Incomplete">Incomplete</option>
              <option value="Expired">Expired</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        }
      />

      <CustomerOnboardingModal
        open={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onCreated={(c) => navigate(`/customers/${c.id}`)}
      />

      {/* Quick Edit Modal */}
      {editingCustomer && (
        <Modal
          open={Boolean(editingCustomer)}
          onClose={() => setEditingCustomer(null)}
          title={`Edit Customer — ${editingCustomer.id}`}
          footer={
            <>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCustomer(editingCustomer, 'Customer Profile Edited');
                  toast({ variant: 'success', title: 'Customer Updated', description: editingCustomer.name });
                  setEditingCustomer(null);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
              >
                Save Changes
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Name</label>
              <input
                type="text"
                value={editingCustomer.name}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Segment</label>
              <input
                type="text"
                value={editingCustomer.segment}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, segment: e.target.value as Customer['segment'] })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={editingCustomer.phone}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={editingCustomer.address}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) {
            archiveCustomer(archiveTarget.id);
            toast({ variant: 'info', title: 'Customer Archived', description: archiveTarget.name });
          }
        }}
        title="Archive Customer Profile"
        description={`Are you sure you want to archive ${archiveTarget?.name}? Archived customers are hidden from the active directory while preserving audit & investigation history.`}
        confirmLabel="Archive Customer"
      />
    </div>
  );
};
