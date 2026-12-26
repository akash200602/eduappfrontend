import React from 'react';
import { X, AlertTriangle, Inbox } from 'lucide-react';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toUpperCase();
  let cls = 'bg-slate-100 text-slate-700 border-slate-200';
  if (['PAID', 'ISSUED', 'PASSED', 'PRESENT', 'ACTIVE', 'COMPLETED', 'GRADED', 'MET'].includes(s)) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['PENDING', 'PENDING_PAYMENT', 'CREATED', 'SUBMITTED', 'LATE', 'UPCOMING', 'UNDER_REVIEW'].includes(s)) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (['FAILED', 'REVOKED', 'ABSENT', 'CANCELLED', 'NOT PASSED', 'RESUBMIT_REQUIRED'].includes(s)) {
    cls = 'bg-red-50 text-red-700 border-red-200';
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cls}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'green' | 'navy' | 'amber';
}> = ({ label, value, sublabel, icon, accent = 'blue' }) => {
  const accentCls =
    accent === 'green'
      ? 'bg-emerald-50 text-[#10B981]'
      : accent === 'navy'
      ? 'bg-slate-100 text-[#102A43]'
      : accent === 'amber'
      ? 'bg-amber-50 text-amber-600'
      : 'bg-blue-50 text-[#2563EB]';
  return (
    <div className="card p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-bold text-[#102A43] tabular-nums">{value}</p>
        {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
      </div>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accentCls}`}>{icon}</div>
    </div>
  );
};

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-12 w-full rounded-lg bg-slate-200/70" />
    ))}
  </div>
);

export const EmptyState: React.FC<{ title: string; description?: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
    <Inbox className="h-9 w-9 text-slate-400 mb-3" />
    <h4 className="text-sm font-semibold text-[#102A43]">{title}</h4>
    {description && <p className="mt-1 text-xs text-slate-500 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, size = 'lg', children }) => {
  if (!open) return null;
  const maxW = size === 'md' ? 'max-w-md' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/50 backdrop-blur-sm p-4">
      <div className={`w-full ${maxW} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-bold text-[#102A43]">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title} size="md">
      <div className="flex items-start gap-3">
        <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${danger ? 'text-red-600' : 'text-amber-600'}`} />
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
        <button onClick={onConfirm} className={danger ? 'btn-danger' : 'btn-primary'}>{confirmLabel}</button>
      </div>
    </Modal>
  );
};
