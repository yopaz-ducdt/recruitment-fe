import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

/** True when the backend answered 404, e.g. a profile that has not been created yet. */
export const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;
