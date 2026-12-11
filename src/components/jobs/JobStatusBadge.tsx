import { Badge } from '@/components/ui/Badge';
import { JOB_STATUS_META } from '@/utils/jobFormat';
import type { JobStatus } from '@/types/job';

export function JobStatusBadge({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const meta = JOB_STATUS_META[status];
  return (
    <Badge variant={meta.variant} className={className}>
      {meta.label}
    </Badge>
  );
}
