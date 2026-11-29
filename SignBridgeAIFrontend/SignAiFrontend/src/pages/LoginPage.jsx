import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { AlertBanner } from "../components/common/AlertBanner";
import { BrandLogo } from "../components/common/BrandLogo";
import { FormField } from "../components/common/FormField";
import { PasswordInput } from "../components/common/PasswordInput";
import { useAuth } from "../context/authContextInstance";

export function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || "/dashboard";

  const [form, setForm] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    const value =
      field === "rememberMe" ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.email.trim()) errors.email = "Please enter your email address.";
    if (!form.password) errors.password = "Please enter your password.";
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError("");
    try {
      await login(form);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setServerError(err.message || "Invalid email or password.");
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTryDemo = () => {
    enterDemoMode();
    navigate("/conversation");
  };

  return (
    <div className="row justify-content-center py-2">
      <div className="col-md-8 col-lg-6 col-xl-5">
        <div className="sb-card p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="mb-2">
              <BrandLogo />
            </div>
            <h1 className="h3 fw-bold mb-1">Welcome Back</h1>
            <p className="text-muted small mb-0">
              Sign in to access your profile, preferences, and conversation
              history.
            </p>
          </div>

          <AlertBanner
            variant="danger"
            message={serverError}
            onClose={() => setServerError("")}
          />

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="login-email"
              label="Email address"
              type="email"
              value={form.email}
              onChange={handleChange("email")}
              error={fieldErrors.email}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <PasswordInput
              id="login-password"
              label="Password"
              value={form.password}
              onChange={handleChange("password")}
              error={fieldErrors.password}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
              <div className="form-check">
                <input
                  id="login-remember"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.rememberMe}
                  onChange={handleChange("rememberMe")}
                />
                <label
                  htmlFor="login-remember"
                  className="form-check-label small"
                >
                  Remember me (30 days)
                </label>
              </div>
              <Link to="/forgot-password" className="small fw-semibold">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary sb-btn w-100 mb-3"
              disabled={submitting}
            >
              {submitting ? "Signing In..." : "Log In"}
              {!submitting && <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-outline-primary sb-btn w-100 mb-3"
            onClick={handleTryDemo}
          >
            Try Demo Without Login
          </button>

          <p className="text-center text-muted small mb-0">
            New to SignBridge AI?{" "}
            <Link to="/signup" className="fw-semibold">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
