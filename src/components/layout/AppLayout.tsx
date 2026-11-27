import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileBarChart,
  FileCheck2,
  FileSpreadsheet,
  FileWarning,
  FolderSearch,
  GitFork,
  HelpCircle,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Network,
  Radar,
  Scale,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { ROLE_LABELS, useAegis } from '@/store/AegisContext';
import { ModuleKey } from '@/types';
import { Modal } from '@/components/common/Dialogs';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  module: ModuleKey;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'OVERVIEW',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard, module: 'dashboard' }],
  },
  {
    heading: 'CUSTOMER COMPLIANCE',
    items: [
      { label: 'Customer Directory', to: '/customers', icon: Users, module: 'customers' },
      { label: 'KYC & CDD', to: '/kyc', icon: UserCheck, module: 'kyc' },
      { label: 'Enhanced Due Diligence', to: '/edd', icon: ShieldAlert, module: 'edd' },
      { label: 'Beneficial Ownership', to: '/beneficial-ownership', icon: GitFork, module: 'beneficial_ownership' },
      { label: 'Customer Risk Reviews', to: '/risk-reviews', icon: ClipboardCheck, module: 'customers' },
    ],
  },
  {
    heading: 'SCREENING & MONITORING',
    items: [
      { label: 'Transaction Monitoring', to: '/monitoring', icon: Activity, module: 'transaction_monitoring' },
      { label: 'Sanctions Screening', to: '/screening', icon: Radar, module: 'screening' },
      { label: 'Watchlist Management', to: '/watchlists', icon: BookOpen, module: 'screening' },
      { label: 'Screening History', to: '/screening/history', icon: History, module: 'screening' },
      { label: 'Alert Management', to: '/alerts', icon: AlertTriangle, module: 'alerts' },
    ],
  },
  {
    heading: 'INVESTIGATIONS',
    items: [
      { label: 'Investigation Cases', to: '/investigations', icon: Briefcase, module: 'investigations' },
      { label: 'Case Assignments', to: '/investigations/assignments', icon: UserCog, module: 'investigations' },
      { label: 'Evidence & Notes', to: '/investigations/evidence', icon: FolderSearch, module: 'investigations' },
    ],
  },
  {
    heading: 'REGULATORY REPORTING',
    items: [
      { label: 'STR Reports', to: '/reporting/str', icon: FileWarning, module: 'reporting' },
      { label: 'CTR Reports', to: '/reporting/ctr', icon: FileSpreadsheet, module: 'reporting' },
      { label: 'Reporting History', to: '/reporting/history', icon: FileCheck2, module: 'reporting' },
    ],
  },
  {
    heading: 'RISK & GOVERNANCE',
    items: [
      { label: 'Enterprise Risk Register', to: '/enterprise-risk', icon: Scale, module: 'risk_management' },
      { label: 'Risk Assessments', to: '/enterprise-risk/assessments', icon: Shield, module: 'risk_management' },
      { label: 'Training & Awareness', to: '/training', icon: Building2, module: 'training' },
      { label: 'Audit Trail', to: '/audit', icon: Lock, module: 'audit' },
    ],
  },
  {
    heading: 'INSIGHTS',
    items: [
      { label: 'Reports & Analytics', to: '/reports', icon: BarChart3, module: 'reports_analytics' },
      { label: 'Ad Hoc Reports', to: '/reports/adhoc', icon: FileBarChart, module: 'reports_analytics' },
    ],
  },
  {
    heading: 'SYSTEM',
    items: [
      { label: 'Integrations & Data Quality', to: '/integrations', icon: Network, module: 'integrations' },
      { label: 'Data Quality Hub', to: '/data-quality', icon: Database, module: 'integrations' },
      { label: 'User Management', to: '/admin/users', icon: Users, module: 'administration' },
      { label: 'Roles & Permissions', to: '/admin/roles', icon: Sliders, module: 'administration' },
      { label: 'System Configuration', to: '/admin/config', icon: Settings, module: 'administration' },
    ],
  },
];

