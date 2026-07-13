import { cn } from '@/lib/utils';
import { CheckCircle2, XCircle, Clock, RefreshCw, AlertCircle } from 'lucide-react';

const configs = {
  pending: {
    label: 'Pending',
    icon: Clock,
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    icon: XCircle,
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  resubmitted: {
    label: 'Resubmitted',
    icon: RefreshCw,
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  in_progress: {
    label: 'In Progress',
    icon: AlertCircle,
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  fully_cleared: {
    label: 'Fully Cleared',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  has_rejections: {
    label: 'Has Rejections',
    icon: XCircle,
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

export default function StatusBadge({ status, size = 'sm' }) {
  const config = configs[status] || configs.pending;
  const Icon = config.icon;
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 font-medium border rounded-full',
      size === 'sm' ? 'text-xs px-2.5 py-1' : 'text-sm px-3 py-1.5',
      config.className
    )}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
      {config.label}
    </span>
  );
}