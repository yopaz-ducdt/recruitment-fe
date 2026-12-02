export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

export interface MessageResponse {
  message: string;
}
