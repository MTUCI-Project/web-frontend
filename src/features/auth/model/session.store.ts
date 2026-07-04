import { create } from 'zustand';
import { authControllerLogin, authControllerLogout, authControllerRegister } from '@shared/api/generated/endpoints/auth/auth';
import { usersControllerGetMe } from '@shared/api/generated/endpoints/users/users';
import type { LoginBodyDTO, RegisterBodyDTO, UserSelfDTO } from '@shared/api/generated/model';
import { tokenStorage } from '@shared/api/client/token-storage';

interface SessionState {
  user: UserSelfDTO | null;
  isReady: boolean;
  isAuthenticated: boolean;
  setUser: (user: UserSelfDTO | null) => void;
  restore: () => Promise<void>;
  login: (payload: LoginBodyDTO) => Promise<UserSelfDTO>;
  register: (payload: RegisterBodyDTO) => Promise<UserSelfDTO>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

const persistAuth = (response: { accessToken?: string; refreshToken?: string; user: UserSelfDTO }) => {
  tokenStorage.setTokens(response.accessToken, response.refreshToken);
  return response.user;
};

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  isReady: false,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: Boolean(user) }),
  restore: async () => {
    try {
      const user = await usersControllerGetMe();
      set({ user, isReady: true, isAuthenticated: true });
    } catch {
      tokenStorage.clear();
      set({ user: null, isReady: true, isAuthenticated: false });
    }
  },
  login: async (payload) => {
    const response = await authControllerLogin(payload, { tokens: 'body' });
    const user = persistAuth(response);
    set({ user, isReady: true, isAuthenticated: true });
    return user;
  },
  register: async (payload) => {
    const response = await authControllerRegister(payload, { tokens: 'body' });
    const user = persistAuth(response);
    set({ user, isReady: true, isAuthenticated: true });
    return user;
  },
  logout: async () => {
    const refreshToken = tokenStorage.getRefreshToken() ?? undefined;
    try {
      await authControllerLogout({ refreshToken });
    } finally {
      tokenStorage.clear();
      set({ user: null, isReady: true, isAuthenticated: false });
    }
  },
  clearSession: () => {
    tokenStorage.clear();
    set({ user: null, isReady: true, isAuthenticated: false });
  }
}));
