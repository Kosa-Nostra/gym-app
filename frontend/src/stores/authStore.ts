import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, RegisterRequest, UpdateUserSettingsRequest, OAuthLoginRequest } from '../types';
import { authApi } from '../api/auth';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshTokenValue: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  oauthLogin: (data: OAuthLoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  fetchUser: () => Promise<void>;
  updateSettings: (data: UpdateUserSettingsRequest) => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshTokenValue: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const tokens = await authApi.login({ email, password });
          set({
            accessToken: tokens.access_token,
            refreshTokenValue: tokens.refresh_token,
            isAuthenticated: true,
          });
          const user = await authApi.me();
          set({ user, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      loginWithGoogle: async (idToken: string) => {
        set({ isLoading: true });
        try {
          const tokens = await authApi.googleLogin(idToken);
          set({
            accessToken: tokens.access_token,
            refreshTokenValue: tokens.refresh_token,
            isAuthenticated: true,
          });
          const user = await authApi.me();
          set({ user, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      oauthLogin: async (data: OAuthLoginRequest) => {
        set({ isLoading: true });
        try {
          const tokens = await authApi.oauthLogin(data);
          set({
            accessToken: tokens.access_token,
            refreshTokenValue: tokens.refresh_token,
            isAuthenticated: true,
          });
          const user = await authApi.me();
          set({ user, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (data: RegisterRequest) => {
        set({ isLoading: true });
        try {
          await authApi.register(data);
          const tokens = await authApi.login({ email: data.email, password: data.password });
          set({
            accessToken: tokens.access_token,
            refreshTokenValue: tokens.refresh_token,
            isAuthenticated: true,
          });
          const user = await authApi.me();
          set({ user, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshTokenValue: null,
          isAuthenticated: false,
        });
      },

      refreshToken: async () => {
        const currentRefreshToken = get().refreshTokenValue;
        if (!currentRefreshToken) {
          throw new Error('No refresh token');
        }
        const tokens = await authApi.refresh(currentRefreshToken);
        set({
          accessToken: tokens.access_token,
          refreshTokenValue: tokens.refresh_token,
        });
      },

      fetchUser: async () => {
        try {
          const user = await authApi.me();
          set({ user, isAuthenticated: true });
        } catch {
          get().logout();
        }
      },

      updateSettings: async (settingsData: UpdateUserSettingsRequest) => {
        const updatedUser = await authApi.updateSettings(settingsData);
        set({ user: updatedUser });
      },

      setUser: (user: User) => {
        set({ user });
      },
    }),
    {
      name: 'gym-auth-storage',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshTokenValue: state.refreshTokenValue,
        isAuthenticated: state.isAuthenticated,
        user: state.user,
      }),
    }
  )
);
