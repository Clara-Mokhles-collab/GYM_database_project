import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function LoadingTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-xl border border-[#24435F] bg-[#142F4B] overflow-hidden">
      <div className="h-11 border-b border-[#24435F] bg-[#102943] px-5 flex items-center gap-6">
        <div className="h-3 w-24 rounded bg-[#24435F]/80 animate-pulse" />
        <div className="h-3 w-36 rounded bg-[#24435F]/80 animate-pulse" />
        <div className="h-3 w-28 rounded bg-[#24435F]/80 animate-pulse ml-auto" />
      </div>
      <div className="divide-y divide-[#24435F]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-14 px-5 flex items-center gap-6">
            <div className="h-3.5 w-12 rounded bg-[#24435F]/60 animate-pulse" />
            <div className="h-3.5 w-44 rounded bg-[#24435F]/60 animate-pulse" />
            <div className="h-3.5 w-32 rounded bg-[#24435F]/45 animate-pulse hidden sm:block" />
            <div className="h-3.5 w-20 rounded bg-[#24435F]/45 animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#F16C78]/45 bg-[#F16C78]/10 p-5 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#F16C78] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-[#F4F8FF]">Unable to load records</p>
          <p className="text-xs text-[#A5B8CC] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#24435F] bg-[#102943] text-[#F4F8FF] hover:border-[#2589F4] transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#24435F] bg-[#142F4B] py-14 px-6 text-center flex flex-col items-center">
      <div className="w-11 h-11 rounded-xl bg-[#102943] border border-[#24435F] flex items-center justify-center text-[#43B8FF] mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#F4F8FF]">{title}</h3>
      <p className="text-sm text-[#A5B8CC] mt-1.5 max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
