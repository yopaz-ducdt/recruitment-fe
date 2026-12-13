import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

/** True when the backend answered 404, e.g. a profile that has not been created yet. */
export const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;

/** True when the backend rejected the credentials (401/403), as opposed to a network error or a cold start. */
export const isAuthRejected = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) &&
  (error.response?.status === 401 || error.response?.status === 403);
