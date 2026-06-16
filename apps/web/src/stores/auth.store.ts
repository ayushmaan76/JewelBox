import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@jewelbox/types';
import { api } from '@/lib/api';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName?: string;
  role: UserRole;
  branchId?: string;
  branchName?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      login: async (email, password) => {
        const data = await api.post<{
          user: User;
          accessToken: string;
          refreshToken: string;
        }>('/auth/login', { email, password });
        api.setTokens(data.accessToken, data.refreshToken);
        set({ user: data.user, isAuthenticated: true });
      },

      clearSession: () => {
        api.clearTokens();
        set({ user: null, isAuthenticated: false });
      },

      logout: async () => {
        const refresh = localStorage.getItem('refreshToken');
        if (refresh) {
          await api.post('/auth/logout', { refreshToken: refresh }).catch(() => {});
        }
        api.clearTokens();
        set({ user: null, isAuthenticated: false });
      },
    }),
    { name: 'jewelbox-auth', partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }) },
  ),
);
