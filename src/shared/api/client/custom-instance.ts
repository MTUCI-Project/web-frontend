import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';
import { tokenStorage } from './token-storage';

const apiBaseUrl = __ONCAST_API_URL__ || 'http://localhost:3000';

type RefreshResponse = {
  accessToken?: string;
  refreshToken?: string;
};

let refreshPromise: Promise<RefreshResponse> | null = null;

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    Accept: 'application/json'
  }
});

const isAuthUrl = (url?: string) => Boolean(url?.startsWith('/auth/'));

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token && !isAuthUrl(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = apiClient
      .post<RefreshResponse>(
        '/auth/refresh',
        { refreshToken: tokenStorage.getRefreshToken() ?? undefined },
        { params: { tokens: 'body' } }
      )
      .then(({ data }) => {
        if (data.accessToken) tokenStorage.setTokens(data.accessToken, data.refreshToken);
        else tokenStorage.clearAccessToken();
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthEndpoint = isAuthUrl(originalRequest?.url);

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        await refreshAccessToken();
        return apiClient(originalRequest);
      } catch {
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('oncast:session-expired'));
      }
    }

    return Promise.reject(error);
  }
);

export const customInstance = async <T>(config: AxiosRequestConfig, options?: AxiosRequestConfig): Promise<T> => {
  const response = await apiClient.request<T>({ ...config, ...options });
  return response.data;
};

export type ErrorType<Error> = AxiosError<Error>;
export type BodyType<BodyData> = BodyData;
