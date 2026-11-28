import { apiClient } from '@/services/apiClient';
import type { ApiResponse } from '@/types/api';
import type {
  CategoryRequest,
  CategoryResponse,
  CategoryTreeNode,
  CompanyRequest,
  CompanyResponse,
  CompanyStatus,
  RecruiterProfileRequest,
  RecruiterProfileResponse,
  SkillAliasRequest,
  SkillRequest,
  SkillResponse,
} from '@/types/foundation';

const unwrap = <T>(response: { data: ApiResponse<T> }): T => response.data.data;

export const foundationKeys = {
  all: ['foundation'] as const,
  categories: () => [...foundationKeys.all, 'categories'] as const,
  skills: () => [...foundationKeys.all, 'skills'] as const,
  skillSearch: (query: string) => [...foundationKeys.skills(), query] as const,
  company: () => [...foundationKeys.all, 'company'] as const,
  recruiterProfile: () => [...foundationKeys.all, 'recruiter-profile'] as const,
  adminCompanies: (status: CompanyStatus | 'ALL') =>
    [...foundationKeys.all, 'admin-companies', status] as const,
};

export const foundationApi = {
  getCategories: async (): Promise<CategoryTreeNode[]> =>
    unwrap(await apiClient.get<ApiResponse<CategoryTreeNode[]>>('/categories')),

  createCategory: async (payload: CategoryRequest): Promise<CategoryResponse> =>
    unwrap(await apiClient.post<ApiResponse<CategoryResponse>>('/admin/categories', payload)),

  updateCategory: async (id: number, payload: CategoryRequest): Promise<CategoryResponse> =>
    unwrap(await apiClient.put<ApiResponse<CategoryResponse>>(`/admin/categories/${id}`, payload)),

  getSkills: async (query: string): Promise<SkillResponse[]> =>
    unwrap(await apiClient.get<ApiResponse<SkillResponse[]>>('/skills', { params: { q: query } })),

  createSkill: async (payload: SkillRequest): Promise<SkillResponse> =>
    unwrap(await apiClient.post<ApiResponse<SkillResponse>>('/admin/skills', payload)),

  addSkillAlias: async (id: number, payload: SkillAliasRequest): Promise<SkillResponse> =>
    unwrap(
      await apiClient.post<ApiResponse<SkillResponse>>(
        `/admin/skills/${id}/aliases`,
        payload,
      ),
    ),

  getMyCompany: async (): Promise<CompanyResponse | null> =>
    unwrap(await apiClient.get<ApiResponse<CompanyResponse | null>>('/companies/me')),

  createCompany: async (payload: CompanyRequest): Promise<CompanyResponse> =>
    unwrap(await apiClient.post<ApiResponse<CompanyResponse>>('/companies', payload)),

  updateMyCompany: async (payload: CompanyRequest): Promise<CompanyResponse> =>
    unwrap(await apiClient.put<ApiResponse<CompanyResponse>>('/companies/me', payload)),

  getRecruiterProfile: async (): Promise<RecruiterProfileResponse | null> =>
    unwrap(
      await apiClient.get<ApiResponse<RecruiterProfileResponse | null>>('/recruiter/profile'),
    ),

  createRecruiterProfile: async (
    payload: RecruiterProfileRequest,
  ): Promise<RecruiterProfileResponse> =>
    unwrap(
      await apiClient.post<ApiResponse<RecruiterProfileResponse>>(
        '/recruiter/profile',
        payload,
      ),
    ),

  updateRecruiterProfile: async (
    payload: RecruiterProfileRequest,
  ): Promise<RecruiterProfileResponse> =>
    unwrap(
      await apiClient.put<ApiResponse<RecruiterProfileResponse>>(
        '/recruiter/profile',
        payload,
      ),
    ),

  getAdminCompanies: async (
    status: CompanyStatus | 'ALL',
    page = 0,
  ): Promise<CompanyResponse[]> =>
    unwrap(
      await apiClient.get<ApiResponse<CompanyResponse[]>>('/admin/companies', {
        params: { ...(status === 'ALL' ? {} : { status }), page },
      }),
    ),

  updateCompanyStatus: async (
    id: number,
    status: Exclude<CompanyStatus, 'PENDING'>,
  ): Promise<CompanyResponse> =>
    unwrap(
      await apiClient.patch<ApiResponse<CompanyResponse>>(
        `/admin/companies/${id}/status`,
        { status },
      ),
    ),
};
