import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';

export interface MobileUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
}

interface MobileState {
  user: MobileUser | null;
  cartCount: number;
  hydrate: () => Promise<void>;
  setSession: (user: MobileUser, accessToken: string, refreshToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshCartCount: () => Promise<void>;
}

export const useMobileStore = create<MobileState>((set) => ({
  user: null,
  cartCount: 0,

  hydrate: async () => {
    const rawUser = await SecureStore.getItemAsync('arnika_user');
    if (rawUser) {
      set({ user: JSON.parse(rawUser) });
    }
  },

  setSession: async (user, accessToken, refreshToken) => {
    await SecureStore.setItemAsync('arnika_user', JSON.stringify(user));
    await SecureStore.setItemAsync('arnika_access_token', accessToken);
    await SecureStore.setItemAsync('arnika_refresh_token', refreshToken);
    set({ user });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('arnika_user');
    await SecureStore.deleteItemAsync('arnika_access_token');
    await SecureStore.deleteItemAsync('arnika_refresh_token');
    set({ user: null, cartCount: 0 });
  },

  refreshCartCount: async () => {
    try {
      const { data } = await api.get('/cart');
      const count = (data.data?.items || []).reduce((s: number, i: { quantity: number }) => s + i.quantity, 0);
      set({ cartCount: count });
    } catch {
      // ignore
    }
  },
}));
