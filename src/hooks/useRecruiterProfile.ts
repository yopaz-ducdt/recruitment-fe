import { useQuery } from '@tanstack/react-query';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { isNotFound } from '@/utils/httpStatus';

/** `GET /recruiter/profile` and `GET /companies/me` answer 404 while the recruiter belongs to no company. */
export { isNotFound };

/** Shared recruiter profile query: company, membership role and status for the whole workspace. */
export const useRecruiterProfile = () => {
  const query = useQuery({
    queryKey: foundationKeys.recruiterProfile(),
    queryFn: foundationApi.getRecruiterProfile,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
    staleTime: 60_000,
  });

  const profile = query.isSuccess ? query.data : null;
  return {
    query,
    profile,
    company: profile?.company ?? null,
    role: profile?.membershipRole ?? null,
    noCompany: isNotFound(query.error),
    canManageCompany: profile?.membershipRole === 'OWNER' || profile?.membershipRole === 'ADMIN',
  };
};
