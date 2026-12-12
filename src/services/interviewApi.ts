import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  CandidateInterviewResponse,
  InterviewQuery,
  InterviewResponse,
  InterviewScope,
  RespondInterviewRequest,
  ScheduleInterviewInput,
  UpdateInterviewRequest,
} from '@/types/interview';

export const interviewKeys = {
  all: ['interviews'] as const,
  recruiterList: (scope: InterviewScope, page: number, size: number) =>
    [...interviewKeys.all, 'recruiter', scope, page, size] as const,
  application: (applicationId: number) =>
    [...interviewKeys.all, 'application', applicationId] as const,
  mine: (scope: InterviewScope, page: number, size: number) =>
    [...interviewKeys.all, 'mine', scope, page, size] as const,
};

// The backend interview module does not exist yet. Keep this flag on until its
// endpoints ship, then flip it off without touching the screens.
const USE_FAKE_DATA = true;

const STORAGE_KEY = 'recruitment_mock_interviews_v1';
const MOCK_CANDIDATE_ID = 9001;
const MOCK_RECRUITER_ID = 9002;

const daysFromNow = (days: number, hour: number, minute = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const seedInterviews = (): InterviewResponse[] => {
  const createdAt = new Date(Date.now() - 6 * 86_400_000).toISOString();
  return [
    {
      id: 1,
      applicationId: 501,
      jobId: 11,
      jobTitle: 'Frontend Engineer (React)',
      companyName: 'Northstar Digital',
      candidateId: MOCK_CANDIDATE_ID,
      candidateName: 'Nguyễn Minh Anh',
      candidateEmail: 'candidate.demo@ddamatch.test',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 1,
      title: 'Phỏng vấn kỹ thuật vòng 1',
      interviewType: 'ONLINE',
      scheduledAt: daysFromNow(2, 9, 30),
      durationMinutes: 45,
      locationOrUrl: 'https://meet.google.com/dda-match-v1',
      status: 'SCHEDULED',
      note: 'Chuẩn bị 2 dự án tiêu biểu và sẵn sàng chia sẻ về React, TypeScript.',
      feedback: null,
      candidateResponse: 'PENDING',
      respondedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 2,
      applicationId: 501,
      jobId: 11,
      jobTitle: 'Frontend Engineer (React)',
      companyName: 'Northstar Digital',
      candidateId: MOCK_CANDIDATE_ID,
      candidateName: 'Nguyễn Minh Anh',
      candidateEmail: 'candidate.demo@ddamatch.test',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 2,
      title: 'Trao đổi với Engineering Manager',
      interviewType: 'OFFLINE',
      scheduledAt: daysFromNow(5, 14, 0),
      durationMinutes: 60,
      locationOrUrl: 'Phòng họp tầng 5, Northstar Digital, Quận 1, TP. Hồ Chí Minh',
      status: 'SCHEDULED',
      note: 'Mang theo CMND/CCCD để làm thủ tục tại quầy lễ tân.',
      feedback: null,
      candidateResponse: 'CONFIRMED',
      respondedAt: new Date(Date.now() - 86_400_000).toISOString(),
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 3,
      applicationId: 502,
      jobId: 12,
      jobTitle: 'Backend Engineer (Java)',
      companyName: 'Northstar Digital',
      candidateId: MOCK_CANDIDATE_ID,
      candidateName: 'Nguyễn Minh Anh',
      candidateEmail: 'candidate.demo@ddamatch.test',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 1,
      title: 'Phỏng vấn chuyên môn Backend',
      interviewType: 'ONLINE',
      scheduledAt: daysFromNow(-6, 10, 0),
      durationMinutes: 60,
      locationOrUrl: 'https://meet.google.com/dda-match-backend',
      status: 'COMPLETED',
      note: null,
      feedback: 'Kiến thức Java và Spring Boot vững, giao tiếp tốt. Đề xuất chuyển vòng tiếp theo.',
      candidateResponse: 'CONFIRMED',
      respondedAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
      createdAt,
      updatedAt: new Date(Date.now() - 6 * 86_400_000).toISOString(),
    },
    {
      id: 4,
      applicationId: 503,
      jobId: 13,
      jobTitle: 'Data Analyst',
      companyName: 'Greenfield Labs',
      candidateId: 9004,
      candidateName: 'Trần Quốc Bảo',
      candidateEmail: 'bao.tran@example.com',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 1,
      title: 'Phỏng vấn phân tích dữ liệu',
      interviewType: 'ONLINE',
      scheduledAt: daysFromNow(3, 15, 30),
      durationMinutes: 45,
      locationOrUrl: 'https://zoom.us/j/9876543210',
      status: 'RESCHEDULED',
      note: 'Đổi lịch theo đề nghị của ứng viên.',
      feedback: null,
      candidateResponse: 'PENDING',
      respondedAt: null,
      createdAt,
      updatedAt: new Date(Date.now() - 43_200_000).toISOString(),
    },
    {
      id: 5,
      applicationId: 504,
      jobId: 14,
      jobTitle: 'Product Designer',
      companyName: 'Brightpath Group',
      candidateId: 9005,
      candidateName: 'Lê Thu Hà',
      candidateEmail: 'ha.le@example.com',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 2,
      title: 'Phỏng vấn portfolio và tư duy sản phẩm',
      interviewType: 'OFFLINE',
      scheduledAt: daysFromNow(1, 9, 0),
      durationMinutes: 90,
      locationOrUrl: 'Brightpath Group, Tòa nhà Bitexco, Quận 1, TP. Hồ Chí Minh',
      status: 'SCHEDULED',
      note: 'Ứng viên sẽ trình bày 2 case study trong 30 phút.',
      feedback: null,
      candidateResponse: 'CONFIRMED',
      respondedAt: new Date(Date.now() - 172_800_000).toISOString(),
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 6,
      applicationId: 502,
      jobId: 12,
      jobTitle: 'Backend Engineer (Java)',
      companyName: 'Northstar Digital',
      candidateId: MOCK_CANDIDATE_ID,
      candidateName: 'Nguyễn Minh Anh',
      candidateEmail: 'candidate.demo@ddamatch.test',
      recruiterId: MOCK_RECRUITER_ID,
      recruiterName: 'Recruiter Demo',
      roundNumber: 2,
      title: 'Phỏng vấn với Tech Lead',
      interviewType: 'ONLINE',
      scheduledAt: daysFromNow(-2, 16, 0),
      durationMinutes: 45,
      locationOrUrl: 'https://meet.google.com/dda-match-lead',
      status: 'CANCELLED',
      note: 'Nhà tuyển dụng đã hủy do thay đổi kế hoạch tuyển dụng.',
      feedback: null,
      candidateResponse: 'PENDING',
      respondedAt: null,
      createdAt,
      updatedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    },
  ];
};

const writeFakeInterviews = (interviews: InterviewResponse[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(interviews));
  } catch {
    // Storage can be unavailable in private browsing; the in-memory list still works.
  }
};

