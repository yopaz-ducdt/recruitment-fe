import { http, HttpResponse } from 'msw';
import { authHandlers } from './authHandlers';
import type {
  AdminCompanyResponse,
  CategoryRequest,
  CategoryResponse,
  CategoryTreeNode,
  CompanyJoinRequestResponse,
  CompanyResponse,
  CompanyStatus,
  CompanySummaryResponse,
  CreateCompanyRequest,
  CreateJoinRequestRequest,
  JoinRequestResponse,
  JoinRequestStatus,
  RecruiterProfileResponse,
  SkillRequest,
  SkillResponse,
  UpdateCompanyRequest,
  UpdateRecruiterProfileRequest,
} from '@/types/foundation';
import type {
  CandidatePreferenceResponse,
  CandidateProfileResponse,
  NotificationSettingsResponse,
  UpdateCandidatePreferenceRequest,
  UpdateCandidateProfileRequest,
  UpdateNotificationSettingsRequest,
} from '@/types/candidate';
import type {
  ResumeResponse,
  ResumeUploadResponse,
} from '@/types/resume';
import type { PageResponse } from '@/types/api';

const categories: CategoryTreeNode[] = [
  {
    id: 1,
    name: 'Engineering',
    slug: 'engineering',
    children: [
      { id: 2, name: 'Software Development', slug: 'software-development', children: [] },
      { id: 3, name: 'Data & Analytics', slug: 'data-analytics', children: [] },
    ],
  },
  {
    id: 4,
    name: 'Business',
    slug: 'business',
    children: [
      { id: 5, name: 'Sales', slug: 'sales', children: [] },
      { id: 6, name: 'Marketing', slug: 'marketing', children: [] },
    ],
  },
];

const skills: SkillResponse[] = [
  { id: 1, name: 'React', category: 'Frontend', aliases: [{ id: 1, alias: 'ReactJS' }] },
  { id: 2, name: 'TypeScript', category: 'Frontend', aliases: [{ id: 2, alias: 'TS' }] },
  { id: 3, name: 'Java', category: 'Backend', aliases: [] },
  { id: 4, name: 'SQL', category: 'Data', aliases: [{ id: 3, alias: 'Structured Query Language' }] },
];

const makeCompany = (
  id: number,
  name: string,
  taxCode: string,
  status: CompanyStatus,
  extra: Partial<AdminCompanyResponse> = {},
): AdminCompanyResponse => ({
  id,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  taxCode,
  description: 'Product engineering and digital consulting team.',
  website: 'https://example.com',
  logoUrl: null,
  address: 'Ho Chi Minh City',
  industry: 'Technology',
  sizeRange: '50-199',
  status,
  verifiedAt: status === 'VERIFIED' ? new Date().toISOString() : null,
  reviewNote: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  owner: {
    userId: 9002,
    email: 'recruiter.demo@ddamatch.test',
    fullName: 'Recruiter Demo',
    phone: null,
  },
  memberCount: 1,
  ...extra,
});

const companies: AdminCompanyResponse[] = [
  makeCompany(101, 'Northstar Digital', '0312345678', 'VERIFIED'),
  makeCompany(102, 'Greenfield Labs', '0312345679', 'PENDING'),
  makeCompany(103, 'Brightpath Group', '0312345680', 'PENDING'),
];

let nextId = 500;
let myCompany: CompanyResponse | null = null;
let myRecruiterProfile: RecruiterProfileResponse | null = null;
let candidateProfile: CandidateProfileResponse | null = null;
let candidatePreferences: CandidatePreferenceResponse = {
  desiredTitle: null,
  preferredLocations: null,
  employmentTypes: null,
  salaryMin: null,
  salaryCurrency: 'VND',
  remotePreference: 'ANY',
  updatedAt: null,
};
let notificationSettings: NotificationSettingsResponse = {
  emailEnabled: true,
  inAppEnabled: true,
  jobRecommendationsEnabled: true,
  updatedAt: null,
};
const resumes: ResumeResponse[] = [];
const myJoinRequests: JoinRequestResponse[] = [];
const companyJoinRequests: CompanyJoinRequestResponse[] = [];

