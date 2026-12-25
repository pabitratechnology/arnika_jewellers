import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('arnika_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = await SecureStore.getItemAsync('arnika_refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
          await SecureStore.setItemAsync('arnika_access_token', data.data.accessToken);
          await SecureStore.setItemAsync('arnika_refresh_token', data.data.refreshToken);
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          await SecureStore.deleteItemAsync('arnika_access_token');
          await SecureStore.deleteItemAsync('arnika_refresh_token');
        }
      }
    }
    return Promise.reject(error);
  }
);

export const formatINR = (amount: number) =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;
