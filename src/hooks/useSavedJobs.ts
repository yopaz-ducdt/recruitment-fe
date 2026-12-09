import { useState } from 'react';

const STORAGE_KEY = 'recruitment_saved_job_ids';

const readSaved = (): number[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is number => typeof item === 'number') : [];
  } catch {
    return [];
  }
};

/**
 * Preview-only saved-job state until Phase 9 (`/api/candidate/saved-jobs`) ships.
 * Keeps bookmarks across reloads without claiming a backend session.
 */
export function useSavedJobs() {
  const [savedIds, setSavedIds] = useState<number[]>(readSaved);

  const toggleSave = (jobId: number) => {
    setSavedIds((previous) => {
      const next = previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const isSaved = (jobId: number) => savedIds.includes(jobId);

  return { savedIds, toggleSave, isSaved };
}
