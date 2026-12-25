import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  AdminCompanyQuery,
  AdminCompanyResponse,
  CategoryRequest,
  CategoryResponse,
  CategoryTreeNode,
  CompanyJoinRequestResponse,
  CompanyMemberResponse,
  CompanyResponse,
  CompanySummaryResponse,
  CreateCompanyRequest,
  CreateJoinRequestRequest,
  JoinRequestResponse,
  JoinRequestStatus,
  RejectJoinRequestRequest,
  SkillAliasRequest,
  SkillRequest,
  SkillResponse,
  UpdateCompanyRequest,
  UpdateCompanyStatusRequest,
  UpdateMemberRoleRequest,
  UpdateRecruiterProfileRequest,
  RecruiterProfileResponse,
} from '@/types/foundation';

export const foundationKeys = {
  all: ['foundation'] as const,
  categories: () => [...foundationKeys.all, 'categories'] as const,
  skills: () => [...foundationKeys.all, 'skills'] as const,
  skillSearch: (query: string) => [...foundationKeys.skills(), query] as const,
  company: () => [...foundationKeys.all, 'company'] as const,
  recruiterProfile: () => [...foundationKeys.all, 'recruiter-profile'] as const,
  recruiterCompanies: (query: string) => [...foundationKeys.all, 'recruiter-companies', query] as const,
  myJoinRequests: () => [...foundationKeys.all, 'my-join-requests'] as const,
  companyJoinRequests: (status: JoinRequestStatus | 'ALL') =>
    [...foundationKeys.all, 'company-join-requests', status] as const,
  companyMembers: () => [...foundationKeys.all, 'company-members'] as const,
  adminCompanies: (query: AdminCompanyQuery) =>
    [...foundationKeys.all, 'admin-companies', query] as const,
  adminCompany: (id: number) => [...foundationKeys.all, 'admin-company', id] as const,
};

export const foundationApi = {
  getCategories: async (): Promise<CategoryTreeNode[]> =>
    unwrap(await apiClient.get('/categories')),

  createCategory: async (payload: CategoryRequest): Promise<CategoryResponse> =>
    unwrap(await apiClient.post('/admin/categories', payload)),

  updateCategory: async (id: number, payload: CategoryRequest): Promise<CategoryResponse> =>
    unwrap(await apiClient.put(`/admin/categories/${id}`, payload)),

  deleteCategory: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/categories/${id}`);
  },

  getSkills: async (query: string, limit = 20): Promise<SkillResponse[]> =>
    unwrap(await apiClient.get('/skills', { params: { q: query, limit } })),

  createSkill: async (payload: SkillRequest): Promise<SkillResponse> =>
    unwrap(await apiClient.post('/admin/skills', payload)),

  updateSkill: async (id: number, payload: SkillRequest): Promise<SkillResponse> =>
    unwrap(await apiClient.put(`/admin/skills/${id}`, payload)),

  deleteSkill: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/skills/${id}`);
  },

  addSkillAlias: async (id: number, payload: SkillAliasRequest): Promise<SkillResponse> =>
    unwrap(await apiClient.post(`/admin/skills/${id}/aliases`, payload)),

  deleteSkillAlias: async (id: number, aliasId: number): Promise<void> => {
    await apiClient.delete(`/admin/skills/${id}/aliases/${aliasId}`);
  },

  getMyCompany: async (): Promise<CompanyResponse> =>
    unwrap(await apiClient.get('/companies/me')),

  createCompany: async (payload: CreateCompanyRequest): Promise<CompanyResponse> =>
    unwrap(await apiClient.post('/companies', payload)),

  updateMyCompany: async (payload: UpdateCompanyRequest): Promise<CompanyResponse> =>
    unwrap(await apiClient.put('/companies/me', payload)),

  uploadMyCompanyLogo: async (file: File): Promise<CompanyResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    return unwrap(await apiClient.put('/companies/me/logo', formData));
  },

  getRecruiterProfile: async (): Promise<RecruiterProfileResponse> =>
    unwrap(await apiClient.get('/recruiter/profile')),

  updateRecruiterProfile: async (
    payload: UpdateRecruiterProfileRequest,
  ): Promise<RecruiterProfileResponse> =>
    unwrap(await apiClient.put('/recruiter/profile', payload)),

  searchRecruiterCompanies: async (query: string, limit = 20): Promise<CompanySummaryResponse[]> =>
    unwrap(await apiClient.get('/recruiter/companies', { params: { q: query, limit } })),

  createJoinRequest: async (
    payload: CreateJoinRequestRequest,
  ): Promise<JoinRequestResponse> =>
    unwrap(await apiClient.post('/recruiter/join-requests', payload)),

  getMyJoinRequests: async (): Promise<JoinRequestResponse[]> =>
    unwrap(await apiClient.get('/recruiter/join-requests')),

  cancelJoinRequest: async (id: number): Promise<JoinRequestResponse> =>
    unwrap(await apiClient.post(`/recruiter/join-requests/${id}/cancel`)),

  getCompanyJoinRequests: async (
    status: JoinRequestStatus | 'ALL',
    page = 0,
    size = 20,
  ): Promise<PageResponse<CompanyJoinRequestResponse>> =>
    unwrap(
      await apiClient.get('/companies/me/join-requests', {
        params: { ...(status === 'ALL' ? {} : { status }), page, size },
      }),
    ),

  approveJoinRequest: async (id: number): Promise<CompanyJoinRequestResponse> =>
    unwrap(await apiClient.post(`/companies/me/join-requests/${id}/approve`)),

  rejectJoinRequest: async (
    id: number,
    payload: RejectJoinRequestRequest,
  ): Promise<CompanyJoinRequestResponse> =>
    unwrap(await apiClient.post(`/companies/me/join-requests/${id}/reject`, payload)),

  getCompanyMembers: async (): Promise<CompanyMemberResponse[]> =>
    unwrap(await apiClient.get('/companies/me/members')),

  updateMemberRole: async (
    userId: number,
    payload: UpdateMemberRoleRequest,
  ): Promise<CompanyMemberResponse> =>
    unwrap(await apiClient.patch(`/companies/me/members/${userId}/role`, payload)),

  getAdminCompanies: async (
    query: AdminCompanyQuery,
  ): Promise<PageResponse<AdminCompanyResponse>> =>
    unwrap(
      await apiClient.get('/admin/companies', {
        params: {
          ...(query.status ? { status: query.status } : {}),
          ...(query.q ? { q: query.q } : {}),
          page: query.page ?? 0,
          size: query.size ?? 20,
        },
      }),
    ),

  getAdminCompany: async (id: number): Promise<AdminCompanyResponse> =>
    unwrap(await apiClient.get(`/admin/companies/${id}`)),

  updateCompanyStatus: async (
    id: number,
    payload: UpdateCompanyStatusRequest,
  ): Promise<AdminCompanyResponse> =>
    unwrap(await apiClient.patch(`/admin/companies/${id}/status`, payload)),
};
