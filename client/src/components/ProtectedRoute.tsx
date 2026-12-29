import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function ProtectedRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="page-loader"><span className="loader-ring" /> Loading your workspace</div>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
