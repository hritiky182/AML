import React, { useState } from 'react';
import { Clock, FileText, Send, ShieldCheck } from 'lucide-react';
import { cn, formatDateTime, formatDate } from '@/lib/utils';
import { CustomerDocument, RiskRating } from '@/types';
import { StatusBadge } from './Badges';

export interface TimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details?: string;
}

export const ActivityTimeline: React.FC<{ items: TimelineEntry[]; emptyText?: string }> = ({
  items,
  emptyText = 'No activity recorded yet.',
}) => {
  if (items.length === 0) {
    return <p className="text-xs text-slate-500 py-4 text-center">{emptyText}</p>;
  }
  return (
    <ol className="relative border-l border-slate-200 ml-2.5 space-y-4">
      {items.map((item) => (
        <li key={item.id} className="ml-5">
          <span className="absolute -left-2 flex h-4 w-4 items-center justify-center rounded-full bg-navy-50 ring-4 ring-white border border-navy-200">
            <Clock className="h-2.5 w-2.5 text-navy-700" />
          </span>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="text-xs font-semibold text-slate-800">{item.action}</p>
            <time className="text-[11px] text-slate-400 tabular-nums">{formatDateTime(item.timestamp)}</time>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">By {item.actor}</p>
          {item.details && <p className="text-xs text-slate-600 mt-1 bg-slate-50 p-2 rounded border border-slate-100">{item.details}</p>}
        </li>
      ))}
    </ol>
  );
};

export const RiskMatrix: React.FC<{
  selectedLikelihood?: number;
  selectedImpact?: number;
  countsGrid?: Record<string, number>;
}> = ({ selectedLikelihood, selectedImpact, countsGrid }) => {
  const likelihoods = [5, 4, 3, 2, 1];
  const impacts = [1, 2, 3, 4, 5];

  const getCellColor = (l: number, i: number) => {
    const score = l * i;
    if (score >= 16) return 'bg-red-100 text-red-900 border-red-200';
    if (score >= 10) return 'bg-orange-100 text-orange-900 border-orange-200';
    if (score >= 5) return 'bg-amber-100 text-amber-900 border-amber-200';
    return 'bg-emerald-100 text-emerald-900 border-emerald-200';
  };

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-[320px]">
        <div className="flex items-center mb-1.5">
          <div className="w-20 text-[10px] font-semibold uppercase text-slate-500 text-right pr-2">
            Likelihood
          </div>
          <div className="grid grid-cols-5 gap-1 flex-1 text-center text-[10px] font-semibold text-slate-500">
            {impacts.map((imp) => (
              <div key={imp}>Impact {imp}</div>
            ))}
          </div>
        </div>
        <div className="space-y-1">
          {likelihoods.map((l) => (
            <div key={l} className="flex items-center">
              <div className="w-20 text-[10px] font-medium text-slate-600 text-right pr-2">
                L{l}
              </div>
              <div className="grid grid-cols-5 gap-1 flex-1">
                {impacts.map((imp) => {
                  const score = l * imp;
                  const active = selectedLikelihood === l && selectedImpact === imp;
                  const count = countsGrid?.[`${l}-${imp}`];
                  return (
                    <div
                      key={imp}
                      className={cn(
                        'h-10 rounded border flex flex-col items-center justify-center text-xs font-semibold tabular-nums transition-all',
                        getCellColor(l, imp),
                        active && 'ring-2 ring-navy-900 scale-[1.03] shadow-sm'
                      )}
                      title={`Likelihood ${l} × Impact ${imp} = Score ${score}`}
                    >
                      <span>{score}</span>
                      {count !== undefined && count > 0 && (
                        <span className="text-[10px] font-normal opacity-80">{count} risk{count > 1 ? 's' : ''}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CommentThread: React.FC<{
  comments: { id: string; user: string; role?: string; timestamp: string; text: string }[];
  onSubmit?: (text: string) => void;
  placeholder?: string;
}> = ({ comments, onSubmit, placeholder = 'Add a compliance or investigation note...' }) => {
  const [text, setText] = useState('');
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !onSubmit) return;
    onSubmit(text.trim());
    setText('');
  };

  return (
    <div className="space-y-3">
      {onSubmit && (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-teal-600"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-navy-800 rounded-md hover:bg-navy-900 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Post
          </button>
        </form>
      )}
      <div className="space-y-2.5">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-500 py-3 text-center">No notes or comments yet.</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900">{c.user}</span>
                  {c.role && <span className="text-[11px] text-slate-500">({c.role})</span>}
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">{formatDateTime(c.timestamp)}</span>
              </div>
              <p className="text-xs text-slate-700 mt-1.5 whitespace-pre-wrap">{c.text}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const DocumentList: React.FC<{
  documents: CustomerDocument[];
  onVerify?: (docId: string) => void;
}> = ({ documents, onVerify }) => (
  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md bg-white">
    {documents.length === 0 ? (
      <p className="text-xs text-slate-500 p-4 text-center">No documents on file.</p>
    ) : (
      documents.map((doc) => (
        <div key={doc.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-1.5 rounded bg-slate-100 text-slate-600 mt-0.5">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">{doc.documentType}</p>
              <p className="text-[11px] text-slate-500 font-mono">
                Ref: {doc.referenceNumber} · Uploaded {formatDate(doc.uploadedDate)}
                {doc.expiryDate ? ` · Expires ${formatDate(doc.expiryDate)}` : ''}
              </p>
              {doc.notes && <p className="text-[11px] text-amber-700 mt-0.5">{doc.notes}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={doc.status} />
            {onVerify && doc.status !== 'Verified' && (
              <button
                type="button"
                onClick={() => onVerify(doc.id)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
              >
                <ShieldCheck className="h-3 w-3" />
                Verify
              </button>
            )}
          </div>
        </div>
      ))
    )}
  </div>
);

export function calculateEnterpriseRiskLevel(score: number): RiskRating {
  if (score >= 16) return 'Critical';
  if (score >= 10) return 'High';
  if (score >= 5) return 'Medium';
  return 'Low';
}
