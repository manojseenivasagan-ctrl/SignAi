import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { AlertBanner } from '../components/common/AlertBanner';
import { FormField } from '../components/common/FormField';
import { useAuth } from '../context/authContextInstance';
import { authService } from '../services/authService';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const { refreshUser, isAuthenticated } = useAuth();

  const [token, setToken] = useState(initialToken);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(Boolean(initialToken));

  useEffect(() => {
    if (!initialToken) return undefined;
    let active = true;

    authService
      .verifyEmail(initialToken)
      .then(async (res) => {
        if (!active) return;
        setStatusMessage(res.message);
        if (isAuthenticated) {
          await refreshUser().catch(() => {});
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(err.message || 'Verification failed.');
        }
      })
      .finally(() => {
        if (active) {
          setSubmitting(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialToken, isAuthenticated, refreshUser]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await authService.verifyEmail(token);
      setStatusMessage(res.message);
      if (isAuthenticated) {
        await refreshUser().catch(() => {});
      }
    } catch (err) {
      setErrorMessage(err.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row justify-content-center py-2">
      <div className="col-md-8 col-lg-6 col-xl-5">
        <div className="sb-card p-4 p-md-5">
          <div className="mb-4">
            <span className="sb-pill-badge mb-2">
              <MailCheck size={15} aria-hidden="true" />
              Email Verification
            </span>
            <h1 className="h3 fw-bold mb-1">Verify your email address</h1>
            <p className="text-muted mb-0">
              Confirm your email to complete account verification.
            </p>
          </div>

          <AlertBanner variant="danger" message={errorMessage} onClose={() => setErrorMessage('')} />
          <AlertBanner variant="success" message={statusMessage} />

          {!statusMessage && (
            <form onSubmit={handleSubmit}>
              <FormField
                id="verify-token"
                label="Verification token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary sb-btn w-100 mb-3" disabled={submitting}>
                {submitting ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>
          )}

          <div className="text-center">
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="fw-semibold">
              {isAuthenticated ? 'Continue to Dashboard' : 'Go to Login'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
