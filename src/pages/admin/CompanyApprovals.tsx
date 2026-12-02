import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CompanyStatus } from '@/types/foundation';

type StatusFilter = CompanyStatus | 'ALL';
type ReviewStatus = Exclude<CompanyStatus, 'PENDING'>;

const statusVariant: Record<CompanyStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'neutral',
};

const statusLabel: Record<CompanyStatus, string> = {
  PENDING: 'Pending review',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
};

export function CompanyApprovals() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const companiesQuery = useQuery({
    queryKey: foundationKeys.adminCompanies(status),
    queryFn: () => foundationApi.getAdminCompanies(status),
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, nextStatus }: { id: number; nextStatus: ReviewStatus }) =>
      foundationApi.updateCompanyStatus(id, nextStatus),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['foundation', 'admin-companies'] });
    },
  });

  const renderActions = (companyId: number, companyStatus: CompanyStatus) => (
    <div className="flex flex-wrap gap-2">
      {companyStatus !== 'VERIFIED' && (
        <Button
          size="sm"
          onClick={() => updateStatus.mutate({ id: companyId, nextStatus: 'VERIFIED' })}
          isLoading={updateStatus.isPending && updateStatus.variables?.id === companyId}
        >
          Verify
        </Button>
      )}
      {companyStatus !== 'REJECTED' && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => updateStatus.mutate({ id: companyId, nextStatus: 'REJECTED' })}
          disabled={updateStatus.isPending}
        >
          Reject
        </Button>
      )}
      {companyStatus !== 'SUSPENDED' && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => updateStatus.mutate({ id: companyId, nextStatus: 'SUSPENDED' })}
          disabled={updateStatus.isPending}
        >
          Suspend
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Company review</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Review business details and manage verification status.
          </p>
        </div>
        <label className="grid gap-1.5 text-sm font-medium text-ink">
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.currentTarget.value as StatusFilter)}
            className="h-11 min-w-48 rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="PENDING">Pending review</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="ALL">All companies</option>
          </select>
        </label>
      </header>

      <Alert
        type="info"
        title="Development preview"
        message="Company review requests use local API mocks in development. Status changes reset to the sample data when the app is reloaded."
      />
      {updateStatus.error && <Alert type="error" message={updateStatus.error.message} />}

      {companiesQuery.isPending ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
          <Spinner />
          Loading companies...
        </div>
      ) : companiesQuery.error ? (
        <Alert type="error" message={companiesQuery.error.message} />
      ) : companiesQuery.data.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="font-semibold text-ink">No companies in this view</h2>
          <p className="mt-2 text-sm text-muted">Try another status filter.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {companiesQuery.data.map((company) => (
            <Card key={company.id} className="grid gap-5 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-semibold text-ink">{company.name}</h2>
                  <Badge variant={statusVariant[company.status]}>
                    {statusLabel[company.status]}
                  </Badge>
                </div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <p><span className="text-muted">Tax code: </span>{company.taxCode}</p>
                  <p><span className="text-muted">Industry: </span>{company.industry || '—'}</p>
                  <p><span className="text-muted">Company size: </span>{company.sizeRange || '—'}</p>
                  <p><span className="text-muted">Address: </span>{company.address || '—'}</p>
                  <p className="sm:col-span-2">
                    <span className="text-muted">Website: </span>
                    {company.website || '—'}
                  </p>
                </div>
                {company.description && (
                  <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">
                    {company.description}
                  </p>
                )}
              </div>
              <div className="flex items-start">
                {renderActions(company.id, company.status)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
