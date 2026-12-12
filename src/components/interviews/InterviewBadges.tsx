import { Badge } from '@/components/ui/Badge';
import {
  CANDIDATE_RESPONSE_META,
  INTERVIEW_STATUS_META,
  INTERVIEW_TYPE_META,
} from '@/utils/interviewFormat';
import type {
  CandidateInterviewResponse,
  InterviewStatus,
  InterviewType,
} from '@/types/interview';

export function InterviewStatusBadge({ status }: { status: InterviewStatus }) {
  const meta = INTERVIEW_STATUS_META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function InterviewTypeBadge({ type }: { type: InterviewType }) {
  const meta = INTERVIEW_TYPE_META[type];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function CandidateResponseBadge({
  response,
}: {
  response: CandidateInterviewResponse;
}) {
  const meta = CANDIDATE_RESPONSE_META[response];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
