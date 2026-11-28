import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { AlertBanner } from '../components/common/AlertBanner';
import { FormField } from '../components/common/FormField';
import { PasswordInput } from '../components/common/PasswordInput';
import { authService } from '../services/authService';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [stage, setStage] = useState(initialToken ? 'reset' : 'request');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await authService.forgotPassword(email);
      setStatusMessage(res.message);
      if (res.devToken) {
        setDevResetToken(res.devToken);
        setToken(res.devToken);
      }
      setStage('reset');
    } catch (err) {
      setErrorMessage(err.message || 'Could not process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirm password do not match.');
      return;
    }
    setSubmitting(true);
    setErrorMessage('');
    try {
      const res = await authService.resetPassword({ token, newPassword, confirmPassword });
      setStatusMessage(res.message);
      setStage('done');
    } catch (err) {
      setErrorMessage(err.message || 'Could not reset password.');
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
              <KeyRound size={15} aria-hidden="true" />
              Account Recovery
            </span>
            <h1 className="h3 fw-bold mb-1">Reset your password</h1>
            <p className="text-muted mb-0">
              {stage === 'request'
                ? 'Enter your email address to generate a secure 15-minute reset token.'
                : 'Enter your reset token and choose a new password.'}
            </p>
          </div>

          <AlertBanner variant="danger" message={errorMessage} onClose={() => setErrorMessage('')} />
          <AlertBanner variant="success" message={statusMessage} />

          {devResetToken && stage === 'reset' && (
            <div className="alert alert-info rounded-4 small">
              <strong>Demo Reset Token Generated:</strong> <code>{devResetToken}</code> (auto-filled below).
            </div>
          )}

          {stage === 'request' && (
            <form onSubmit={handleRequestReset}>
              <FormField
                id="forgot-email"
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <button type="submit" className="btn btn-primary sb-btn w-100 mb-3" disabled={submitting}>
                {submitting ? 'Generating Token...' : 'Send Reset Instructions'}
              </button>
            </form>
          )}

          {stage === 'reset' && (
            <form onSubmit={handleResetPassword}>
              <FormField
                id="reset-token"
                label="Reset token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
              <PasswordInput
                id="reset-new-password"
                label="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                hint="Minimum 8 characters."
                autoComplete="new-password"
                required
              />
              <PasswordInput
                id="reset-confirm-password"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <button type="submit" className="btn btn-primary sb-btn w-100 mb-3" disabled={submitting}>
                {submitting ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="text-center">
            <Link to="/login" className="fw-semibold">
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
