import { create } from 'zustand';
import { AuthUser } from '../types';
import { api } from '../services/api';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  setAuth: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const storedUser = localStorage.getItem('arnika_user');

export const useAuthStore = create<AuthState>((set) => ({
  user: storedUser ? JSON.parse(storedUser) : null,
  accessToken: localStorage.getItem('arnika_access_token'),

  setAuth: (user, accessToken, refreshToken) => {
    localStorage.setItem('arnika_user', JSON.stringify(user));
    localStorage.setItem('arnika_access_token', accessToken);
    localStorage.setItem('arnika_refresh_token', refreshToken);
    set({ user, accessToken });
  },

  logout: async () => {
    try {
      const refreshToken = localStorage.getItem('arnika_refresh_token');
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // ignore
    }
    localStorage.removeItem('arnika_user');
    localStorage.removeItem('arnika_access_token');
    localStorage.removeItem('arnika_refresh_token');
    set({ user: null, accessToken: null });
  },

  refreshMe: async () => {
    try {
      const { data } = await api.get('/auth/me');
      localStorage.setItem('arnika_user', JSON.stringify(data.data));
      set({ user: data.data });
    } catch {
      // ignore
    }
  },
}));
