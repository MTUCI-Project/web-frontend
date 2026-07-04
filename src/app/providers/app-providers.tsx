import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { useSessionStore } from '@features/auth/model/session.store';
import { getApiErrorDetails, getApiErrorMessage } from '@shared/api/client/api-error';

export const AppProviders = ({ children }: { children: ReactNode }) => {
  const restore = useSessionStore((state) => state.restore);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 45_000,
            retry: (failureCount, error) => {
              const status = (error as { response?: { status?: number } }).response?.status;
              if (status && status >= 400 && status < 500) return false;
              return failureCount < 2;
            }
          },
          mutations: {
            onError: (error) => {
              const details = getApiErrorDetails(error);
              toast.error(details.title, {
                description: details.action ? `${details.message} ${details.action}` : details.message
              });
            }
          }
        }
      })
  );

  useEffect(() => {
    void restore();

    const onSessionExpired = () => {
      clearSession();
      queryClient.clear();
      toast.error('Сессия истекла', { description: 'Войдите в аккаунт заново, чтобы продолжить работу.' });
    };

    window.addEventListener('oncast:session-expired', onSessionExpired);
    return () => window.removeEventListener('oncast:session-expired', onSessionExpired);
  }, [clearSession, queryClient, restore]);

  useEffect(() => {
    const onUnhandled = (event: PromiseRejectionEvent) => {
      if ((event.reason as { response?: unknown })?.response) {
        toast.error('Ошибка API', { description: getApiErrorMessage(event.reason) });
      }
    };
    window.addEventListener('unhandledrejection', onUnhandled);
    return () => window.removeEventListener('unhandledrejection', onUnhandled);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster richColors position="top-right" closeButton theme="dark" toastOptions={{ duration: 6500 }} />
    </QueryClientProvider>
  );
};
