const ACCESS_KEY = 'oncast.accessToken';
const REFRESH_KEY = 'oncast.refreshToken';

const setOrRemove = (key: string, value?: string) => {
  if (value) localStorage.setItem(key, value);
  else localStorage.removeItem(key);
};

export const tokenStorage = {
  getAccessToken() {
    return localStorage.getItem(ACCESS_KEY);
  },
  getRefreshToken() {
    return localStorage.getItem(REFRESH_KEY);
  },
  setTokens(accessToken?: string, refreshToken?: string) {
    if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  replaceTokens(accessToken?: string, refreshToken?: string) {
    setOrRemove(ACCESS_KEY, accessToken);
    setOrRemove(REFRESH_KEY, refreshToken);
  },
  clearAccessToken() {
    localStorage.removeItem(ACCESS_KEY);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
};
