import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse } from '@/types/api';
import type { TokenResponse } from '@/types/auth';

export const ACCESS_TOKEN_STORAGE_KEY = 'recruitment_access_token';
const TOKEN_KEY = ACCESS_TOKEN_STORAGE_KEY;
const REFRESH_TOKEN_KEY = 'recruitment_refresh_token';

export const tokenStorage = {
  getAccessToken: (): string | null => localStorage.getItem(TOKEN_KEY),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (tokens: TokenResponse): void => {
    localStorage.setItem(TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  },
  clearTokens: (): void => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Let the browser set the multipart boundary; a fixed JSON content type breaks FormData uploads.
    if (config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }

    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

let isRefreshing = false;

/**
 * Exchanges the refresh token for a new pair. Tabs share localStorage, so a Web Lock makes them refresh one at a
 * time: a tab that waited finds a token another tab already rotated and reuses it instead of sending the old one,
 * which the backend would treat as a stolen token.
 */
const refreshTokens = async (staleRefreshToken: string): Promise<void> => {
  const run = async (): Promise<void> => {
    const currentRefreshToken = tokenStorage.getRefreshToken();
    if (!currentRefreshToken) {
      throw new Error('Missing refresh token');
    }
    if (currentRefreshToken !== staleRefreshToken) {
      return;
    }
    // Use the configured base URL: in production the API lives on another domain than the SPA.
    const response = await axios.post<ApiResponse<TokenResponse>>(
      `${apiClient.defaults.baseURL}/auth/refresh`,
      { refreshToken: currentRefreshToken },
    );
    tokenStorage.setTokens(response.data.data);
  };

  if (typeof navigator !== 'undefined' && navigator.locks) {
    await navigator.locks.request('recruitment-token-refresh', run);
  } else {
    await run();
  }
};

let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Skip refresh token logic for auth endpoints themselves
    const isAuthEndpoint = originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/register');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const refreshToken = tokenStorage.getRefreshToken();

      if (!refreshToken) {
        tokenStorage.clearTokens();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => apiClient(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await refreshTokens(refreshToken);

        const accessToken = tokenStorage.getAccessToken();
        if (originalRequest.headers && accessToken) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }

        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        tokenStorage.clearTokens();
        window.dispatchEvent(new Event('auth:unauthorized'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