export const AppLayout: React.FC = () => {
  const {
    currentUser,
    logout,
    login,
    users,
    getPermission,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    customers,
    transactions,
    alerts,
    investigationCases,
    strReports,
    ctrReports,
  } = useAegis();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const visibleGroups = useMemo(() => {
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((item) => getPermission(item.module) !== 'None'),
    })).filter((g) => g.items.length > 0);
  }, [getPermission]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: { type: string; id: string; label: string; sub: string; to: string }[] = [];

    customers.forEach((c) => {
      if (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.accountNumbers.some((a) => a.includes(q))
      ) {
        results.push({ type: 'Customer', id: c.id, label: c.name, sub: `${c.id} · ${c.riskRating} Risk`, to: `/customers/${c.id}` });
      }
    });
    transactions.forEach((t) => {
      if (t.id.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q)) {
        results.push({ type: 'Transaction', id: t.id, label: `${t.id} — ${t.customerName}`, sub: `${t.currency} ${t.amount.toLocaleString()}`, to: `/monitoring?txn=${t.id}` });
      }
    });
    alerts.forEach((a) => {
      if (a.id.toLowerCase().includes(q) || a.customerName.toLowerCase().includes(q)) {
        results.push({ type: 'Alert', id: a.id, label: `${a.id} — ${a.type}`, sub: `${a.customerName} (${a.status})`, to: `/alerts?id=${a.id}` });
      }
    });
    investigationCases.forEach((c) => {
      if (c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)) {
        results.push({ type: 'Case', id: c.id, label: c.id, sub: c.title, to: `/investigations/${c.id}` });
      }
    });
    strReports.forEach((s) => {
      if (s.reference.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q)) {
        results.push({ type: 'STR', id: s.reference, label: s.reference, sub: s.customerName, to: `/reporting/str` });
      }
    });
    ctrReports.forEach((c) => {
      if (c.reference.toLowerCase().includes(q) || c.customerName.toLowerCase().includes(q)) {
        results.push({ type: 'CTR', id: c.reference, label: c.reference, sub: c.customerName, to: `/reporting/ctr` });
      }
    });

    return results.slice(0, 10);
  }, [searchQuery, customers, transactions, alerts, investigationCases, strReports, ctrReports]);

  const currentBreadcrumb = useMemo(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (location.pathname === item.to) return `${group.heading} / ${item.label}`;
      }
    }
    return location.pathname.replace(/^\//, '').replace(/\//g, ' / ').toUpperCase() || 'OVERVIEW';
  }, [location.pathname]);

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-navy-950 text-slate-200 select-none">
      {/* Brand */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-navy-800/80 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-md bg-teal-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
            <Shield className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-white tracking-tight truncate">Aegis Compliance</div>
              <div className="text-[10px] text-teal-300 font-medium truncate">AML / CFTP Platform</div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-navy-800"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {visibleGroups.map((group) => (
          <div key={group.heading}>
            {(!collapsed || isMobile) && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.heading}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/' || item.to === '/screening' || item.to === '/investigations' || item.to === '/enterprise-risk' || item.to === '/reports'}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-teal-600/20 text-teal-300 border-l-2 border-teal-400'
                          : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Notice */}
      {(!collapsed || isMobile) && (
        <div className="p-3 border-t border-navy-800/80 bg-navy-900/60 text-[10px] text-slate-400">
          <div className="font-semibold text-slate-300">FRONTEND PROTOTYPE</div>
          <div className="mt-0.5">Simulated AML/CFTP Demo · Local Persistence</div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-navy-900 transition-all duration-200 sticky top-0 h-screen no-print',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{renderNavContent(true)}</div>
          <div className="flex-1 bg-navy-950/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 text-[11px] font-medium text-slate-500 truncate">
              <span className="text-navy-800 font-semibold">Aegis Compliance</span>
              <span>/</span>
              <span className="truncate">{currentBreadcrumb}</span>
            </div>
          </div>

          {/* Global Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Global search: Customer, TXN, Alert, Case, STR..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
            {searchFocused && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-xl z-40 divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {searchResults.map((res) => (
                  <button
                    key={`${res.type}-${res.id}`}
                    type="button"
                    onMouseDown={() => {
                      navigate(res.to);
                      setSearchQuery('');
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{res.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{res.sub}</p>
                    </div>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 shrink-0">
                      {res.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotif((v) => !v);
                  setShowProfileMenu(false);
                }}
                className="relative p-2 rounded-md text-slate-600 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotif && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white border border-slate-200 rounded-md shadow-xl z-40">
                  <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Notifications ({unreadCount} unread)</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] text-teal-700 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setShowNotif(false);
                          navigate(n.linkTo);
                        }}
                        className={cn(
                          'w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-start gap-2.5',
                          !n.read && 'bg-sky-50/40'
                        )}
                      >
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full mt-1.5 shrink-0',
                            n.severity === 'critical'
                              ? 'bg-red-600'
                              : n.severity === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-sky-500'
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.timestamp)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Help */}
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="p-2 rounded-md text-slate-600 hover:bg-slate-100"
              title="Platform Scope & Demo Guide"
              aria-label="Help"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {/* Profile & Role */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((v) => !v);
                  setShowNotif(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50"
              >
                <div className="h-7 w-7 rounded bg-navy-800 text-white text-xs font-bold flex items-center justify-center">
                  {currentUser?.avatarInitials}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-slate-900 leading-tight">{currentUser?.name}</div>
                  <div className="text-[10px] text-teal-700 font-medium leading-tight">
                    {currentUser ? ROLE_LABELS[currentUser.role] : ''}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-md shadow-xl z-40 p-2 space-y-1">
                  <div className="px-2.5 py-1.5 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-900">{currentUser?.name}</div>
                    <div className="text-[11px] text-slate-500">{currentUser?.title}</div>
                  </div>
                  <div className="px-2.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Switch Demo Account
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {users
                      .filter((u) => u.status === 'Active')
                      .slice(0, 6)
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            login(u.id);
                            setShowProfileMenu(false);
                            navigate('/');
                          }}
                          className={cn(
                            'w-full px-2.5 py-1.5 text-left rounded text-xs flex items-center justify-between hover:bg-slate-50',
                            u.id === currentUser?.id && 'bg-teal-50 text-teal-800 font-semibold'
                          )}
                        >
                          {/* <span className="truncate">{u.name}</span>
                          <span className="text-[10px] text-slate-500 ml-1 shrink-0">
                            {ROLE_LABELS[u.role].split(' ')[0]}
                          </span> */}
                          <span className="truncate">{ROLE_LABELS[u.role]}</span>
                          {/* <span className="text-[10px] text-slate-500 ml-1 shrink-0">
                            {u.name}
                          </span> */}
                        </button>
                      ))}
                  </div>
                  <div className="pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 rounded flex items-center gap-2"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out (Return to Demo Login)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Help / Boundaries Modal */}
      <Modal
        open={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        title="Aegis Compliance — Prototype Scope & Boundaries"
        subtitle="Enterprise AML/CFTP Screening, Monitoring & Risk Management Demonstration"
        size="lg"
      >
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            <strong>Aegis Compliance</strong> is a frontend-only functional prototype demonstrating end-to-end banking AML/CFTP operations using simulated datasets and browser <code className="bg-slate-100 px-1 rounded">localStorage</code> persistence.
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="font-semibold text-navy-900 mb-1">Simulated Capabilities</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                <li>Rule-based Transaction Monitoring simulation</li>
                <li>OFAC / UN / EU / Bank of Zambia / PIP / Adverse Media demo screening</li>
                <li>Sample GoAML STR/CTR export preview (requires FIC schema validation in production)</li>
                <li>Mock Core Banking, CRM, Payment & SIEM integration adapters</li>
              </ul>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="font-semibold text-navy-900 mb-1">Prototype Governance Notice</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                <li>All customers, accounts, matches, and cases are 100% fictional.</li>
                <li>Frontend role permissions demonstrate intended access control only.</li>
                <li>Browser localStorage audit logs are not tamper-proof regulatory evidence stores.</li>
                <li>No external banking or sanctions APIs are connected.</li>
              </ul>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <StatusBadge status="Active" />
            <RiskBadge risk="Low" />
            <span className="text-[11px] text-slate-500">
              Use the profile menu in the top-right to switch between all 6 compliance and risk roles at any time.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
};
