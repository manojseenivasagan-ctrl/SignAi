import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Shield, UserPlus } from 'lucide-react';
import { AlertBanner } from '../components/common/AlertBanner';
import { FormField } from '../components/common/FormField';
import { PasswordInput } from '../components/common/PasswordInput';
import { SUPPORTED_LANGUAGES, USER_TYPES } from '../constants/languages';
import { useAuth } from '../context/authContextInstance';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'DEAF',
    preferredLanguage: 'English',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(null);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const validateClient = () => {
    const errors = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const response = await signup(form);
      setSignupSuccess(response);
    } catch (err) {
      setServerError(err.message || 'Unable to create your account.');
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (signupSuccess) {
    return (
      <div className="row justify-content-center py-2">
        <div className="col-md-8 col-lg-6">
          <div className="sb-card p-4 p-md-5 text-center">
            <div className="sb-brand-badge mx-auto mb-3" style={{ width: '3.5rem', height: '3.5rem' }}>
              <CheckCircle2 size={28} aria-hidden="true" />
            </div>
            <h1 className="h3 fw-bold mb-2">Welcome to SignBridge AI!</h1>
            <p className="text-muted mb-4">
              Your account for <strong>{signupSuccess.user?.email}</strong> has been created and you are signed in.
            </p>

            {signupSuccess.devVerificationToken && (
              <div className="alert alert-info text-start rounded-4 small mb-4">
                <div className="fw-bold mb-1">Email Verification (Demo Token)</div>
                <p className="mb-2">
                  You can verify your email anytime using the link below:
                </p>
                <Link
                  to={`/verify-email?token=${encodeURIComponent(signupSuccess.devVerificationToken)}`}
                  className="btn btn-sm btn-outline-primary rounded-pill"
                >
                  Verify Email Now
                </Link>
              </div>
            )}

            <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center">
              <button
                type="button"
                className="btn btn-primary sb-btn px-4"
                onClick={() => navigate('/preferences')}
              >
                Customize Accessibility Preferences
              </button>
              <button
                type="button"
                className="btn btn-outline-primary sb-btn px-4"
                onClick={() => navigate('/dashboard')}
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-2">
      <div className="col-md-9 col-lg-7 col-xl-6">
        <div className="sb-card p-4 p-md-5">
          <div className="mb-4">
            <span className="sb-pill-badge mb-2">
              <UserPlus size={15} aria-hidden="true" />
              Create Account
            </span>
            <h1 className="h3 fw-bold mb-1">Join SignBridge AI</h1>
            <p className="text-muted mb-0">
              Set up your communication preferences for a tailored experience.
            </p>
          </div>

          <AlertBanner variant="danger" message={serverError} onClose={() => setServerError('')} />

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="signup-fullname"
              label="Full name"
              value={form.fullName}
              onChange={handleChange('fullName')}
              error={fieldErrors.fullName}
              placeholder="e.g., Ananya Krishnan"
              autoComplete="name"
              required
            />

            <FormField
              id="signup-email"
              label="Email address"
              type="email"
              value={form.email}
              onChange={handleChange('email')}
              error={fieldErrors.email}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <div className="row g-3">
              <div className="col-sm-6">
                <FormField
                  id="signup-usertype"
                  label="Communication profile"
                  as="select"
                  value={form.userType}
                  onChange={handleChange('userType')}
                  error={fieldErrors.userType}
                  required
                >
                  {USER_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </FormField>
              </div>
              <div className="col-sm-6">
                <FormField
                  id="signup-language"
                  label="Preferred language"
                  as="select"
                  value={form.preferredLanguage}
                  onChange={handleChange('preferredLanguage')}
                  error={fieldErrors.preferredLanguage}
                  required
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </FormField>
              </div>
            </div>

            <PasswordInput
              id="signup-password"
              label="Password"
              value={form.password}
              onChange={handleChange('password')}
              error={fieldErrors.password}
              hint="Minimum 8 characters. Secured with BCrypt hashing."
              placeholder="Create a strong password"
              autoComplete="new-password"
              required
            />

            <PasswordInput
              id="signup-confirm-password"
              label="Confirm password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={fieldErrors.confirmPassword}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
            />

            <div className="p-3 rounded-4 mb-4 small" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
              <div className="d-flex align-items-start gap-2">
                <Shield size={18} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <strong>Privacy Notice:</strong> Your password is encrypted with BCrypt, and SignBridge AI
                  never stores camera video or microphone recordings. Only text conversation logs you save are stored.
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary sb-btn w-100 mb-3"
              disabled={submitting}
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-muted mb-0">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
