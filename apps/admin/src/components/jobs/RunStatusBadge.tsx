import { Badge } from '@/components/ui/badge';

const STATUS_CLASS: Record<string, string> = {
  queued: 'bg-sky-100 text-sky-800 border-sky-200',
  running: 'bg-blue-100 text-blue-800 border-blue-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
  timed_out: 'bg-amber-100 text-amber-800 border-amber-200',
  pending: 'bg-gray-100 text-gray-700 border-gray-200',
  skipped: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_LABEL: Record<string, string> = {
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  timed_out: 'Timed out',
  pending: 'Pending',
  skipped: 'Skipped',
};

interface RunStatusBadgeProps {
  status: string;
}

export function RunStatusBadge({ status }: RunStatusBadgeProps): JSX.Element {
  const classes = STATUS_CLASS[status] ?? 'bg-gray-100 text-gray-800';
  const label = STATUS_LABEL[status] ?? status;
  return (
    <Badge variant="outline" className={classes}>
      {label}
    </Badge>
  );
}
