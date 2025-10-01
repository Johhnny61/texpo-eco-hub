import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { currentUser, roles } = useApp();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin) {
    const userRole = roles.find((r) => r.id === currentUser.roleId);
    if (!userRole?.canAccessAdminPanel) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};
