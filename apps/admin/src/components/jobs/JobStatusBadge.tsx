import { Badge } from '@/components/ui/badge';
import type { JobLifecycleStatus } from '@/types/jobs.types';

const STATUS_CLASS: Record<JobLifecycleStatus, string> = {
  idle: 'bg-gray-100 text-gray-800 border-gray-200',
  queued: 'bg-sky-100 text-sky-800 border-sky-200',
  running: 'bg-blue-100 text-blue-800 border-blue-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
  timed_out: 'bg-amber-100 text-amber-800 border-amber-200',
  frozen: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

const STATUS_LABEL: Record<JobLifecycleStatus, string> = {
  idle: 'Idle',
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  timed_out: 'Timed out',
  frozen: 'Frozen',
};

interface JobStatusBadgeProps {
  status: JobLifecycleStatus | string;
}

export function JobStatusBadge({ status }: JobStatusBadgeProps): JSX.Element {
  const key = (status as JobLifecycleStatus) in STATUS_CLASS
    ? (status as JobLifecycleStatus)
    : 'idle';
  return (
    <Badge variant="outline" className={STATUS_CLASS[key]}>
      {STATUS_LABEL[key] ?? status}
    </Badge>
  );
}
