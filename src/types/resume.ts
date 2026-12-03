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
