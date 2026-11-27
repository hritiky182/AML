import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  Calendar,
  Clock,
  FileSpreadsheet,
  FileWarning,
  Radar,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAegis } from '@/store/AegisContext';
import { ChartCard, PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { RiskBadge, StatusBadge } from '@/components/common/Badges';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

type DateRangeKey = 'today' | '7d' | '30d' | '90d' | 'custom';

const RISK_COLORS = {
  Low: '#10b981',
  Medium: '#f59e0b',
  High: '#f97316',
  Critical: '#dc2626',
};

const PALETTE = ['#162b4d', '#1e9e9d', '#f59e0b', '#dc2626', '#64748b'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    customers,
    kycCases,
    screeningRecords,
    alerts,
    investigationCases,
    strReports,
    ctrReports,
    auditEvents,
    transactions,
  } = useAegis();

  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [customStart, setCustomStart] = useState('2026-11-01');
  const [customEnd, setCustomEnd] = useState('2026-11-30');

  const cutoffDate = useMemo(() => {
    const ref = new Date('2026-11-27T23:59:59Z').getTime();
    if (dateRange === 'today') return new Date('2026-11-26T00:00:00Z').getTime();
    if (dateRange === '7d') return ref - 7 * 86400000;
    if (dateRange === '30d') return ref - 30 * 86400000;
    if (dateRange === '90d') return ref - 90 * 86400000;
    return new Date(customStart).getTime();
  }, [dateRange, customStart]);

  const endDateMs = useMemo(() => {
    if (dateRange === 'custom') return new Date(customEnd + 'T23:59:59Z').getTime();
    return new Date('2026-12-31T23:59:59Z').getTime();
  }, [dateRange, customEnd]);

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((a) => {
        const ms = new Date(a.createdDate).getTime();
        return ms >= cutoffDate && ms <= endDateMs;
      }),
    [alerts, cutoffDate, endDateMs]
  );

  const filteredScreening = useMemo(
    () =>
      screeningRecords.filter((s) => {
        const ms = new Date(s.screeningDate).getTime();
        return ms >= cutoffDate && ms <= endDateMs;
      }),
    [screeningRecords, cutoffDate, endDateMs]
  );

  const activeCustomers = customers.filter((c) => !c.archived);
  const highRiskCustomers = activeCustomers.filter((c) => c.riskRating === 'High' || c.riskRating === 'Critical');
  const pendingKyc = kycCases.filter((k) => k.status !== 'Verified');
  const openScreeningAlerts = filteredAlerts.filter(
    (a) => a.status !== 'Closed' && a.status !== 'False Positive' && a.type !== 'Transaction Monitoring' && a.type !== 'Customer Risk Review'
  );
  const openTxnAlerts = filteredAlerts.filter(
    (a) => a.status !== 'Closed' && a.status !== 'False Positive' && a.type === 'Transaction Monitoring'
  );
  const activeInvestigations = investigationCases.filter((c) => c.status !== 'Closed' && c.status !== 'Resolved');
  const pendingStr = strReports.filter((s) => s.submissionStatus !== 'Submitted (Simulated)');
  const pendingCtr = ctrReports.filter((c) => c.submissionStatus !== 'Submitted (Simulated)');

  // Chart 1: Transaction Monitoring Alerts Over Time
  const alertsTimelineData = useMemo(() => {
    const days: Record<string, { date: string; critical: number; high: number; medium: number }> = {};
    const sampleDates = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'];
    sampleDates.forEach((d) => {
      days[d] = { date: d.slice(5), critical: 0, high: 0, medium: 0 };
    });
    filteredAlerts.forEach((a) => {
      const key = a.createdDate.slice(0, 10);
      if (!days[key]) days[key] = { date: key.slice(5), critical: 0, high: 0, medium: 0 };
      if (a.riskLevel === 'Critical') days[key].critical += 1;
      else if (a.riskLevel === 'High') days[key].high += 1;
      else days[key].medium += 1;
    });
    return Object.values(days);
  }, [filteredAlerts]);

  // Chart 2: Customer Risk Distribution
  const customerRiskDist = useMemo(() => {
    const counts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    activeCustomers.forEach((c) => {
      counts[c.riskRating] += 1;
    });
    return (Object.keys(counts) as Array<keyof typeof counts>).map((k) => ({
      name: k,
      value: counts[k],
      color: RISK_COLORS[k],
    }));
  }, [activeCustomers]);

  // Chart 3: Alerts by Risk Category
  const alertsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    filteredAlerts.forEach((a) => {
      map[a.type] = (map[a.type] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name: name.replace(' Screening', '').replace(' Monitoring', ''), count }));
  }, [filteredAlerts]);

  // Chart 4: Screening Match Outcomes
  const screeningOutcomes = useMemo(() => {
    const map: Record<string, number> = {};
    filteredScreening.forEach((s) => {
      map[s.status] = (map[s.status] || 0) + 1;
    });
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value,
      color: PALETTE[idx % PALETTE.length],
    }));
  }, [filteredScreening]);

  // Chart 5: Investigation Case Status
  const caseStatusData = useMemo(() => {
    const map: Record<string, number> = {};
    investigationCases.forEach((c) => {
      map[c.status] = (map[c.status] || 0) + 1;
    });
    return Object.entries(map).map(([status, count]) => ({ status, count }));
  }, [investigationCases]);

  // Chart 6: STR / CTR Reporting Overview
  const reportingOverview = useMemo(() => {
    const statuses = ['Draft', 'Pending Review', 'Pending Approval', 'Approved', 'Returned for Correction'];
    return statuses.map((st) => ({
      status: st.replace('Pending ', 'Pend. ').replace('Returned for Correction', 'Returned'),
      STR: strReports.filter((r) => r.approvalStatus === st).length,
      CTR: ctrReports.filter((r) => r.approvalStatus === st).length,
    }));
  }, [strReports, ctrReports]);

  const criticalAlerts = alerts
    .filter((a) => (a.riskLevel === 'Critical' || a.riskLevel === 'High') && a.status !== 'Closed' && a.status !== 'False Positive')
    .slice(0, 5);

  const upcomingReviews = activeCustomers
    .filter((c) => c.kycStatus !== 'Verified' || c.riskRating === 'Critical' || c.riskRating === 'High')
    .slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        title="AML / CFTP Operations Dashboard"
        subtitle="Centralized compliance command center across CDD/KYC, transaction monitoring, sanctions screening & investigations"
        demoLabel="DEMO DATA"
        actions={
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-md p-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400 ml-1.5" />
            {(
              [
                ['today', 'Today'],
                ['7d', 'Last 7 Days'],
                ['30d', 'Last 30 Days'],
                ['90d', 'Last 90 Days'],
                ['custom', 'Custom'],
              ] as [DateRangeKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setDateRange(k)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                  dateRange === k ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
            {dateRange === 'custom' && (
              <div className="flex items-center gap-1 px-1">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="text-[11px] border border-slate-200 rounded px-1.5 py-0.5"
                />
                <span className="text-[11px] text-slate-400">–</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="text-[11px] border border-slate-200 rounded px-1.5 py-0.5"
                />
              </div>
            )}
          </div>
        }
      />

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          title="Total Customers"
          value={activeCustomers.length}
          subtitle={`${activeCustomers.filter((c) => c.type !== 'Individual').length} corporate & org entities`}
          icon={Users}
          tone="navy"
          onClick={() => navigate('/customers')}
        />
        <StatCard
          title="High-Risk Customers"
          value={highRiskCustomers.length}
          subtitle={`${activeCustomers.filter((c) => c.isPip).length} PIP-classified relationships`}
          icon={ShieldAlert}
          tone="red"
          onClick={() => navigate('/customers?risk=High')}
        />
        <StatCard
          title="Pending KYC Reviews"
          value={pendingKyc.length}
          subtitle={`${kycCases.filter((k) => k.status === 'Expired' || k.status === 'Failed').length} expired or failed checks`}
          icon={UserCheck}
          tone="amber"
          onClick={() => navigate('/kyc')}
        />
        <StatCard
          title="Open Screening Alerts"
          value={openScreeningAlerts.length}
          subtitle={`${screeningRecords.filter((s) => s.status === 'Potential Match').length} potential matches`}
          icon={Radar}
          tone="red"
          onClick={() => navigate('/screening')}
        />
        <StatCard
          title="Open Transaction Alerts"
          value={openTxnAlerts.length}
          subtitle={`${transactions.filter((t) => t.status === 'Flagged').length} flagged transactions`}
          icon={Activity}
          tone="amber"
          onClick={() => navigate('/monitoring')}
        />
        <StatCard
          title="Active Investigations"
          value={activeInvestigations.length}
          subtitle={`${investigationCases.filter((c) => c.status === 'Escalated').length} escalated to MLRO`}
          icon={Briefcase}
          tone="teal"
          onClick={() => navigate('/investigations')}
        />
        <StatCard
          title="Pending STR Reports"
          value={pendingStr.length}
          subtitle={`${strReports.filter((s) => s.approvalStatus === 'Pending Approval').length} awaiting MLRO approval`}
          icon={FileWarning}
          tone="red"
          onClick={() => navigate('/reporting/str')}
        />
        <StatCard
          title="Pending CTR Reports"
          value={pendingCtr.length}
          subtitle={`Threshold: ${formatCurrency(150000, 'ZMW')}`}
          icon={FileSpreadsheet}
          tone="green"
          onClick={() => navigate('/reporting/ctr')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          title="Transaction & Screening Alerts Over Time"
          subtitle="Daily alert volume by severity within selected window"
          className="lg:col-span-2"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={alertsTimelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip contentStyle={{ fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="critical" stackId="1" stroke="#dc2626" fill="#fecaca" name="Critical" />
                <Area type="monotone" dataKey="high" stackId="1" stroke="#f97316" fill="#fed7aa" name="High" />
                <Area type="monotone" dataKey="medium" stackId="1" stroke="#1e9e9d" fill="#afeae7" name="Medium/Low" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Customer Risk Distribution"
          subtitle="Click a slice to inspect customers"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={customerRiskDist}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                  onClick={(entry) => navigate(`/customers?risk=${entry.name}`)}
                  className="cursor-pointer"
                >
                  {customerRiskDist.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <ChartCard title="Alerts by Category" subtitle="Filtered alert sources">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertsByCategory} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Bar dataKey="count" fill="#203b69" radius={[0, 3, 3, 0]} onClick={() => navigate('/alerts')} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Screening Match Outcomes" subtitle="Simulated watchlist dispositions">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={screeningOutcomes}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={62}
                  onClick={() => navigate('/screening')}
                  className="cursor-pointer"
                >
                  {screeningOutcomes.map((e) => (
                    <Cell key={e.name} fill={e.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Investigation Case Status" subtitle="Active FIU workload">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={caseStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 9 }} interval={0} angle={-20} textAnchor="end" height={45} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Bar dataKey="count" fill="#1e9e9d" radius={[3, 3, 0, 0]} onClick={() => navigate('/investigations')} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="STR / CTR Reporting Overview" subtitle="Workflow approval breakdown">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportingOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 9 }} interval={0} angle={-15} textAnchor="end" height={42} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="STR" fill="#dc2626" radius={[2, 2, 0, 0]} />
                <Bar dataKey="CTR" fill="#203b69" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Operational Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Critical Alerts */}
        <div className="bg-white border border-slate-200 rounded-md shadow-subtle">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">Critical &amp; High Alerts</h3>
            </div>
            <button onClick={() => navigate('/alerts')} className="text-xs font-medium text-teal-700 hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {criticalAlerts.map((a) => (
              <div
                key={a.id}
                onClick={() => navigate(`/alerts?id=${a.id}`)}
                className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900">{a.id}</span>
                    <span className="text-xs font-medium text-slate-800 truncate">{a.customerName}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{a.triggerReason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <RiskBadge risk={a.riskLevel} score={a.riskScore} />
                  <StatusBadge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Investigations */}
        <div className="bg-white border border-slate-200 rounded-md shadow-subtle">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-navy-800" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">Recent Investigation Cases</h3>
            </div>
            <button onClick={() => navigate('/investigations')} className="text-xs font-medium text-teal-700 hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {investigationCases.slice(0, 5).map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/investigations/${c.id}`)}
                className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900">{c.id}</span>
                    <span className="text-xs font-medium text-slate-800 truncate">{c.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Investigator: {c.assignedInvestigator} · Due {formatDate(c.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <RiskBadge risk={c.riskLevel} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 3 Panels: High-Risk / Upcoming Reviews, Recent Screening, Pending Actions & System Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-md shadow-subtle">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">High-Risk &amp; Upcoming Reviews</h3>
            <button onClick={() => navigate('/risk-reviews')} className="text-xs text-teal-700 hover:underline">
              Reviews
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingReviews.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{c.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Next Review: {formatDate(c.nextReviewDate)} · KYC: {c.kycStatus}
                  </p>
                </div>
                <RiskBadge risk={c.riskRating} score={c.riskScore} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md shadow-subtle">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">Recent Screening Activity</h3>
            <button onClick={() => navigate('/screening')} className="text-xs text-teal-700 hover:underline">
              Screening
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {screeningRecords.slice(0, 5).map((s) => (
              <div
                key={s.id}
                onClick={() => navigate('/screening')}
                className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{s.customerName}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {s.screeningType} · {s.matchScore}% match
                  </p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md shadow-subtle">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">Pending Actions &amp; System Events</h3>
            </div>
            <button onClick={() => navigate('/audit')} className="text-xs text-teal-700 hover:underline">
              Audit Log
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {auditEvents.slice(0, 5).map((ev) => (
              <div key={ev.id} className="px-4 py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-800 truncate">
                    {ev.action} <span className="font-mono text-navy-700">({ev.recordReference})</span>
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {ev.user} · {ev.module}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">{formatDateTime(ev.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
