export type ResumeParseStatus = 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';

export interface ResumeResponse {
  id: number;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  /** Serialized as `isDefault` by the backend record component. */
  isDefault: boolean;
  parseStatus: ResumeParseStatus;
  createdAt: string;
}

export interface ResumeUploadResponse {
  resume: ResumeResponse;
  duplicateOf: number | null;
}

export interface ResumeFileResponse {
  url: string;
  expiresAt: string;
}

export interface ResumeSkillResponse {
  skillId: number;
  name: string;
  category: string | null;
  confidence: number | null;
}

export interface ResumeAnalysisModel {
  name: string;
  version: string;
}

export interface ResumeAnalysisResponse {
  resumeId: number;
  parseStatus: ResumeParseStatus;
  confidence: number | null;
  analyzedAt: string;
  model: ResumeAnalysisModel | null;
  skills: ResumeSkillResponse[];
  extractedData: Record<string, unknown> | null;
}
