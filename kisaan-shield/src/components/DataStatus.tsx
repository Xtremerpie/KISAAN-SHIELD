import { AlertTriangle, Clock, Database, RefreshCw } from 'lucide-react';

export function DataSourceLabel({
  source,
  status,
}: {
  source: string;
  status: 'live' | 'cached' | 'demo' | 'unavailable';
}) {
  const styles =
    status === 'live'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
      : status === 'cached'
        ? 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
        : status === 'demo'
          ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200'
          : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200';

  const statusText =
    status === 'live'
      ? 'Live'
      : status === 'cached'
        ? 'Cached'
        : status === 'demo'
          ? 'Demonstration Data'
          : 'Unavailable';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}>
      <Database className="h-3 w-3 shrink-0" />
      <span>{statusText}: {source}</span>
    </span>
  );
}

export function LastUpdated({ isoDate, label = 'Updated' }: { isoDate?: string | null; label?: string }) {
  if (!isoDate) return null;
  const formatted = new Date(isoDate).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
      <Clock className="h-3.5 w-3.5" />
      <span>{label}: {formatted}</span>
    </span>
  );
}

export function DataLoading({ message = 'Loading live agricultural information...' }: { message?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm font-medium text-slate-700 dark:border-emerald-950 dark:bg-[#0e1611] dark:text-slate-300">
      <RefreshCw className="h-4 w-4 animate-spin text-brand-700 dark:text-brand-400" />
      <span>{message}</span>
    </div>
  );
}

export function DataUnavailable({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1">
          <p className="font-bold">{title}</p>
          <p className="text-xs opacity-90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="ks-btn-secondary py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
