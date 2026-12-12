import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { savedJobApi, savedJobKeys } from '@/services/interactionApi';

const PAGE_SIZE = 50;

export function useSavedJobs() {
  const { user, isAuthenticated } = useAuth();
  const isCandidate = isAuthenticated && user?.role === 'CANDIDATE';
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const listQuery = useQuery({
    queryKey: savedJobKeys.list(0, PAGE_SIZE),
    queryFn: () => savedJobApi.list(0, PAGE_SIZE),
    enabled: isCandidate,
    staleTime: 60_000,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: savedJobKeys.all });
  };

  const save = useMutation({
    mutationFn: savedJobApi.save,
    onSuccess: invalidate,
    onError: invalidate,
  });

  const unsave = useMutation({
    mutationFn: savedJobApi.unsave,
    onSuccess: invalidate,
    onError: invalidate,
  });

  const savedIds = listQuery.data?.items.map((item) => item.job.id) ?? [];
  const savedIdSet = new Set(savedIds);

  const toggleSave = (jobId: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (
      !isCandidate ||
      listQuery.isPending ||
      listQuery.isError ||
      save.isPending ||
      unsave.isPending
    ) {
      return;
    }
    if (savedIdSet.has(jobId)) {
      unsave.mutate(jobId);
    } else {
      save.mutate(jobId);
    }
  };

  return {
    savedIds,
    toggleSave,
    isSaved: (jobId: number) => savedIdSet.has(jobId),
    canSave: isCandidate && !listQuery.isError,
    isToggling: save.isPending || unsave.isPending,
    savedJobsQuery: listQuery,
  };
}
