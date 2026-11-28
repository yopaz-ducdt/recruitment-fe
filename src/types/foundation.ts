export type CompanyStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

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

export interface SkillResponse {
  id: number;
  name: string;
  category: string;
  aliases: string[];
}

export interface SkillRequest {
  name: string;
  category: string;
}

export interface SkillAliasRequest {
  alias: string;
}

export interface CompanyRequest {
  name: string;
  taxCode: string;
  description: string;
  website: string;
  industry: string;
  sizeRange: string;
  address: string;
}

export interface CompanyResponse extends CompanyRequest {
  id: number;
  status: CompanyStatus;
}

export interface RecruiterProfileRequest {
  fullName: string;
  jobTitle: string;
  phone: string;
}

export interface RecruiterProfileResponse extends RecruiterProfileRequest {
  id: number;
}
