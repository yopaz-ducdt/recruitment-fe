import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { companyFollowApi, companyFollowKeys } from '@/services/interactionApi';

const PAGE_SIZE = 50;

export function useCompanyFollows() {
  const { user, isAuthenticated } = useAuth();
  const isCandidate = isAuthenticated && user?.role === 'CANDIDATE';
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const listQuery = useQuery({
    queryKey: companyFollowKeys.list(0, PAGE_SIZE),
    queryFn: () => companyFollowApi.list(0, PAGE_SIZE),
    enabled: isCandidate,
    staleTime: 60_000,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: companyFollowKeys.all });
  };

  const follow = useMutation({
    mutationFn: companyFollowApi.follow,
    onSuccess: invalidate,
    onError: invalidate,
  });

  const unfollow = useMutation({
    mutationFn: companyFollowApi.unfollow,
    onSuccess: invalidate,
    onError: invalidate,
  });

  const followingIds = listQuery.data?.items.map((item) => item.company.id) ?? [];
  const followingIdSet = new Set(followingIds);

  const toggleFollow = (companyId: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (
      !isCandidate ||
      listQuery.isPending ||
      listQuery.isError ||
      follow.isPending ||
      unfollow.isPending
    ) {
      return;
    }
    if (followingIdSet.has(companyId)) {
      unfollow.mutate(companyId);
    } else {
      follow.mutate(companyId);
    }
  };

  const error = follow.error ?? unfollow.error;

  return {
    followingIds,
    toggleFollow,
    isFollowing: (companyId: number) => followingIdSet.has(companyId),
    canFollow: isCandidate && !listQuery.isError,
    isPending: follow.isPending || unfollow.isPending,
    error,
    followsQuery: listQuery,
  };
}
