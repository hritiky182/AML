import React from 'react';
import { LucideIcon, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'navy' | 'teal' | 'green' | 'amber' | 'red';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  onClick,
}) => {
  const iconTone: Record<NonNullable<StatCardProps['tone']>, string> = {
    default: 'bg-slate-100 text-slate-700',
    navy: 'bg-navy-50 text-navy-800',
    teal: 'bg-teal-50 text-teal-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  };

  const accentBorder: Record<NonNullable<StatCardProps['tone']>, string> = {
    default: 'border-slate-200',
    navy: 'border-slate-200 border-t-2 border-t-navy-800',
    teal: 'border-slate-200 border-t-2 border-t-teal-600',
    green: 'border-slate-200 border-t-2 border-t-emerald-600',
    amber: 'border-slate-200 border-t-2 border-t-amber-500',
    red: 'border-slate-200 border-t-2 border-t-red-600',
  };

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        'bg-white rounded-md border p-4 shadow-subtle transition-all',
        accentBorder[tone],
        onClick && 'cursor-pointer hover:border-navy-300 hover:shadow-card focus:outline-none focus:ring-2 focus:ring-teal-500'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{value}</p>
        </div>
        <div className={cn('p-2 rounded-md shrink-0', iconTone[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {subtitle && (
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
          <span className="truncate">{subtitle}</span>
          {onClick && <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
        </div>
      )}
    </div>
  );
};
