import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth.jsx';

// Gate for app routes. While the session is resolving we render nothing
// (avoids a flash of the login screen); once resolved, unauthenticated users
// are redirected to /login, preserving where they were headed.
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--text-muted)' }}>
        Loading…
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
