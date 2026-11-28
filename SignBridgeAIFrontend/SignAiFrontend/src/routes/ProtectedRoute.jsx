import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContextInstance';

export function ProtectedRoute({ children, allowDemo = false }) {
  const { isAuthenticated, isDemoMode, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center py-5" role="status">
        <div className="spinner-border text-primary mb-3" aria-hidden="true" />
        <p className="fw-medium text-muted">Checking your SignBridge session...</p>
      </div>
    );
  }

  if (isAuthenticated || (allowDemo && isDemoMode)) {
    return children;
  }

  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
