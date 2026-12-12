import type { CandidateProfileResponse, CandidatePreferenceResponse } from '@/types/candidate';

export interface ProfileCompletionInput {
  profile: CandidateProfileResponse | null;
  preferences: CandidatePreferenceResponse | null;
  resumeCount: number;
}

export interface ProfileCompletionStep {
  key: 'profile' | 'preferences' | 'resume';
  label: string;
  done: boolean;
  to: string;
}

export interface ProfileCompletionResult {
  percent: number;
  steps: ProfileCompletionStep[];
}

const hasText = (value: string | null | undefined): boolean =>
  typeof value === 'string' && value.trim().length > 0;

/**
 * Mirrors the onboarding checklist of the candidate workspace: personal details,
 * job preferences and at least one CV. Each block carries an equal weight.
 */
export function computeProfileCompletion({
  profile,
  preferences,
  resumeCount,
}: ProfileCompletionInput): ProfileCompletionResult {
  const profileDone = hasText(profile?.fullName);
  const preferencesDone =
    hasText(preferences?.desiredTitle) &&
    (preferences?.preferredLocations?.length ?? 0) > 0 &&
    (preferences?.employmentTypes?.length ?? 0) > 0;
  const resumeDone = resumeCount > 0;

  const steps: ProfileCompletionStep[] = [
    { key: 'profile', label: 'Thông tin cá nhân', done: profileDone, to: '/candidate/profile' },
    { key: 'preferences', label: 'Nguyện vọng việc làm', done: preferencesDone, to: '/candidate/preferences' },
    { key: 'resume', label: 'Tải CV lên', done: resumeDone, to: '/candidate/resumes' },
  ];

  const percent = Math.round((steps.filter((step) => step.done).length / steps.length) * 100);
  return { percent, steps };
}
