import { useAuthStore } from '../stores/authStore';

export function useAuth() {
  const {
    user,
    accessToken,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateSettings,
    fetchUser,
  } = useAuthStore();

  return {
    user,
    accessToken,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateSettings,
    fetchUser,
  };
}

