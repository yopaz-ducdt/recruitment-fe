export type CompanyStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

export type MembershipRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface CategoryTreeNode {
  id: number;
  name: string;
  slug: string;
  children: CategoryTreeNode[];
}

export interface CategoryResponse {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
}

export interface CategoryRequest {
  name: string;
  parentId: number | null;
}

export interface SkillAliasResponse {
  id: number;
  alias: string;
}

export interface SkillResponse {
  id: number;
  name: string;
  category: string | null;
  aliases: SkillAliasResponse[];
}

export interface SkillRequest {
  name: string;
  category: string;
}

export interface SkillAliasRequest {
  alias: string;
}

export interface CompanySummaryResponse {
  id: number;
  name: string;
  slug: string;
  taxCode: string;
  industry: string | null;
  address: string | null;
  sizeRange: string | null;
  status: CompanyStatus;
  logoUrl: string | null;
}

export interface CompanyResponse {
  id: number;
  name: string;
  slug: string;
  taxCode: string;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  address: string | null;
  industry: string | null;
  sizeRange: string | null;
  status: CompanyStatus;
  verifiedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  myRole: MembershipRole;
}

export interface CreateCompanyRequest {
  name: string;
  taxCode: string;
  description: string;
  website: string;
  industry: string;
  sizeRange: string;
  address: string;
  fullName: string;
  jobTitle: string;
  phone: string;
}

export interface UpdateCompanyRequest {
  name: string;
  taxCode: string;
  description: string;
  website: string;
  industry: string;
  sizeRange: string;
  address: string;
}

export interface RecruiterProfileResponse {
  userId: number;
  email: string;
  fullName: string;
  jobTitle: string | null;
  phone: string | null;
  membershipRole: MembershipRole;
  joinedAt: string;
  company: CompanySummaryResponse;
}

export interface UpdateRecruiterProfileRequest {
  fullName: string;
  jobTitle: string;
  phone: string;
}

export interface JoinRequestResponse {
  id: number;
  company: CompanySummaryResponse;
  fullName: string;
  jobTitle: string | null;
  phone: string | null;
  message: string | null;
  status: JoinRequestStatus;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface CreateJoinRequestRequest {
  companyId: number;
  fullName: string;
  jobTitle: string;
  phone: string;
  message: string;
}

export interface JoinRequesterResponse {
  userId: number;
  email: string;
  fullName: string;
  jobTitle: string | null;
  phone: string | null;
}

export interface JoinReviewerResponse {
  userId: number;
  fullName: string;
}

export interface CompanyJoinRequestResponse {
  id: number;
  requester: JoinRequesterResponse;
  message: string | null;
  status: JoinRequestStatus;
  reviewNote: string | null;
  reviewedBy: JoinReviewerResponse | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface CompanyMemberResponse {
  userId: number;
  email: string;
  fullName: string;
  jobTitle: string | null;
  phone: string | null;
  membershipRole: MembershipRole;
  joinedAt: string;
}

export interface UpdateMemberRoleRequest {
  role: Exclude<MembershipRole, 'OWNER'>;
}

export interface RejectJoinRequestRequest {
  reason: string;
}

export interface AdminCompanyOwner {
  userId: number;
  email: string;
  fullName: string;
  phone: string | null;
}

export interface AdminCompanyResponse {
  id: number;
  name: string;
  slug: string;
  taxCode: string;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  address: string | null;
  industry: string | null;
  sizeRange: string | null;
  status: CompanyStatus;
  verifiedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  owner: AdminCompanyOwner | null;
  memberCount: number;
}

export interface UpdateCompanyStatusRequest {
  status: CompanyStatus;
  reason?: string;
}

export interface AdminCompanyQuery {
  status?: CompanyStatus;
  q?: string;
  page?: number;
  size?: number;
}
