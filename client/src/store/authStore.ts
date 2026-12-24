import { create } from 'zustand';
import { User } from '../types';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  initialized: boolean;
  loading: boolean;
  initAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
  updateProfile: (payload: FormData | { name?: string; bio?: string; avatar?: string }) => Promise<User>;
  addSearchQuery: (query: string) => Promise<void>;
  clearSearchHistory: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: getStoredToken(),
  initialized: false,
  loading: false,

  initAuth: async () => {
    const token = getStoredToken();
    if (!token) {
      set({ user: null, token: null, initialized: true });
      return;
    }
    try {
      const res = await apiRequest<{ success: boolean; user: User }>('/api/auth/me');
      set({ user: res.user, token, initialized: true });
    } catch {
      setStoredToken(null);
      set({ user: null, token: null, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      const res = await apiRequest<{ success: boolean; token: string; user: User }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }
      );
      setStoredToken(res.token);
      set({ user: res.user, token: res.token, loading: false, initialized: true });
      return res.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  register: async (name, email, password) => {
    set({ loading: true });
    try {
      const res = await apiRequest<{ success: boolean; token: string; user: User }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        }
      );
      setStoredToken(res.token);
      set({ user: res.user, token: res.token, loading: false, initialized: true });
      return res.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: () => {
    setStoredToken(null);
    set({ user: null, token: null });
  },

  updateProfile: async (payload) => {
    const isFormData = payload instanceof FormData;
    const res = await apiRequest<{ success: boolean; user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: isFormData ? payload : JSON.stringify(payload),
    });
    set({ user: res.user });
    return res.user;
  },

  addSearchQuery: async (query) => {
    if (!get().token || !query.trim()) return;
    try {
      const res = await apiRequest<{
        success: boolean;
        searchHistory: { query: string; searchedAt: string }[];
      }>('/api/auth/search-history', {
        method: 'POST',
        body: JSON.stringify({ query }),
      });
      const current = get().user;
      if (current) {
        set({ user: { ...current, searchHistory: res.searchHistory } });
      }
    } catch {
      // ignore non-critical search history errors
    }
  },

  clearSearchHistory: async () => {
    if (!get().token) return;
    await apiRequest('/api/auth/search-history', { method: 'DELETE' });
    const current = get().user;
    if (current) {
      set({ user: { ...current, searchHistory: [] } });
    }
  },
}));
