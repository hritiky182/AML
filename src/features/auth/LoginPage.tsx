import React from 'react';
import { Shield, ArrowRight, Lock, CheckCircle2 } from 'lucide-react';
import { ROLE_LABELS, useAegis } from '@/store/AegisContext';
import { UserRole } from '@/types';

const ROLE_DESCRIPTIONS: Record<UserRole, string[]> = {
  compliance_admin: ['Full platform & configuration access', 'User, role matrix & monitoring rules', 'Watchlists, integrations & audit trail'],
  aml_officer: ['KYC, EDD & customer risk approvals', 'Sanctions screening & alert escalation', 'STR/CTR review & GoAML preview'],
  investigation_analyst: ['Assigned alerts & case workbench', 'Transaction analysis & evidence logging', 'STR recommendations'],
  risk_manager: ['Enterprise risk register (Cyber, Ops, Credit, Financial)', 'Inherent vs residual scoring matrix', 'Mitigation tracking & risk reports'],
  relationship_manager: ['Customer directory & onboarding', 'KYC document status & review requests', 'Limited customer risk visibility'],
  auditor: ['Read-only compliance & risk overview', 'Reports, analytics & ad-hoc queries', 'Full audit trail inspection'],
};

export const LoginPage: React.FC = () => {
  const { users, login } = useAegis();

  const primaryRoles: UserRole[] = [
    'compliance_admin',
    'aml_officer',
    'investigation_analyst',
    'risk_manager',
    'relationship_manager',
    'auditor',
  ];

  const demoAccounts = primaryRoles
    .map((role) => users.find((u) => u.role === role && u.status === 'Active'))
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center py-10 px-4">
      <div className="max-w-5xl w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 border-b border-navy-800 pb-6">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-lg">
              <Shield className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Aegis Compliance</h1>
              <p className="text-sm text-teal-300 font-medium">
                AML / CFTP Screening &amp; Risk Management Platform
              </p>
            </div>
          </div>
          <div className="bg-navy-900 border border-navy-800 rounded-md px-3.5 py-2 text-xs text-slate-300 flex items-center gap-2">
            <Lock className="h-4 w-4 text-teal-400 shrink-0" />
            <span>Fictional Enterprise Banking Prototype · Local Demo Persistence</span>
          </div>
        </div>

        {/* Role Selector */}
        <div className="mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            One-Click Demo Access — Select Role Persona
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Frontend role-based navigation and action permissions adapt automatically to the selected role.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {demoAccounts.map((user) => {
            if (!user) return null;
            return (
              <div
                key={user.id}
                className="bg-white rounded-md border border-slate-200 p-4 shadow-card flex flex-col justify-between hover:border-teal-500 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-md bg-navy-800 text-white font-bold text-xs flex items-center justify-center">
                        {user.avatarInitials}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{ROLE_LABELS[user.role]}</div>
                        <div className="text-xs text-slate-500">{user.name}</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] font-medium text-teal-700 mb-2">{user.title}</p>
                  <ul className="space-y-1.5 mb-4">
                    {ROLE_DESCRIPTIONS[user.role].map((line, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-slate-600">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => login(user.id)}
                  className="w-full py-2 px-3 bg-navy-800 hover:bg-navy-900 text-white text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-colors"
                >
                  {/* <span>Sign in as {user.name.split(' ')[0]}</span> */}
                  <span>Sign in as {ROLE_LABELS[user.role]}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-8">
          Disclaimer: Aegis Compliance is a fictional frontend demonstration. Sanctions results, monitoring rules, GoAML exports, and integrations are simulated using fictional Zambian and international sample data.
        </p>
      </div>
    </div>
  );
};
