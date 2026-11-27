import React from 'react';
import { cn } from '@/lib/utils';
import { PriorityLevel, RiskRating } from '@/types';

const STATUS_STYLE_MAP: Record<string, string> = {
  // Green: Approved, Verified, Cleared, Completed
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cleared: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Up to Date': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Strong: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Amber: Pending, Under Review, Awaiting Approval
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Pending Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Pending Approval': 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Awaiting Documents': 'bg-amber-50 text-amber-800 border-amber-200',
  'Potential Match': 'bg-amber-50 text-amber-800 border-amber-200',
  Incomplete: 'bg-amber-50 text-amber-800 border-amber-200',
  Degraded: 'bg-amber-50 text-amber-800 border-amber-200',
  Scheduled: 'bg-amber-50 text-amber-800 border-amber-200',
  Mitigating: 'bg-amber-50 text-amber-800 border-amber-200',
  'Ready for Submission': 'bg-amber-50 text-amber-800 border-amber-200',
  Adequate: 'bg-sky-50 text-sky-700 border-sky-200',
  Partial: 'bg-amber-50 text-amber-800 border-amber-200',

  // Red: Critical, High Risk, Rejected, Overdue
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Escalated: 'bg-red-50 text-red-700 border-red-200',
  Overdue: 'bg-red-50 text-red-700 border-red-200',
  Expired: 'bg-red-50 text-red-700 border-red-200',
  'Confirmed Match': 'bg-red-50 text-red-700 border-red-200',
  'Returned for Correction': 'bg-red-50 text-red-700 border-red-200',
  Flagged: 'bg-red-50 text-red-700 border-red-200',
  Weak: 'bg-red-50 text-red-700 border-red-200',

  // Blue: In Progress, Assigned, Submitted, Open
  Open: 'bg-sky-50 text-sky-700 border-sky-200',
  New: 'bg-sky-50 text-sky-700 border-sky-200',
  Assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  'In Review': 'bg-sky-50 text-sky-700 border-sky-200',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
  'Under Investigation': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Submitted (Simulated)': 'bg-sky-50 text-sky-700 border-sky-200',
  Monitored: 'bg-sky-50 text-sky-700 border-sky-200',

  // Gray: Draft, Inactive, Archived, False Positive, Closed
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Disabled: 'bg-slate-100 text-slate-600 border-slate-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
  'False Positive': 'bg-slate-100 text-slate-700 border-slate-200',
  'Not Submitted': 'bg-slate-100 text-slate-600 border-slate-200',
  'Not Started': 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className }) => {
  const style = STATUS_STYLE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap',
        style,
        className
      )}
    >
      {status}
    </span>
  );
};

export const RiskBadge: React.FC<{ risk: RiskRating; score?: number; className?: string }> = ({
  risk,
  score,
  className,
}) => {
  const styles: Record<RiskRating, string> = {
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Medium: 'bg-amber-50 text-amber-800 border-amber-200',
    High: 'bg-orange-50 text-orange-800 border-orange-200',
    Critical: 'bg-red-50 text-red-700 border-red-200',
  };
  const dotColors: Record<RiskRating, string> = {
    Low: 'bg-emerald-500',
    Medium: 'bg-amber-500',
    High: 'bg-orange-500',
    Critical: 'bg-red-600',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap',
        styles[risk],
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dotColors[risk])} />
      {risk}
      {score !== undefined && <span className="font-mono opacity-80">({score})</span>}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel; className?: string }> = ({
  priority,
  className,
}) => {
  return <RiskBadge risk={priority} className={className} />;
};

export const DemoTag: React.FC<{ label?: string; className?: string }> = ({
  label = 'DEMO DATA',
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold tracking-wider text-slate-600 uppercase',
      className
    )}
  >
    {label}
  </span>
);
