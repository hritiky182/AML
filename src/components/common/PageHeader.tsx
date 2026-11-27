import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DemoTag } from './Badges';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => (
  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
    {items.map((item, idx) => (
      <React.Fragment key={idx}>
        {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
        {item.to ? (
          <Link to={item.to} className="hover:text-navy-800 transition-colors">
            {item.label}
          </Link>
        ) : (
          <span className="text-slate-700 font-medium">{item.label}</span>
        )}
      </React.Fragment>
    ))}
  </nav>
);

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  demoLabel?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  demoLabel,
  actions,
}) => (
  <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div>
      {breadcrumbs && <div className="mb-1"><Breadcrumbs items={breadcrumbs} /></div>}
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-lg font-bold text-navy-950 tracking-tight">{title}</h1>
        {demoLabel && <DemoTag label={demoLabel} />}
      </div>
      {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const ChartCard: React.FC<{
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, rightSlot, children, className }) => (
  <div className={cn('bg-white border border-slate-200 rounded-md p-4 shadow-subtle', className)}>
    <div className="flex items-start justify-between gap-2 mb-3">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {rightSlot}
    </div>
    {children}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="bg-white border border-slate-200 rounded-md p-8 text-center">
    {icon && <div className="mx-auto w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">{icon}</div>}
    <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const CustomerAvatar: React.FC<{ name: string; type?: string }> = ({ name, type }) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  return (
    <div
      className={cn(
        'h-8 w-8 rounded-md flex items-center justify-center text-xs font-bold shrink-0',
        type === 'Corporate' || type === 'Partnership' || type === 'Other Organization'
          ? 'bg-navy-100 text-navy-800'
          : 'bg-teal-100 text-teal-800'
      )}
    >
      {initials || 'AC'}
    </div>
  );
};
