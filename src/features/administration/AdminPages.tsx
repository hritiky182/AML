import React, { useState } from 'react';
import { Plus, RotateCcw, Save } from 'lucide-react';
import { ROLE_LABELS, useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { ConfirmDialog, Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { ModuleKey, PermissionLevel, UserAccount, UserRole } from '@/types';
import { formatDateTime } from '@/lib/utils';

export const UserManagementPage: React.FC = () => {
  const { users, addUser, updateUser } = useAegis();
  const { toast } = useToast();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dept, setDept] = useState('Financial Crime Compliance');
  const [role, setRole] = useState<UserRole>('investigation_analyst');
  const [title, setTitle] = useState('');

  const columns: ColumnDef<UserAccount>[] = [
    { key: 'id', header: 'User ID', sortable: true, render: (u) => <span className="font-mono font-semibold text-navy-900">{u.id}</span> },
    { key: 'name', header: 'Name', sortable: true, render: (u) => <span className="font-semibold text-slate-900">{u.name}</span> },
    { key: 'email', header: 'Email', render: (u) => u.email },
    { key: 'department', header: 'Department', render: (u) => u.department },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <select
          value={u.role}
          onChange={(e) => {
            updateUser(u.id, { role: e.target.value as UserRole });
            toast({ variant: 'info', title: 'User Role Updated' });
          }}
          className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
        >
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
      ),
    },
    { key: 'lastLogin', header: 'Last Login', render: (u) => formatDateTime(u.lastLogin) },
    { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <button
          onClick={() => {
            updateUser(u.id, { status: u.status === 'Active' ? 'Inactive' : 'Active' });
            toast({ variant: 'info', title: `${u.name} ${u.status === 'Active' ? 'Deactivated' : 'Activated'}` });
          }}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          {u.status === 'Active' ? 'Deactivate' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        subtitle="Manage fictional demo compliance, investigation, risk, relationship and audit user accounts"
        breadcrumbs={[{ label: 'System' }, { label: 'User Management' }]}
        demoLabel="DEMO ACCOUNTS"
        actions={
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md">
            <Plus className="h-4 w-4" /> Add Demo User
          </button>
        }
      />

      <DataTable
        data={users}
        columns={columns}
        rowKey={(u) => u.id}
        searchPlaceholder="Search name, email, department..."
        searchFilter={(u, q) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.department.toLowerCase().includes(q)}
        exportFilename="aegis_users"
      />

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Fictional Demo User"
        footer={
          <>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                if (!name.trim() || !email.trim()) return;
                addUser({
                  name: name.trim(),
                  email: email.trim(),
                  department: dept,
                  role,
                  status: 'Active',
                  title: title || ROLE_LABELS[role],
                });
                toast({ variant: 'success', title: 'Demo User Added' });
                setName('');
                setEmail('');
                setShowAdd(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Create User
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div><label className="block font-medium text-slate-700 mb-1">Full Name *</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
          <div><label className="block font-medium text-slate-700 mb-1">Email *</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
          <div><label className="block font-medium text-slate-700 mb-1">Department</label><input type="text" value={dept} onChange={(e) => setDept(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
          <div><label className="block font-medium text-slate-700 mb-1">Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <div><label className="block font-medium text-slate-700 mb-1">Job Title</label><input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
        </div>
      </Modal>
    </div>
  );
};

export const RolesPermissionsPage: React.FC = () => {
  const { permissions, updatePermission } = useAegis();
  const { toast } = useToast();

  const roles: UserRole[] = [
    'compliance_admin',
    'aml_officer',
    'investigation_analyst',
    'risk_manager',
    'relationship_manager',
    'auditor',
  ];
  const modules = Object.keys(permissions) as ModuleKey[];
  const levels: PermissionLevel[] = ['Full', 'Limited', 'Assigned', 'View', 'None'];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Permissions Matrix"
        subtitle="Interactive demonstration of frontend role-based access control across Aegis Compliance modules"
        breadcrumbs={[{ label: 'System' }, { label: 'Roles & Permissions' }]}
        demoLabel="FRONTEND RBAC DEMO"
      />

      <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
        Note: Frontend permission controls demonstrate the intended enterprise authorization model and adapt sidebar visibility &amp; edit actions immediately. Real production enforcement must occur server-side.
      </div>

      <div className="bg-white border border-slate-200 rounded-md shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-3 py-2.5 font-semibold uppercase text-slate-600">Module</th>
              {roles.map((r) => (
                <th key={r} className="px-3 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                  {ROLE_LABELS[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {modules.map((mod) => (
              <tr key={mod} className="hover:bg-slate-50">
                <td className="px-3 py-2.5 font-semibold text-navy-900 capitalize">
                  {mod.replace(/_/g, ' ')}
                </td>
                {roles.map((r) => (
                  <td key={r} className="px-3 py-2">
                    <select
                      value={permissions[mod]?.[r] || 'None'}
                      onChange={(e) => {
                        updatePermission(mod, r, e.target.value as PermissionLevel);
                        toast({ variant: 'info', title: 'Permission Matrix Updated' });
                      }}
                      className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                    >
                      {levels.map((lv) => (
                        <option key={lv} value={lv}>{lv}</option>
                      ))}
                    </select>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SystemConfigPage: React.FC = () => {
  const { systemConfig, updateSystemConfig, resetDemoData } = useAegis();
  const { toast } = useToast();

  const [form, setForm] = useState(systemConfig);
  const [showConfirmSave, setShowConfirmSave] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Configuration & Demo Reset"
        subtitle="Configure risk scoring thresholds, CTR statutory thresholds, review frequencies, alert SLAs and local demo state"
        breadcrumbs={[{ label: 'System' }, { label: 'System Configuration' }]}
        demoLabel="LOCAL CONFIG"
        actions={
          <button
            type="button"
            onClick={() => setShowConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle space-y-3">
          <h3 className="font-semibold uppercase tracking-wider text-slate-800">Risk &amp; Regulatory Thresholds</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-medium text-slate-700 mb-1">Low Risk Max Score</label><input type="number" value={form.lowRiskMaxScore} onChange={(e) => setForm({ ...form, lowRiskMaxScore: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">Medium Risk Max Score</label><input type="number" value={form.mediumRiskMaxScore} onChange={(e) => setForm({ ...form, mediumRiskMaxScore: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">High Risk Max Score</label><input type="number" value={form.highRiskMaxScore} onChange={(e) => setForm({ ...form, highRiskMaxScore: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">CTR Reporting Threshold (ZMW)</label><input type="number" value={form.ctrThresholdZmw} onChange={(e) => setForm({ ...form, ctrThresholdZmw: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">Structuring Lookback (Hours)</label><input type="number" value={form.structuringWindowHours} onChange={(e) => setForm({ ...form, structuringWindowHours: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">Critical Alert SLA (Hours)</label><input type="number" value={form.alertSlaHoursCritical} onChange={(e) => setForm({ ...form, alertSlaHoursCritical: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 shadow-subtle space-y-3">
          <h3 className="font-semibold uppercase tracking-wider text-slate-800">Periodic Review Frequencies &amp; Automation</h3>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block font-medium text-slate-700 mb-1">High Risk (Months)</label><input type="number" value={form.highRiskReviewMonths} onChange={(e) => setForm({ ...form, highRiskReviewMonths: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">Medium Risk (Months)</label><input type="number" value={form.mediumRiskReviewMonths} onChange={(e) => setForm({ ...form, mediumRiskReviewMonths: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
            <div><label className="block font-medium text-slate-700 mb-1">Low Risk (Months)</label><input type="number" value={form.lowRiskReviewMonths} onChange={(e) => setForm({ ...form, lowRiskReviewMonths: Number(e.target.value) })} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" /></div>
          </div>
          <label className="flex items-center gap-2 pt-2">
            <input type="checkbox" checked={form.enableAutoCaseOnConfirmedSanction} onChange={(e) => setForm({ ...form, enableAutoCaseOnConfirmedSanction: e.target.checked })} />
            <span>Automatically open Investigation Case when a Sanctions Match is confirmed</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.enableEmailDigestSimulation} onChange={(e) => setForm({ ...form, enableEmailDigestSimulation: e.target.checked })} />
            <span>Simulate daily compliance review digest notifications</span>
          </label>
          <div className="pt-2">
            <button onClick={() => setShowConfirmSave(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-navy-800 text-white font-semibold rounded-md">
              <Save className="h-3.5 w-3.5" /> Save Configuration
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showConfirmSave}
        onClose={() => setShowConfirmSave(false)}
        onConfirm={() => {
          updateSystemConfig(form);
          toast({ variant: 'success', title: 'System Configuration Saved' });
        }}
        title="Confirm System Configuration Changes"
        description="Saving these thresholds updates future simulated monitoring evaluations and compliance SLAs across your local demo session."
        confirmLabel="Save Configuration"
        variant="primary"
      />

      <ConfirmDialog
        open={showConfirmReset}
        onClose={() => setShowConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          toast({ variant: 'info', title: 'Demo Data Reset', description: 'Restored initial seeded banking compliance records.' });
        }}
        title="Reset All Demo Data?"
        description="This will erase all changes you made in localStorage (new customers, alerts, cases, STRs, risk assessments, and audit events) and restore the initial seeded dataset."
        confirmLabel="Reset Demo Data"
      />
    </div>
  );
};
