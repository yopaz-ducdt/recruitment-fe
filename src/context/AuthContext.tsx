import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ACCESS_TOKEN_STORAGE_KEY, tokenStorage } from '@/services/apiClient';
import { authApi } from '@/services/authApi';
import { isAuthRejected } from '@/utils/httpStatus';
import type { LoginRequest, MeResponse } from '@/types/auth';
import { AuthContext } from './authContextDef';

const PROFILE_RETRY_DELAY_MS = 2000;

/** Loads the profile, retrying once on network errors or 5xx (e.g. the free-plan backend waking up). */
const loadProfileWithRetry = async (): Promise<MeResponse> => {
  try {
    return await authApi.getMe();
  } catch (error) {
    if (isAuthRejected(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, PROFILE_RETRY_DELAY_MS));
    return authApi.getMe();
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => !!tokenStorage.getAccessToken());
  // Query keys are not scoped by user, so the cache must be emptied whenever the signed-in account changes.
  const queryClient = useQueryClient();

  // Registered on its own so it also works when the app was opened without a token.
  useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.clear();
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [queryClient]);

  // Keep tabs in step: signing out in one tab signs out the others, and signing in picks up the new account.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== ACCESS_TOKEN_STORAGE_KEY && event.key !== null) return;
      if (!tokenStorage.getAccessToken()) {
        queryClient.clear();
        setUser(null);
        return;
      }
      // A token refresh in another tab changes the token but not the account, so only reload on a real sign-in.
      if (event.oldValue === null) {
        authApi
          .getMe()
          .then((profile) => {
            queryClient.clear();
            setUser(profile);
          })
          .catch(() => setUser(null));
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [queryClient]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      return;
    }

    let isMounted = true;
    loadProfileWithRetry()
      .then((profile) => {
        if (isMounted) setUser(profile);
      })
      .catch((error: unknown) => {
        // Keep the tokens on network errors or 5xx (e.g. the backend waking up), so a reload does not sign the user out.
        if (isAuthRejected(error)) {
          tokenStorage.clearTokens();
        }
        if (isMounted) setUser(null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials: LoginRequest): Promise<MeResponse> => {
    setIsLoading(true);
    try {
      const tokens = await authApi.login(credentials);
      tokenStorage.setTokens(tokens);
      const profile = await authApi.getMe();
      queryClient.clear();
      setUser(profile);
      return profile;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      tokenStorage.clearTokens();
      queryClient.clear();
      setUser(null);
    }
  };

  const refreshUserProfile = async (): Promise<void> => {
    if (tokenStorage.getAccessToken()) {
      const profile = await authApi.getMe();
      setUser(profile);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
