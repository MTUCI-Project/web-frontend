import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { hasPermissions } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { Loader } from '@shared/ui/loader/loader';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermissions?: string[];
  any?: boolean;
}

export const ProtectedRoute = ({ children, requiredPermissions = [], any = false }: ProtectedRouteProps) => {
  const location = useLocation();
  const user = useSessionStore((state) => state.user);
  const isReady = useSessionStore((state) => state.isReady);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);

  if (!isReady) return <Loader fullScreen label="Проверяем сессию" />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!hasPermissions(user, requiredPermissions, any)) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
};
