import { Navigate, useLocation } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes.jsx';
import { useAuth } from './hooks/useAuth.jsx';
import { LoadingSpinner } from './components/ui/Motion.jsx';

function Gate() {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useAuth();

  // Show loading state while verifying token
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center ds-mesh-bg">
        <LoadingSpinner size="lg" label="Đang tải Spendify..." className="flex-col gap-3" />
      </div>
    );
  }

  // Redirect authenticated users away from login/register/forgot-password/reset-password pages
  if ((pathname === '/login' || pathname === '/register' || pathname === '/forgot-password' || pathname === '/reset-password') && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Redirect unauthenticated users to login (except for login/register/forgot-password/reset-password pages)
  if (!isAuthenticated && pathname !== '/login' && pathname !== '/register' && pathname !== '/forgot-password' && pathname !== '/reset-password') {
    return <Navigate to="/login" replace />;
  }

  return <AppRoutes />;
}

export default function App() {
  return <Gate />;
}