const ok = <T>(data: T, message: string, status = 200) =>
  HttpResponse.json(
    { success: true, message, data, timestamp: new Date().toISOString() },
    { status },
  );

const fail = (code: string, message: string, status: number, fields?: Record<string, string>) =>
  HttpResponse.json({ code, message, fields: fields ?? null }, { status });

const page = <T>(items: T[], pageIndex = 0, size = 20): PageResponse<T> => ({
  items,
  page: pageIndex,
  size,
  totalElements: items.length,
  totalPages: Math.max(Math.ceil(items.length / size), 1),
});

const makeSlug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const toSummary = (company: AdminCompanyResponse): CompanySummaryResponse => ({
  id: company.id,
  name: company.name,
  slug: company.slug,
  taxCode: company.taxCode,
  industry: company.industry,
  address: company.address,
  sizeRange: company.sizeRange,
  status: company.status,
  logoUrl: null,
});

export const handlers = [
  ...authHandlers,

  // Categories
  http.get('/api/categories', () => ok(categories, 'Lấy danh mục nghề thành công.')),
  http.post('/api/admin/categories', async ({ request }) => {
    const payload = (await request.json()) as CategoryRequest;
    const created: CategoryResponse = {
      id: nextId++,
      parentId: payload.parentId,
      name: payload.name,
      slug: makeSlug(payload.name),
    };
    const node: CategoryTreeNode = { ...created, children: [] };
    if (payload.parentId === null) {
      categories.push(node);
    } else {
      const parent = categories.find((category) => category.id === payload.parentId);
      parent?.children.push(node);
    }
    return ok(created, 'Tạo danh mục nghề thành công.', 201);
  }),
  http.put('/api/admin/categories/:id', async ({ params, request }) => {
    const payload = (await request.json()) as CategoryRequest;
    const id = Number(params.id);
    for (const root of categories) {
      if (root.id === id) {
        root.name = payload.name;
        root.slug = makeSlug(payload.name);
        return ok(
          { id, parentId: null, name: root.name, slug: root.slug },
          'Cập nhật danh mục nghề thành công.',
        );
      }
      const child = root.children.find((item) => item.id === id);
      if (child) {
        child.name = payload.name;
        child.slug = makeSlug(payload.name);
        return ok(
          { id, parentId: root.id, name: child.name, slug: child.slug },
          'Cập nhật danh mục nghề thành công.',
        );
      }
    }
    return fail('CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục nghề', 404);
  }),
  http.delete('/api/admin/categories/:id', ({ params }) => {
    const id = Number(params.id);
    const rootIndex = categories.findIndex((category) => category.id === id);
    if (rootIndex >= 0) {
      if (categories[rootIndex].children.length > 0) {
        return fail(
          'CATEGORY_HAS_CHILDREN',
          'Không thể xóa danh mục đang có danh mục con',
          409,
        );
      }
      categories.splice(rootIndex, 1);
      return ok(null, 'Xóa danh mục nghề thành công.');
    }
    for (const root of categories) {
      const childIndex = root.children.findIndex((child) => child.id === id);
      if (childIndex >= 0) {
        root.children.splice(childIndex, 1);
        return ok(null, 'Xóa danh mục nghề thành công.');
      }
    }
    return fail('CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục nghề', 404);
  }),

  // Skills
  http.get('/api/skills', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const query = params.get('q')?.trim().toLowerCase() ?? '';
    const limit = Number(params.get('limit') ?? 20);
    const matches = skills
      .filter(
        ({ name, category, aliases }) =>
          !query ||
          name.toLowerCase().includes(query) ||
          (category ?? '').toLowerCase().includes(query) ||
          aliases.some((alias) => alias.alias.toLowerCase().includes(query)),
      )
      .slice(0, limit);
    return ok(matches, 'Tìm kỹ năng thành công.');
  }),
  http.post('/api/admin/skills', async ({ request }) => {
    const payload = (await request.json()) as SkillRequest;
    if (skills.some((skill) => skill.name.toLowerCase() === payload.name.toLowerCase())) {
      return fail('SKILL_ALREADY_EXISTS', 'Kỹ năng này đã tồn tại', 409);
    }
    const skill: SkillResponse = {
      id: nextId++,
      name: payload.name,
      category: payload.category || null,
      aliases: [],
    };
    skills.push(skill);
    return ok(skill, 'Tạo kỹ năng thành công.', 201);
  }),
  http.put('/api/admin/skills/:id', async ({ params, request }) => {
    const payload = (await request.json()) as SkillRequest;
    const skill = skills.find((item) => item.id === Number(params.id));
    if (!skill) return fail('SKILL_NOT_FOUND', 'Không tìm thấy kỹ năng', 404);
    skill.name = payload.name;
    skill.category = payload.category || null;
    return ok(skill, 'Cập nhật kỹ năng thành công.');
  }),
  http.delete('/api/admin/skills/:id', ({ params }) => {
    const index = skills.findIndex((item) => item.id === Number(params.id));
    if (index < 0) return fail('SKILL_NOT_FOUND', 'Không tìm thấy kỹ năng', 404);
    skills.splice(index, 1);
    return ok(null, 'Xóa kỹ năng thành công.');
  }),
  http.post('/api/admin/skills/:id/aliases', async ({ params, request }) => {
    const payload = (await request.json()) as { alias: string };
    const skill = skills.find((item) => item.id === Number(params.id));
    if (!skill) return fail('SKILL_NOT_FOUND', 'Không tìm thấy kỹ năng', 404);
    if (!skill.aliases.some((alias) => alias.alias.toLowerCase() === payload.alias.toLowerCase())) {
      skill.aliases.push({ id: nextId++, alias: payload.alias });
    }
    return ok(skill, 'Thêm bí danh thành công.', 201);
  }),
  http.delete('/api/admin/skills/:id/aliases/:aliasId', ({ params }) => {
    const skill = skills.find((item) => item.id === Number(params.id));
    if (!skill) return fail('SKILL_NOT_FOUND', 'Không tìm thấy kỹ năng', 404);
    skill.aliases = skill.aliases.filter((alias) => alias.id !== Number(params.aliasId));
    return ok(null, 'Xóa bí danh thành công.');
  }),

  // Candidate profile
  http.get('/api/candidate/profile', () =>
    candidateProfile
      ? ok(candidateProfile, 'Lấy hồ sơ ứng viên thành công.')
      : fail('CANDIDATE_PROFILE_NOT_FOUND', 'Bạn chưa tạo hồ sơ ứng viên.', 404),
  ),
  http.put('/api/candidate/profile', async ({ request }) => {
    const payload = (await request.json()) as UpdateCandidateProfileRequest;
    const now = new Date().toISOString();
    candidateProfile = {
      userId: 9001,
      email: 'candidate.demo@ddamatch.test',
      fullName: payload.fullName,
      headline: payload.headline || null,
      phone: payload.phone || null,
      address: payload.address || null,
      avatarUrl: candidateProfile?.avatarUrl ?? null,
      discoverable: payload.discoverable ?? false,
      createdAt: candidateProfile?.createdAt ?? now,
      updatedAt: now,
    };
    return ok(candidateProfile, 'Lưu hồ sơ ứng viên thành công.');
  }),
  http.put('/api/candidate/profile/avatar', async ({ request }) => {
    if (!candidateProfile) {
      return fail('CANDIDATE_PROFILE_NOT_FOUND', 'Bạn chưa tạo hồ sơ ứng viên.', 404);
    }
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return fail('INVALID_IMAGE_FILE', 'Vui lòng chọn ảnh để tải lên.', 400);
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      return fail('INVALID_IMAGE_FILE', 'Chỉ chấp nhận ảnh PNG, JPG hoặc WebP.', 400);
    }
    if (file.size > 2 * 1024 * 1024) {
      return fail('FILE_TOO_LARGE', 'Ảnh không được vượt quá 2 MB.', 400);
    }
    candidateProfile = {
      ...candidateProfile,
      avatarUrl: URL.createObjectURL(file),
      updatedAt: new Date().toISOString(),
    };
    return ok(candidateProfile, 'Cập nhật ảnh đại diện thành công.');
  }),

  // Candidate preferences
  http.get('/api/candidate/preferences', () =>
    ok(candidatePreferences, 'Lấy nguyện vọng việc làm thành công.'),
  ),
  http.put('/api/candidate/preferences', async ({ request }) => {
    const payload = (await request.json()) as UpdateCandidatePreferenceRequest;
    candidatePreferences = {
      desiredTitle: payload.desiredTitle || null,
      preferredLocations: payload.preferredLocations.length ? payload.preferredLocations : null,
      employmentTypes: payload.employmentTypes.length ? payload.employmentTypes : null,
      salaryMin: payload.salaryMin,
      salaryCurrency: payload.salaryCurrency || 'VND',
      remotePreference: payload.remotePreference || 'ANY',
      updatedAt: new Date().toISOString(),
    };
    return ok(candidatePreferences, 'Lưu nguyện vọng việc làm thành công.');
  }),

  // Notification settings
  http.get('/api/me/notification-settings', () =>
    ok(notificationSettings, 'Lấy cài đặt thông báo thành công.'),
  ),
  http.put('/api/me/notification-settings', async ({ request }) => {
    const payload = (await request.json()) as UpdateNotificationSettingsRequest;
    notificationSettings = { ...payload, updatedAt: new Date().toISOString() };
    return ok(notificationSettings, 'Lưu cài đặt thông báo thành công.');
  }),

  // Resumes
  http.get('/api/candidate/resumes', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const pageIndex = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 20);
    const ordered = [...resumes].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault),
    );
    return ok(page(ordered, pageIndex, size), 'Lấy danh sách CV thành công.');
  }),
  http.post('/api/candidate/resumes', async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return fail('INVALID_RESUME_FILE', 'Vui lòng chọn file CV để tải lên.', 400);
    }
    if (resumes.length >= 10) {
      return fail(
        'RESUME_LIMIT_REACHED',
        'Bạn chỉ được lưu tối đa 10 CV. Hãy xóa bớt CV cũ trước khi tải CV mới.',
        409,
      );
    }
    const resume: ResumeResponse = {
      id: nextId++,
      originalFilename: file.name,
      contentType: file.type || 'application/pdf',
      sizeBytes: file.size,
      isDefault: resumes.length === 0,
      parseStatus: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    resumes.unshift(resume);
    const result: ResumeUploadResponse = { resume, duplicateOf: null };
    return ok(result, 'Tải CV lên thành công.', 201);
  }),
  http.get('/api/candidate/resumes/:id/file', ({ params }) => {
    const resume = resumes.find((item) => item.id === Number(params.id));
    if (!resume) return fail('RESUME_NOT_FOUND', 'Không tìm thấy CV.', 404);
    return ok(
      {
        url: `https://example.com/mock/${encodeURIComponent(resume.originalFilename)}`,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      },
      'Lấy đường dẫn xem CV thành công.',
    );
  }),
  http.patch('/api/candidate/resumes/:id/default', ({ params }) => {
    const resume = resumes.find((item) => item.id === Number(params.id));
    if (!resume) return fail('RESUME_NOT_FOUND', 'Không tìm thấy CV.', 404);
    resumes.forEach((item) => {
      item.isDefault = item.id === resume.id;
    });
    return ok(resume, 'Đặt CV mặc định thành công.');
  }),
  http.delete('/api/candidate/resumes/:id', ({ params }) => {
    const index = resumes.findIndex((item) => item.id === Number(params.id));
    if (index < 0) return fail('RESUME_NOT_FOUND', 'Không tìm thấy CV.', 404);
    const wasDefault = resumes[index].isDefault;
    resumes.splice(index, 1);
    if (wasDefault && resumes.length > 0) {
      resumes[0].isDefault = true;
    }
    return ok(null, 'Xóa CV thành công.');
  }),

  // Recruiter company
  http.get('/api/companies/me', () =>
    myCompany
      ? ok(myCompany, 'Lấy thông tin công ty thành công.')
      : fail('COMPANY_NOT_FOUND', 'Bạn chưa thuộc công ty nào', 404),
  ),
  http.post('/api/companies', async ({ request }) => {
    const payload = (await request.json()) as CreateCompanyRequest;
    if (myRecruiterProfile) {
      return fail('ALREADY_IN_COMPANY', 'Bạn đã thuộc một công ty nên không thể tạo công ty mới', 409);
    }
    if (companies.some((company) => company.taxCode === payload.taxCode)) {
      return fail('TAX_CODE_ALREADY_EXISTS', 'Mã số thuế đã được một công ty khác đăng ký', 409);
    }
    const now = new Date().toISOString();
    myCompany = {
      id: nextId++,
      name: payload.name,
      slug: makeSlug(payload.name),
      taxCode: payload.taxCode,
      description: payload.description || null,
      website: payload.website || null,
      logoUrl: null,
      address: payload.address || null,
      industry: payload.industry || null,
      sizeRange: payload.sizeRange || null,
      status: 'PENDING',
      verifiedAt: null,
      reviewNote: null,
      createdAt: now,
      myRole: 'OWNER',
    };
    companies.unshift(
      makeCompany(myCompany.id, myCompany.name, myCompany.taxCode, 'PENDING', {
        owner: {
          userId: 9002,
          email: 'recruiter.demo@ddamatch.test',
          fullName: payload.fullName,
          phone: payload.phone || null,
        },
      }),
    );
    myRecruiterProfile = {
      userId: 9002,
      email: 'recruiter.demo@ddamatch.test',
      fullName: payload.fullName,
      jobTitle: payload.jobTitle || null,
      phone: payload.phone || null,
      membershipRole: 'OWNER',
      joinedAt: now,
      company: toSummary(companies[0]),
    };
    return ok(myCompany, 'Đăng ký công ty thành công. Công ty đang chờ quản trị viên duyệt.', 201);
  }),
  http.put('/api/companies/me', async ({ request }) => {
    if (!myCompany) return fail('COMPANY_NOT_FOUND', 'Bạn chưa thuộc công ty nào', 404);
    const payload = (await request.json()) as UpdateCompanyRequest;
    const nameOrTaxChanged =
      payload.name !== myCompany.name || payload.taxCode !== myCompany.taxCode;
    myCompany = {
      ...myCompany,
      name: payload.name,
      slug: makeSlug(payload.name),
      taxCode: payload.taxCode,
      description: payload.description || null,
      website: payload.website || null,
      industry: payload.industry || null,
      sizeRange: payload.sizeRange || null,
      address: payload.address || null,
      status:
        myCompany.status === 'REJECTED' || (myCompany.status === 'VERIFIED' && nameOrTaxChanged)
          ? 'PENDING'
          : myCompany.status,
    };
    return ok(myCompany, 'Cập nhật thông tin công ty thành công.');
  }),
  http.put('/api/companies/me/logo', async ({ request }) => {
    if (!myCompany) return fail('COMPANY_NOT_FOUND', 'Bạn chưa thuộc công ty nào', 404);
    if (myRecruiterProfile?.membershipRole === 'MEMBER') {
      return fail(
        'COMPANY_PERMISSION_DENIED',
        'Chỉ chủ sở hữu hoặc quản trị viên của công ty mới được đổi logo',
        403,
      );
    }
    if (myCompany.status === 'SUSPENDED') {
      return fail(
        'COMPANY_SUSPENDED',
        'Công ty đang bị tạm ngưng nên không thể đổi logo',
        409,
      );
    }
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return fail('INVALID_IMAGE_FILE', 'Vui lòng chọn ảnh để tải lên.', 400);
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      return fail('INVALID_IMAGE_FILE', 'Chỉ chấp nhận ảnh PNG, JPG hoặc WebP.', 400);
    }
    if (file.size > 2 * 1024 * 1024) {
      return fail('FILE_TOO_LARGE', 'Ảnh không được vượt quá 2 MB.', 400);
    }
    const logoUrl = URL.createObjectURL(file);
    myCompany = { ...myCompany, logoUrl };
    const adminCompany = companies.find((item) => item.id === myCompany!.id);
    if (adminCompany) adminCompany.logoUrl = logoUrl;
    if (myRecruiterProfile) {
      myRecruiterProfile = {
        ...myRecruiterProfile,
        company: { ...myRecruiterProfile.company, logoUrl },
      };
    }
    return ok(myCompany, 'Cập nhật logo công ty thành công.');
  }),

  // Recruiter profile
  http.get('/api/recruiter/profile', () =>
    myRecruiterProfile
      ? ok(myRecruiterProfile, 'Lấy hồ sơ nhà tuyển dụng thành công.')
      : fail(
          'RECRUITER_PROFILE_NOT_FOUND',
          'Bạn chưa thuộc công ty nào. Hãy đăng ký công ty hoặc gửi yêu cầu gia nhập.',
          404,
        ),
  ),
  http.put('/api/recruiter/profile', async ({ request }) => {
    if (!myRecruiterProfile) {
      return fail('RECRUITER_PROFILE_NOT_FOUND', 'Bạn chưa thuộc công ty nào.', 404);
    }
    const payload = (await request.json()) as UpdateRecruiterProfileRequest;
    myRecruiterProfile = {
      ...myRecruiterProfile,
      fullName: payload.fullName,
      jobTitle: payload.jobTitle || null,
      phone: payload.phone || null,
    };
    return ok(myRecruiterProfile, 'Cập nhật hồ sơ nhà tuyển dụng thành công.');
  }),

  // Recruiter join requests
  http.get('/api/recruiter/companies', ({ request }) => {
    const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
    if (query.length < 2) {
      return fail('INVALID_SEARCH_QUERY', 'Vui lòng nhập ít nhất 2 ký tự để tìm công ty', 400);
    }
    const text = query.toLowerCase();
    const matches = companies
      .filter(
        (company) =>
          company.status === 'VERIFIED' &&
          (company.name.toLowerCase().includes(text) || company.taxCode.includes(text)),
      )
      .map(toSummary);
    return ok(matches, 'Tìm công ty thành công.');
  }),
  http.post('/api/recruiter/join-requests', async ({ request }) => {
    const payload = (await request.json()) as CreateJoinRequestRequest;
    if (myRecruiterProfile) {
      return fail('ALREADY_IN_COMPANY', 'Bạn đã thuộc một công ty nên không thể gửi yêu cầu gia nhập', 409);
    }
    const company = companies.find((item) => item.id === payload.companyId);
    if (!company) return fail('COMPANY_NOT_FOUND', 'Không tìm thấy công ty', 404);
    if (company.status !== 'VERIFIED') {
      return fail(
        'COMPANY_NOT_ACCEPTING_REQUESTS',
        'Công ty chưa được duyệt hoặc đang tạm ngưng nên chưa nhận yêu cầu gia nhập',
        409,
      );
    }
    if (myJoinRequests.some((item) => item.status === 'PENDING')) {
      return fail(
        'JOIN_REQUEST_ALREADY_PENDING',
        'Bạn đang có một yêu cầu gia nhập chờ duyệt. Hãy huỷ yêu cầu đó trước khi gửi yêu cầu mới',
        409,
      );
    }
    const created: JoinRequestResponse = {
      id: nextId++,
      company: toSummary(company),
      fullName: payload.fullName,
      jobTitle: payload.jobTitle || null,
      phone: payload.phone || null,
      message: payload.message || null,
      status: 'PENDING',
      reviewNote: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };
    myJoinRequests.unshift(created);
    return ok(created, 'Gửi yêu cầu gia nhập công ty thành công. Đang chờ quản trị viên công ty duyệt.', 201);
  }),
  http.get('/api/recruiter/join-requests', () =>
    ok(myJoinRequests, 'Lấy danh sách yêu cầu gia nhập thành công.'),
  ),
  http.post('/api/recruiter/join-requests/:id/cancel', ({ params }) => {
    const request = myJoinRequests.find((item) => item.id === Number(params.id));
    if (!request) return fail('JOIN_REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu gia nhập', 404);
    if (request.status !== 'PENDING') {
      return fail(
        'JOIN_REQUEST_NOT_PENDING',
        'Yêu cầu gia nhập này không còn ở trạng thái chờ duyệt',
        409,
      );
    }
    request.status = 'CANCELLED';
    return ok(request, 'Huỷ yêu cầu gia nhập thành công.');
  }),

  // Company-side join requests
  http.get('/api/companies/me/join-requests', ({ request }) => {
    const status = new URL(request.url).searchParams.get('status') as JoinRequestStatus | null;
    const matches = status
      ? companyJoinRequests.filter((item) => item.status === status)
      : companyJoinRequests;
    return ok(page(matches), 'Lấy danh sách yêu cầu gia nhập thành công.');
  }),
  http.post('/api/companies/me/join-requests/:id/approve', ({ params }) => {
    const request = companyJoinRequests.find((item) => item.id === Number(params.id));
    if (!request) return fail('JOIN_REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu gia nhập', 404);
    request.status = 'APPROVED';
    request.reviewedAt = new Date().toISOString();
    request.reviewedBy = { userId: 9002, fullName: 'Recruiter Demo' };
    return ok(request, 'Đã chấp nhận yêu cầu gia nhập.');
  }),
  http.post('/api/companies/me/join-requests/:id/reject', async ({ params, request }) => {
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    const joinRequest = companyJoinRequests.find((item) => item.id === Number(params.id));
    if (!joinRequest) return fail('JOIN_REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu gia nhập', 404);
    joinRequest.status = 'REJECTED';
    joinRequest.reviewNote = body.reason || null;
    joinRequest.reviewedAt = new Date().toISOString();
    joinRequest.reviewedBy = { userId: 9002, fullName: 'Recruiter Demo' };
    return ok(joinRequest, 'Đã từ chối yêu cầu gia nhập.');
  }),

  // Admin companies
  http.get('/api/admin/companies', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const status = params.get('status') as CompanyStatus | null;
    const query = params.get('q')?.trim().toLowerCase() ?? '';
    const pageIndex = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 20);
    const matches = companies.filter(
      (company) =>
        (!status || company.status === status) &&
        (!query ||
          company.name.toLowerCase().includes(query) ||
          company.taxCode.includes(query)),
    );
    return ok(page(matches, pageIndex, size), 'Lấy danh sách công ty thành công.');
  }),
  http.get('/api/admin/companies/:id', ({ params }) => {
    const company = companies.find((item) => item.id === Number(params.id));
    return company
      ? ok(company, 'Lấy thông tin công ty thành công.')
      : fail('COMPANY_NOT_FOUND', 'Không tìm thấy công ty', 404);
  }),
  http.patch('/api/admin/companies/:id/status', async ({ params, request }) => {
    const { status, reason } = (await request.json()) as {
      status: CompanyStatus;
      reason?: string;
    };
    const company = companies.find((item) => item.id === Number(params.id));
    if (!company) return fail('COMPANY_NOT_FOUND', 'Không tìm thấy công ty', 404);
    if ((status === 'REJECTED' || status === 'SUSPENDED') && !reason?.trim()) {
      return fail('REVIEW_REASON_REQUIRED', 'Vui lòng nhập lý do', 400);
    }
    company.status = status;
    company.reviewNote = reason?.trim() || null;
    company.verifiedAt = status === 'VERIFIED' ? new Date().toISOString() : null;
    if (myCompany?.id === company.id) {
      myCompany = {
        ...myCompany,
        status,
        reviewNote: company.reviewNote,
        verifiedAt: company.verifiedAt,
      };
    }
    return ok(company, 'Cập nhật trạng thái công ty thành công.');
  }),
];

/** Seeds the company-side queue with one pending request so the review screen is not empty. */
companyJoinRequests.push({
  id: 701,
  requester: {
    userId: 9500,
    email: 'new.recruiter@example.com',
    fullName: 'Nguyen Van A',
    jobTitle: 'Talent Acquisition',
    phone: '0901234567',
  },
  message: 'Em muốn gia nhập công ty để phối hợp tuyển dụng.',
  status: 'PENDING',
  reviewNote: null,
  reviewedBy: null,
  createdAt: new Date().toISOString(),
  reviewedAt: null,
});
