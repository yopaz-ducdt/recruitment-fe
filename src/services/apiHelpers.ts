import type { AxiosResponse } from 'axios';
import type { ApiResponse } from '@/types/api';

/** Unwraps the `{ success, message, data, timestamp }` envelope returned by every successful API call. */
export const unwrap = <T>(response: AxiosResponse<ApiResponse<T>>): T => response.data.data;

/** Extracts only the server's user-facing message from a successful envelope. */
export const messageOf = <T>(response: AxiosResponse<ApiResponse<T>>): string =>
  response.data.message;