const readFakeInterviews = (): InterviewResponse[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InterviewResponse[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore a corrupted mock store and reseed it below.
  }
  const seeded = seedInterviews();
  writeFakeInterviews(seeded);
  return seeded;
};

const pageOf = <T>(items: T[], page: number, size: number): PageResponse<T> => ({
  items: items.slice(page * size, page * size + size),
  page,
  size,
  totalElements: items.length,
  totalPages: Math.max(Math.ceil(items.length / size), 1),
});

const matchesScope = (
  interview: InterviewResponse,
  scope: InterviewScope,
): boolean => {
  if (scope === 'ALL') return true;
  const upcoming =
    (interview.status === 'SCHEDULED' || interview.status === 'RESCHEDULED') &&
    new Date(interview.scheduledAt).getTime() > Date.now();
  return scope === 'UPCOMING' ? upcoming : !upcoming;
};

const sortForScope = (
  interviews: InterviewResponse[],
  scope: InterviewScope,
): InterviewResponse[] =>
  [...interviews].sort((a, b) => {
    const diff =
      new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    return scope === 'UPCOMING' ? diff : -diff;
  });

const createFakeInterview = ({
  application,
  ...payload
}: ScheduleInterviewInput): InterviewResponse => {
  const interviews = readFakeInterviews();
  const now = new Date().toISOString();
  const created: InterviewResponse = {
    id: Math.max(0, ...interviews.map((item) => item.id)) + 1,
    applicationId: application.applicationId,
    jobId: application.jobId,
    jobTitle: application.jobTitle,
    companyName: application.companyName || 'Doanh nghiệp',
    candidateId: application.candidateId,
    candidateName: application.candidateName,
    candidateEmail: application.candidateEmail,
    recruiterId: MOCK_RECRUITER_ID,
    recruiterName: 'Recruiter Demo',
    ...payload,
    status: 'SCHEDULED',
    feedback: null,
    candidateResponse: 'PENDING',
    respondedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  interviews.push(created);
  writeFakeInterviews(interviews);
  return created;
};

const updateFakeInterview = (
  id: number,
  payload: UpdateInterviewRequest,
): InterviewResponse => {
  const interviews = readFakeInterviews();
  const index = interviews.findIndex((item) => item.id === id);
  if (index < 0) throw new Error('Không tìm thấy buổi phỏng vấn.');

  const current = interviews[index];
  const scheduledAt = payload.scheduledAt ?? current.scheduledAt;
  const scheduleChanged =
    Math.abs(
      new Date(scheduledAt).getTime() - new Date(current.scheduledAt).getTime(),
    ) >= 60_000;
  const active = current.status === 'SCHEDULED' || current.status === 'RESCHEDULED';
  const status =
    payload.status ?? (scheduleChanged && active ? 'RESCHEDULED' : current.status);
  const resetResponse =
    scheduleChanged && status !== 'CANCELLED' && status !== 'COMPLETED';

  const next: InterviewResponse = {
    ...current,
    roundNumber: payload.roundNumber ?? current.roundNumber,
    title: payload.title ?? current.title,
    interviewType: payload.interviewType ?? current.interviewType,
    scheduledAt,
    durationMinutes: payload.durationMinutes ?? current.durationMinutes,
    locationOrUrl: payload.locationOrUrl ?? current.locationOrUrl,
    note: payload.note === undefined ? current.note : payload.note,
    status,
    feedback: payload.feedback === undefined ? current.feedback : payload.feedback,
    candidateResponse: resetResponse ? 'PENDING' : current.candidateResponse,
    respondedAt: resetResponse ? null : current.respondedAt,
    updatedAt: new Date().toISOString(),
  };

  interviews[index] = next;
  writeFakeInterviews(interviews);
  return next;
};

const respondFakeInterview = (
  id: number,
  response: Exclude<CandidateInterviewResponse, 'PENDING'>,
): InterviewResponse => {
  const interviews = readFakeInterviews();
  const index = interviews.findIndex((item) => item.id === id);
  if (index < 0) throw new Error('Không tìm thấy buổi phỏng vấn.');

  const next: InterviewResponse = {
    ...interviews[index],
    candidateResponse: response,
    respondedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  interviews[index] = next;
  writeFakeInterviews(interviews);
  return next;
};

export const interviewApi = {
  /** GET /api/recruiter/interviews?scope&page&size — backend contract pending. */
  listRecruiter: async (query: InterviewQuery): Promise<PageResponse<InterviewResponse>> => {
    if (!USE_FAKE_DATA) {
      return unwrap(
        await apiClient.get('/recruiter/interviews', { params: query }),
      );
    }
    const matches = sortForScope(
      readFakeInterviews().filter((item) => matchesScope(item, query.scope)),
      query.scope,
    );
    return pageOf(matches, query.page, query.size);
  },

  /** GET /api/recruiter/applications/{applicationId}/interviews — backend contract pending. */
  listForApplication: async (applicationId: number): Promise<InterviewResponse[]> => {
    if (!USE_FAKE_DATA) {
      return unwrap(
        await apiClient.get(`/recruiter/applications/${applicationId}/interviews`),
      );
    }
    return readFakeInterviews()
      .filter((item) => item.applicationId === applicationId)
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
      );
  },

  /** POST /api/recruiter/applications/{applicationId}/interviews — backend contract pending. */
  schedule: async (input: ScheduleInterviewInput): Promise<InterviewResponse> => {
    if (!USE_FAKE_DATA) {
      const { application, ...payload } = input;
      return unwrap(
        await apiClient.post(
          `/recruiter/applications/${application.applicationId}/interviews`,
          payload,
        ),
      );
    }
    return createFakeInterview(input);
  },

  /** PATCH /api/recruiter/interviews/{id} — reschedule, complete or edit. */
  update: async (
    id: number,
    payload: UpdateInterviewRequest,
  ): Promise<InterviewResponse> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.patch(`/recruiter/interviews/${id}`, payload));
    }
    return updateFakeInterview(id, payload);
  },

  /** PATCH /api/recruiter/interviews/{id} with status CANCELLED. */
  cancel: async (id: number): Promise<InterviewResponse> => {
    if (!USE_FAKE_DATA) {
      return unwrap(
        await apiClient.patch(`/recruiter/interviews/${id}`, {
          status: 'CANCELLED',
        }),
      );
    }
    return updateFakeInterview(id, { status: 'CANCELLED' });
  },

  /** PATCH /api/recruiter/interviews/{id} with status COMPLETED and feedback. */
  complete: async (id: number, feedback: string | null): Promise<InterviewResponse> => {
    if (!USE_FAKE_DATA) {
      return unwrap(
        await apiClient.patch(`/recruiter/interviews/${id}`, {
          status: 'COMPLETED',
          feedback,
        }),
      );
    }
    return updateFakeInterview(id, { status: 'COMPLETED', feedback });
  },

  /** GET /api/candidate/interviews?scope&page&size — backend contract pending. */
  listMine: async (query: InterviewQuery): Promise<PageResponse<InterviewResponse>> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.get('/candidate/interviews', { params: query }));
    }
    const matches = sortForScope(
      readFakeInterviews().filter(
        (item) => item.candidateId === MOCK_CANDIDATE_ID && matchesScope(item, query.scope),
      ),
      query.scope,
    );
    return pageOf(matches, query.page, query.size);
  },

  /** PATCH /api/candidate/interviews/{id}/response — backend contract pending. */
  respond: async (
    id: number,
    request: RespondInterviewRequest,
  ): Promise<InterviewResponse> => {
    if (!USE_FAKE_DATA) {
      return unwrap(
        await apiClient.patch(`/candidate/interviews/${id}/response`, request),
      );
    }
    return respondFakeInterview(id, request.response);
  },
};
