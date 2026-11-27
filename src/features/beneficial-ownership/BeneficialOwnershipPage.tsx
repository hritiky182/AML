import React, { useMemo, useState } from 'react';
import { Building2, GitFork, Plus, User } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { BeneficialOwner, RiskRating } from '@/types';

export const BeneficialOwnershipPage: React.FC = () => {
  const { beneficialOwners, customers, addBeneficialOwner, updateBeneficialOwner, canEdit } = useAegis();
  const { toast } = useToast();

  const corporateCustomers = customers.filter((c) => c.type !== 'Individual' && !c.archived);
  const [selectedCorpId, setSelectedCorpId] = useState<string>('CUS-1003');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBo, setEditingBo] = useState<BeneficialOwner | null>(null);

  const [ownerName, setOwnerName] = useState('');
  const [entityType, setEntityType] = useState<'Individual' | 'Holding Company'>('Individual');
  const [pct, setPct] = useState(25);
  const [rel, setRel] = useState('Direct Shareholder');
  const [nat, setNat] = useState('Zambian');
  const [idNum, setIdNum] = useState('');
  const [risk, setRisk] = useState<RiskRating>('Medium');
  const [isPip, setIsPip] = useState(false);

  const editable = canEdit('beneficial_ownership');

  const selectedCorp = customers.find((c) => c.id === selectedCorpId);
  const treeOwners = useMemo(() => beneficialOwners.filter((b) => b.customerId === selectedCorpId), [beneficialOwners, selectedCorpId]);
  const level1 = treeOwners.filter((b) => b.level === 1);
  const level2 = treeOwners.filter((b) => b.level >= 2);

  const columns: ColumnDef<BeneficialOwner>[] = [
    { key: 'customerName', header: 'Customer / Company', sortable: true, render: (b) => <span className="font-semibold text-slate-900">{b.customerName}</span> },
    {
      key: 'ownerName',
      header: 'Beneficial Owner',
      sortable: true,
      render: (b) => (
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-slate-900">{b.ownerName}</span>
          {b.isPip && <span className="px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">PIP</span>}
        </div>
      ),
    },
    { key: 'ownershipPercentage', header: 'Ownership %', sortable: true, render: (b) => <span className="font-mono font-semibold">{b.ownershipPercentage}%</span> },
    { key: 'controlRelationship', header: 'Control Relationship', render: (b) => b.controlRelationship },
    { key: 'nationality', header: 'Nationality', sortable: true, render: (b) => b.nationality },
    { key: 'verificationStatus', header: 'Verification', sortable: true, render: (b) => <StatusBadge status={b.verificationStatus} /> },
    { key: 'riskRating', header: 'Risk', sortable: true, render: (b) => <RiskBadge risk={b.riskRating} /> },
  ];

  const handleAdd = () => {
    if (!ownerName.trim() || !idNum.trim() || !selectedCorp) return;
    addBeneficialOwner({
      customerId: selectedCorp.id,
      customerName: selectedCorp.name,
      ownerName: ownerName.trim(),
      entityType,
      level: 1,
      ownershipPercentage: pct,
      controlRelationship: rel,
      nationality: nat,
      idNumber: idNum.trim(),
      verificationStatus: 'Pending',
      riskRating: risk,
      isPip,
      notes: 'Added via Beneficial Ownership registry',
    });
    toast({ variant: 'success', title: 'Beneficial Owner Added' });
    setOwnerName('');
    setIdNum('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Beneficial Ownership Registry"
        subtitle="Identify, verify and visualize multi-tier ownership and control structures (>= 25% threshold & effective control)"
        breadcrumbs={[{ label: 'Customer Compliance' }, { label: 'Beneficial Ownership' }]}
        demoLabel="DEMO STRUCTURE"
        actions={
          editable && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md"
            >
              <Plus className="h-4 w-4" /> Add Beneficial Owner
            </button>
          )
        }
      />

      {/* Visual Ownership Structure Tree */}
      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <GitFork className="h-4 w-4 text-teal-700" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">Corporate Ownership Structure Graph</h3>
          </div>
          <select
            value={selectedCorpId}
            onChange={(e) => setSelectedCorpId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium"
          >
            {corporateCustomers.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
            ))}
          </select>
        </div>

        {/* Tree Layout */}
        <div className="flex flex-col items-center py-3">
          {/* Root Corporate */}
          <div className="px-5 py-3 rounded-md bg-navy-900 text-white border border-navy-800 shadow-sm text-center min-w-[240px]">
            <div className="flex items-center justify-center gap-2 text-xs font-bold">
              <Building2 className="h-4 w-4 text-teal-300" />
              <span>{selectedCorp?.name}</span>
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5 font-mono">{selectedCorp?.id} · {selectedCorp?.idNumber}</div>
          </div>

          {level1.length === 0 ? (
            <p className="text-xs text-slate-500 mt-4">No beneficial ownership tiers mapped for this corporate yet.</p>
          ) : (
            <>
              <div className="h-6 w-0.5 bg-slate-300" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl">
                {level1.map((bo) => {
                  const children = level2.filter((c) => c.parentOwnerId === bo.id);
                  return (
                    <div key={bo.id} className="flex flex-col items-center">
                      <div
                        onClick={() => editable && setEditingBo(bo)}
                        className="w-full p-3 rounded-md border border-slate-200 bg-slate-50 hover:border-teal-500 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-900">
                            {bo.entityType === 'Holding Company' ? <Building2 className="h-3.5 w-3.5 text-navy-700" /> : <User className="h-3.5 w-3.5 text-teal-700" />}
                            <span>{bo.ownerName}</span>
                          </div>
                          <span className="font-mono text-xs font-bold text-navy-900">{bo.ownershipPercentage}%</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">{bo.controlRelationship}</p>
                        <div className="flex items-center justify-between mt-2">
                          <StatusBadge status={bo.verificationStatus} />
                          <RiskBadge risk={bo.riskRating} />
                        </div>
                      </div>

                      {children.length > 0 && (
                        <>
                          <div className="h-5 w-0.5 bg-slate-300" />
                          <div className="w-full space-y-2 pl-4 border-l-2 border-teal-300">
                            {children.map((ch) => (
                              <div
                                key={ch.id}
                                onClick={() => editable && setEditingBo(ch)}
                                className="p-2.5 rounded-md border border-teal-200 bg-teal-50/40 hover:bg-teal-50 cursor-pointer"
                              >
                                <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                                  <span>↳ {ch.ownerName} (L2 UBO)</span>
                                  <span className="font-mono text-teal-800">{ch.ownershipPercentage}%</span>
                                </div>
                                <p className="text-[11px] text-slate-600 mt-0.5">{ch.controlRelationship}</p>
                                <div className="flex items-center justify-between mt-1.5">
                                  <StatusBadge status={ch.verificationStatus} />
                                  <RiskBadge risk={ch.riskRating} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Registry Table */}
      <DataTable
        data={beneficialOwners}
        columns={columns}
        rowKey={(b) => b.id}
        onRowClick={(b) => {
          setSelectedCorpId(b.customerId);
          if (editable) setEditingBo(b);
        }}
        searchPlaceholder="Search company or beneficial owner..."
        searchFilter={(b, q) => b.customerName.toLowerCase().includes(q) || b.ownerName.toLowerCase().includes(q)}
        exportFilename="aegis_beneficial_owners"
      />

      {/* Add Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={`Add Beneficial Owner — ${selectedCorp?.name}`}
        footer={
          <>
            <button onClick={() => setShowAddModal(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button onClick={handleAdd} className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md">Save Owner</button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Owner Name *</label>
            <input type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Entity Type</label>
            <select value={entityType} onChange={(e) => setEntityType(e.target.value as 'Individual' | 'Holding Company')} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="Individual">Individual</option>
              <option value="Holding Company">Holding Company</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Ownership %</label>
            <input type="number" min={1} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">ID / Passport *</label>
            <input type="text" value={idNum} onChange={(e) => setIdNum(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nationality</label>
            <input type="text" value={nat} onChange={(e) => setNat(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Control Relationship</label>
            <input type="text" value={rel} onChange={(e) => setRel(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Risk Rating</label>
            <select value={risk} onChange={(e) => setRisk(e.target.value as RiskRating)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <label className="sm:col-span-2 flex items-center gap-2">
            <input type="checkbox" checked={isPip} onChange={(e) => setIsPip(e.target.checked)} />
            <span>Beneficial Owner is a PIP</span>
          </label>
        </div>
      </Modal>

      {/* Edit Modal */}
      {editingBo && (
        <Modal
          open={Boolean(editingBo)}
          onClose={() => setEditingBo(null)}
          title={`Update Beneficial Owner — ${editingBo.ownerName}`}
          footer={
            <>
              <button onClick={() => setEditingBo(null)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
              <button
                onClick={() => {
                  updateBeneficialOwner(
                    editingBo.id,
                    {
                      ownershipPercentage: editingBo.ownershipPercentage,
                      verificationStatus: editingBo.verificationStatus,
                      notes: editingBo.notes,
                    },
                    `Updated to ${editingBo.ownershipPercentage}% (${editingBo.verificationStatus})`
                  );
                  toast({ variant: 'success', title: 'Beneficial Owner Updated' });
                  setEditingBo(null);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
              >
                Save Update
              </button>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Ownership Percentage</label>
              <input
                type="number"
                value={editingBo.ownershipPercentage}
                onChange={(e) => setEditingBo({ ...editingBo, ownershipPercentage: Number(e.target.value) })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Verification Status</label>
              <select
                value={editingBo.verificationStatus}
                onChange={(e) => setEditingBo({ ...editingBo, verificationStatus: e.target.value as BeneficialOwner['verificationStatus'] })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Supporting Notes</label>
              <textarea
                rows={2}
                value={editingBo.notes}
                onChange={(e) => setEditingBo({ ...editingBo, notes: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
