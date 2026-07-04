import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { refreshAccessToken } from '@shared/api/client/custom-instance';
import { tokenStorage } from '@shared/api/client/token-storage';
import type { StationRuntimeDTO } from '@shared/api/generated/model';
import type { RuntimeWsMessage } from '../model/runtime.types';

const getWsBase = () => __ONCAST_WS_URL__ || 'ws://localhost:3000';

interface UseRuntimeWsOptions {
  stationIdOrSlug?: string;
  publicMode?: boolean;
  enabled?: boolean;
  initialData?: StationRuntimeDTO;
}

const delays = [1000, 2000, 5000, 10000];
const refreshSkewMs = 30_000;

const readJwtExpiry = (token?: string | null) => {
  if (!token) return 0;
  try {
    const [, payload] = token.split('.');
    if (!payload) return 0;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(window.atob(normalized)) as { exp?: number };
    return decoded.exp ? decoded.exp * 1000 : 0;
  } catch {
    return 0;
  }
};

const isTokenFreshEnough = (token?: string | null) => readJwtExpiry(token) > Date.now() + refreshSkewMs;

export const useRuntimeWs = ({ stationIdOrSlug, publicMode, enabled = true, initialData }: UseRuntimeWsOptions) => {
  const [runtime, setRuntime] = useState<StationRuntimeDTO | undefined>(initialData);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'online' | 'offline'>('idle');
  const attemptRef = useRef(0);
  const lastErrorRef = useRef<string | undefined>(undefined);
  const authToastRef = useRef(false);

  useEffect(() => setRuntime(initialData), [initialData]);

  useEffect(() => {
    if (!enabled || !stationIdOrSlug) return undefined;

    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let closedByEffect = false;

    const buildUrl = () => {
      const base = getWsBase().replace(/\/$/, '');
      const path = publicMode
        ? `/ws/public/stations/${stationIdOrSlug}/runtime`
        : `/ws/stations/${stationIdOrSlug}/runtime`;
      const token = tokenStorage.getAccessToken();
      const query = !publicMode && token ? `?token=${encodeURIComponent(token)}` : '';
      return `${base}${path}${query}`;
    };

    const failAuth = () => {
      setStatus('offline');
      tokenStorage.clear();
      window.dispatchEvent(new CustomEvent('oncast:session-expired'));
      if (!authToastRef.current) {
        authToastRef.current = true;
        toast.error('WS отключен: сессия истекла', {
          description: 'Не удалось обновить access token. Войдите в аккаунт заново.'
        });
      }
    };

    const ensureFreshAuth = async () => {
      if (publicMode) return true;
      if (isTokenFreshEnough(tokenStorage.getAccessToken())) return true;
      try {
        await refreshAccessToken();
        authToastRef.current = false;
        return true;
      } catch {
        failAuth();
        return false;
      }
    };

    const scheduleReconnect = () => {
      if (closedByEffect) return;
      setStatus('offline');
      const delay = delays[Math.min(attemptRef.current, delays.length - 1)];
      attemptRef.current += 1;
      reconnectTimer = window.setTimeout(() => void connect(), delay);
    };

    const connect = async () => {
      setStatus('connecting');
      const canConnect = await ensureFreshAuth();
      if (!canConnect || closedByEffect) return;

      socket = new WebSocket(buildUrl());

      socket.onopen = () => {
        attemptRef.current = 0;
        authToastRef.current = false;
        setStatus('online');
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as RuntimeWsMessage;
          if (message.type === 'runtime') setRuntime(message.data);
          if (message.type === 'station.error') {
            const fingerprint = `${message.error.code}:${message.error.message}:${message.error.itemId}:${message.error.occurredAt}`;
            if (lastErrorRef.current !== fingerprint) {
              lastErrorRef.current = fingerprint;
              toast.error(message.error.message, {
                description: message.error.title ? `Трек: ${message.error.title}` : message.error.code
              });
            }
          }
        } catch {
          toast.warning('Получено неизвестное WS-сообщение');
        }
      };

      socket.onclose = scheduleReconnect;
      socket.onerror = () => socket?.close();
    };

    void connect();

    return () => {
      closedByEffect = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, publicMode, stationIdOrSlug]);

  return { runtime, status };
};
