import client from './client';
import type { TokenResponse, RegisterRequest, User, UpdateUserSettingsRequest, LoginRequest, OAuthLoginRequest } from '../types';

export const authApi = {
  login: async (credentials: LoginRequest): Promise<TokenResponse> => {
    const { data } = await client.post<TokenResponse>('/auth/login', credentials);
    return data;
  },

  googleLogin: async (idToken: string): Promise<TokenResponse> => {
    const { data } = await client.post<TokenResponse>('/auth/google', { id_token: idToken });
    return data;
  },

  oauthLogin: async (oauthData: OAuthLoginRequest): Promise<TokenResponse> => {
    const { data } = await client.post<TokenResponse>('/auth/oauth', oauthData);
    return data;
  },

  register: async (registerData: RegisterRequest): Promise<User> => {
    const { data } = await client.post<User>('/auth/register', registerData);
    return data;
  },

  refresh: async (refreshToken: string): Promise<TokenResponse> => {
    const { data } = await client.post<TokenResponse>('/auth/refresh', {
      refresh_token: refreshToken,
    });
    return data;
  },

  me: async (): Promise<User> => {
    const { data } = await client.get<User>('/auth/me');
    return data;
  },

  updateSettings: async (settingsData: UpdateUserSettingsRequest): Promise<User> => {
    const { data } = await client.put<User>('/auth/settings', settingsData);
    return data;
  },
};
