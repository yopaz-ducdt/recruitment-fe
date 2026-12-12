export type InterviewType = 'ONLINE' | 'OFFLINE';

export type InterviewStatus = 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';

export type CandidateInterviewResponse = 'PENDING' | 'CONFIRMED' | 'DECLINED';

export type InterviewScope = 'UPCOMING' | 'PAST' | 'ALL';

export interface InterviewResponse {
  id: number;
  applicationId: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  candidateId: number;
  candidateName: string | null;
  candidateEmail: string;
  recruiterId: number;
  recruiterName: string | null;
  roundNumber: number;
  title: string;
  interviewType: InterviewType;
  scheduledAt: string;
  durationMinutes: number;
  locationOrUrl: string | null;
  status: InterviewStatus;
  note: string | null;
  feedback: string | null;
  candidateResponse: CandidateInterviewResponse;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewApplicationRef {
  applicationId: number;
  candidateId: number;
  candidateName: string | null;
  candidateEmail: string;
  jobId: number;
  jobTitle: string;
  companyName: string;
}

export interface CreateInterviewRequest {
  roundNumber: number;
  title: string;
  interviewType: InterviewType;
  scheduledAt: string;
  durationMinutes: number;
  locationOrUrl: string;
  note: string | null;
}

export interface ScheduleInterviewInput extends CreateInterviewRequest {
  application: InterviewApplicationRef;
}

export interface UpdateInterviewRequest {
  roundNumber?: number;
  title?: string;
  interviewType?: InterviewType;
  scheduledAt?: string;
  durationMinutes?: number;
  locationOrUrl?: string;
  note?: string | null;
  status?: InterviewStatus;
  feedback?: string | null;
}

export interface RespondInterviewRequest {
  response: Exclude<CandidateInterviewResponse, 'PENDING'>;
}

export interface InterviewQuery {
  scope: InterviewScope;
  page: number;
  size: number;
}
