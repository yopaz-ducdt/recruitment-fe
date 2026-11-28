import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CompanyRequest, RecruiterProfileRequest } from '@/types/foundation';
import { CompanyForm } from './CompanyForm';
import { ProfileForm } from './ProfileForm';

const errorMessage = (error: Error | null): string | undefined => error?.message;

export function RecruiterSetup() {
  const queryClient = useQueryClient();
  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
  });
  const profileQuery = useQuery({
    queryKey: foundationKeys.recruiterProfile(),
    queryFn: foundationApi.getRecruiterProfile,
  });

  const saveCompany = useMutation({
    mutationFn: (payload: CompanyRequest) =>
      companyQuery.data
        ? foundationApi.updateMyCompany(payload)
        : foundationApi.createCompany(payload),
    onSuccess: async (company) => {
      queryClient.setQueryData(foundationKeys.company(), company);
      await queryClient.invalidateQueries({ queryKey: foundationKeys.adminCompanies('ALL') });
    },
  });

  const saveProfile = useMutation({
    mutationFn: (payload: RecruiterProfileRequest) =>
      profileQuery.data
        ? foundationApi.updateRecruiterProfile(payload)
        : foundationApi.createRecruiterProfile(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(foundationKeys.recruiterProfile(), profile);
    },
  });

  const isLoading = companyQuery.isPending || profileQuery.isPending;
  const queryError = companyQuery.error ?? profileQuery.error;

  if (isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
        <Spinner />
        Loading your setup...
      </div>
    );
  }

  if (queryError) {
    return <Alert type="error" message={queryError.message} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Recruiter workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Set up your profile</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Complete your company and recruiter details to prepare your workspace for hiring.
        </p>
      </div>

      <Alert
        type="info"
        title="Development preview"
        message="Phase-two requests are served by local API mocks in development. The forms use the documented backend fields."
      />

      {saveCompany.data && (
        <Alert
          type="success"
          message={`Company details saved. Current status: ${saveCompany.data.status}.`}
        />
      )}
      {saveProfile.data && <Alert type="success" message="Recruiter profile saved." />}

      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <CompanyForm
          key={companyQuery.data?.id ?? 'new-company'}
          initialValue={companyQuery.data ?? null}
          isPending={saveCompany.isPending}
          error={errorMessage(saveCompany.error)}
          onSubmit={(payload) => saveCompany.mutate(payload)}
        />
        <ProfileForm
          key={profileQuery.data?.id ?? 'new-profile'}
          initialValue={profileQuery.data ?? null}
          isPending={saveProfile.isPending}
          error={errorMessage(saveProfile.error)}
          onSubmit={(payload) => saveProfile.mutate(payload)}
        />
      </div>
    </div>
  );
}
