import { Link, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Camera,
  Captions,
  Hand,
  Mic,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { AccessibilityToolbar } from '../components/accessibility/AccessibilityToolbar';
import { useAuth } from '../context/authContextInstance';

export function LandingPage() {
  const { isAuthenticated, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const handleTryDemo = () => {
    enterDemoMode();
    navigate('/conversation');
  };

  return (
    <div className="d-flex flex-column gap-4 pb-3">
      <div className="d-flex justify-content-end">
        <AccessibilityToolbar compact />
      </div>

      {/* Hero Section */}
      <section className="sb-hero-panel p-4 p-md-5" aria-labelledby="hero-heading">
        <div className="row align-items-center g-4">
          <div className="col-lg-7">
            <span className="sb-pill-badge mb-3">
              <Accessibility size={16} aria-hidden="true" />
              Accessible Two-Way Communication
            </span>

            <h1 id="hero-heading" className="display-5 fw-bold mb-3">
              Communication without barriers
            </h1>

            <p className="lead text-muted mb-4">
              SignBridge AI helps Deaf, hard-of-hearing, and hearing people converse naturally
              through real-time <strong>Sign-to-Speech</strong> and <strong>Speech-to-Sign</strong>{' '}
              translation, with live captions and customizable accessibility controls.
            </p>

            <div className="d-flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-primary btn-lg sb-btn px-4"
                onClick={handleTryDemo}
              >
                <Sparkles size={20} aria-hidden="true" />
                Try Demo
              </button>

              {isAuthenticated ? (
                <Link to="/dashboard" className="btn btn-outline-primary btn-lg sb-btn px-4">
                  Open Dashboard
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="btn btn-outline-primary btn-lg sb-btn px-4">
                    Sign Up Free
                  </Link>
                  <Link to="/login" className="btn btn-light btn-lg sb-btn px-4 border">
                    Login
                  </Link>
                </>
              )}
            </div>

            <p className="small text-muted mt-3 mb-0">
              No account needed for <strong>Try Demo</strong> — start testing two-way communication right away.
            </p>
          </div>

          <div className="col-lg-5">
            <div className="sb-card p-4 text-center" aria-hidden="true">
              <svg
                viewBox="0 0 360 240"
                className="w-100"
                style={{ maxHeight: '240px' }}
                role="img"
                aria-label="Illustration of two people communicating using sign language and speech"
              >
                <defs>
                  <linearGradient id="heroGrad" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
                <rect x="8" y="8" width="344" height="224" rx="22" fill="#f5f3ff" stroke="#ddd6fe" strokeWidth="2" />
                {/* Person 1 (Signing) */}
                <circle cx="96" cy="96" r="28" fill="#4f46e5" />
                <path d="M52 192 C52 148, 140 148, 140 192" fill="#6366f1" />
                <circle cx="136" cy="118" r="12" fill="#fde68a" stroke="#4f46e5" strokeWidth="3" />
                <rect x="44" y="26" width="106" height="32" rx="16" fill="#ffffff" stroke="#c7d2fe" strokeWidth="2" />
                <text x="97" y="47" textAnchor="middle" fill="#3730a3" fontSize="13" fontWeight="700">
                  ISL Sign
                </text>

                {/* Bridge Arrows */}
                <path d="M156 96 L204 96" stroke="url(#heroGrad)" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 6" />
                <circle cx="180" cy="96" r="16" fill="url(#heroGrad)" />
                <text x="180" y="101" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
                  ⇄
                </text>

                {/* Person 2 (Speech / Text) */}
                <circle cx="264" cy="96" r="28" fill="#7c3aed" />
                <path d="M220 192 C220 148, 308 148, 308 192" fill="#8b5cf6" />
                <rect x="210" y="26" width="106" height="32" rx="16" fill="#ffffff" stroke="#ddd6fe" strokeWidth="2" />
                <text x="263" y="47" textAnchor="middle" fill="#5b21b6" fontSize="13" fontWeight="700">
                  Speech + Text
                </text>
              </svg>
              <div className="d-flex justify-content-center gap-2 mt-2 flex-wrap">
                <span className="sb-pill-badge">
                  <Hand size={14} />
                  Sign to Speech
                </span>
                <span className="sb-pill-badge">
                  <Volume2 size={14} />
                  Speech to Sign
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section aria-labelledby="features-heading">
        <h2 id="features-heading" className="h4 fw-bold mb-3">
          Built around accessibility and clarity
        </h2>
        <div className="row g-3">
          <div className="col-md-6 col-lg-3">
            <article className="sb-card p-4 h-100">
              <Camera size={26} className="text-primary mb-3" aria-hidden="true" />
              <h3 className="h6 fw-bold">Sign-to-Speech</h3>
              <p className="small text-muted mb-0">
                Perform supported Indian Sign Language signs, verify recognized text, and play spoken audio.
              </p>
            </article>
          </div>
          <div className="col-md-6 col-lg-3">
            <article className="sb-card p-4 h-100">
              <Mic size={26} className="text-primary mb-3" aria-hidden="true" />
              <h3 className="h6 fw-bold">Speech-to-Sign</h3>
              <p className="small text-muted mb-0">
                Speak or type in English or Tamil and watch the animated sign avatar replay every phrase.
              </p>
            </article>
          </div>
          <div className="col-md-6 col-lg-3">
            <article className="sb-card p-4 h-100">
              <Captions size={26} className="text-primary mb-3" aria-hidden="true" />
              <h3 className="h6 fw-bold">Usable Without Audio</h3>
              <p className="small text-muted mb-0">
                Clear captions, visual hardware badges, high contrast, and adjustable text sizes everywhere.
              </p>
            </article>
          </div>
          <div className="col-md-6 col-lg-3">
            <article className="sb-card p-4 h-100">
              <ShieldCheck size={26} className="text-primary mb-3" aria-hidden="true" />
              <h3 className="h6 fw-bold">Privacy-First Design</h3>
              <p className="small text-muted mb-0">
                Camera frames and mic audio are never saved by default; only text history you confirm is stored.
              </p>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
