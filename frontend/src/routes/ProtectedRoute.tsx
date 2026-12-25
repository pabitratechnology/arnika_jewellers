import { Navigate } from 'react-router-dom';
import { ReactNode } from 'react';
import { useAuthStore } from '../store/useAuthStore';

export function ProtectedRoute({ allowedRoles, children }: { allowedRoles?: string[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !user.roles.includes('super_admin')) {
    const ok = user.roles.some((r) => allowedRoles.includes(r));
    if (!ok) return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
