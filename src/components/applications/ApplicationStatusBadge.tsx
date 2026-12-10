import { Badge } from '@/components/ui/Badge';
import { APPLICATION_STATUS_META } from '@/utils/applicationFormat';
import type { ApplicationStatus } from '@/types/application';

export function ApplicationStatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  const meta = APPLICATION_STATUS_META[status];
  return (
    <Badge variant={meta.variant} className={className}>
      {meta.label}
    </Badge>
  );
}
