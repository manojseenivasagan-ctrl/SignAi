import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Hand, Mic, Shield } from 'lucide-react';
import { AlertBanner } from '../components/common/AlertBanner';
import { BrandLogo } from '../components/common/BrandLogo';
import { FormField } from '../components/common/FormField';
import { PasswordInput } from '../components/common/PasswordInput';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useAuth } from '../context/authContextInstance';

const STEPS = [
  { id: 1, label: 'Account' },
  { id: 2, label: 'Profile' },
  { id: 3, label: 'Preferences' },
];

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'DEAF',
    preferredLanguage: 'Tamil',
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

  const validateStep1 = () => {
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

  const handleNextStep = () => {
    if (step === 1) {
      const errors = validateStep1();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
    }
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateStep1();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStep(1);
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
        if (err.fieldErrors.fullName || err.fieldErrors.email || err.fieldErrors.password) {
          setStep(1);
        }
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
              Your account for <strong>{signupSuccess.user?.email}</strong> is ready and you are signed in.
            </p>

            {signupSuccess.devVerificationToken && (
              <div className="alert alert-info text-start rounded-4 small mb-4">
                <div className="fw-bold mb-1">Optional Email Verification</div>
                <p className="mb-2">Verify your email in one click:</p>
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
                onClick={() => navigate('/dashboard')}
              >
                Go to Dashboard
              </button>
              <button
                type="button"
                className="btn btn-outline-primary sb-btn px-4"
                onClick={() => navigate('/preferences')}
              >
                Customize Preferences
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-2">
      <div className="col-md-9 col-lg-6 col-xl-5">
        <div className="sb-card p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="mb-2">
              <BrandLogo />
            </div>
            <h1 className="h3 fw-bold mb-1">Create Your Account</h1>
            <p className="text-muted small mb-0">
              Join SignBridge AI and communicate without barriers
            </p>
          </div>

          {/* 3-Step Visual Stepper matching public/4.png */}
          <div className="sb-stepper mb-4" aria-label="Signup progress">
            {STEPS.map((item, index) => {
              const isDone = step > item.id;
              const isActive = step === item.id;
              return (
                <div key={item.id} className="d-flex align-items-center flex-grow-1">
                  <div className="d-flex flex-column align-items-center" style={{ minWidth: '64px' }}>
                    <span className={`sb-step-circle ${isDone ? 'done' : isActive ? 'active' : ''}`}>
                      {isDone ? <Check size={15} aria-hidden="true" /> : item.id}
                    </span>
                    <span
                      className={`small mt-1 ${isActive || isDone ? 'fw-bold text-primary' : 'text-muted'}`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`sb-step-line mb-3 ${isDone ? 'done' : ''}`} />
                  )}
                </div>
              );
            })}
          </div>

          <AlertBanner variant="danger" message={serverError} onClose={() => setServerError('')} />

          <form onSubmit={handleSubmit} noValidate>
            {/* Step 1: Account Credentials */}
            {step === 1 && (
              <div>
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

                <button
                  type="button"
                  className="btn btn-primary sb-btn w-100 mt-2"
                  onClick={handleNextStep}
                >
                  Continue to Profile
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Step 2: Profile Selection ("I am a") */}
            {step === 2 && (
              <div>
                <p className="fw-bold mb-2">I am a</p>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <button
                      type="button"
                      className={`sb-choice-card h-100 ${
                        form.userType === 'DEAF' || form.userType === 'HARD_OF_HEARING' ? 'active' : ''
                      }`}
                      onClick={() => setForm((prev) => ({ ...prev, userType: 'DEAF' }))}
                    >
                      <Hand size={26} className="text-primary mb-2" aria-hidden="true" />
                      <div className="fw-bold small">Deaf / Hard-of-Hearing</div>
                    </button>
                  </div>

                  <div className="col-6">
                    <button
                      type="button"
                      className={`sb-choice-card h-100 ${form.userType === 'HEARING' ? 'active' : ''}`}
                      onClick={() => setForm((prev) => ({ ...prev, userType: 'HEARING' }))}
                    >
                      <Mic size={26} className="text-primary mb-2" aria-hidden="true" />
                      <div className="fw-bold small">Hearing User</div>
                    </button>
                  </div>
                </div>

                {(form.userType === 'DEAF' || form.userType === 'HARD_OF_HEARING') && (
                  <div className="d-flex gap-2 mb-4 justify-content-center">
                    <button
                      type="button"
                      className={`btn btn-sm rounded-pill px-3 ${
                        form.userType === 'DEAF' ? 'btn-primary' : 'btn-outline-primary'
                      }`}
                      onClick={() => setForm((prev) => ({ ...prev, userType: 'DEAF' }))}
                    >
                      Deaf
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm rounded-pill px-3 ${
                        form.userType === 'HARD_OF_HEARING' ? 'btn-primary' : 'btn-outline-primary'
                      }`}
                      onClick={() => setForm((prev) => ({ ...prev, userType: 'HARD_OF_HEARING' }))}
                    >
                      Hard-of-Hearing
                    </button>
                  </div>
                )}

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary sb-btn"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary sb-btn flex-grow-1"
                    onClick={handleNextStep}
                  >
                    Continue to Language
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Language & Privacy */}
            {step === 3 && (
              <div>
                <FormField
                  id="signup-language"
                  label="Preferred Language"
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

                <div className="p-3 rounded-4 mb-4 small" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
                  <div className="d-flex align-items-start gap-2">
                    <Shield size={18} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <strong>Privacy Notice:</strong> Your password is encrypted with BCrypt, and
                      camera video or microphone recordings are never stored by default.
                    </div>
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary sb-btn"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary sb-btn flex-grow-1"
                    disabled={submitting}
                  >
                    {submitting ? 'Creating Account...' : 'Create Account'}
                    {!submitting && <ArrowRight size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-center text-muted small mt-4 mb-0">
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
