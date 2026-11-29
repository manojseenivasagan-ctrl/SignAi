import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Captions,
  CheckCircle2,
  HeartPulse,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AccessibilityToolbar } from "../components/accessibility/AccessibilityToolbar";
import { BrandLogo } from "../components/common/BrandLogo";
import { RevealOnScroll } from "../components/common/RevealOnScroll";
import { useAuth } from "../context/authContextInstance";

export function LandingPage() {
  const { isAuthenticated, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const handleTryDemo = (mode = "sign-to-speech") => {
    enterDemoMode();
    navigate(`/conversation?mode=${mode}`);
  };

  return (
    <div className="d-flex flex-column gap-5 pb-4">
      {/* Subtle Top Accessibility Bar */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="sb-pill-badge">
          <Captions size={15} aria-hidden="true" />
          Accessible in English &amp; Tamil
        </span>
        <AccessibilityToolbar compact />
      </div>

      {/* Hero Section (Inspired by public/1.png) */}
      <section
        className="sb-hero-panel p-4 p-lg-5"
        aria-labelledby="hero-heading"
      >
        <div className="row align-items-center g-4 g-lg-5">
          <div className="col-lg-6">
            <div className="mb-3">
              <BrandLogo size="lg" />
            </div>

            <h1 id="hero-heading" className="display-5 fw-bold mb-3">
              Breaking communication barriers between deaf and hearing people
            </h1>

            <p className="lead text-muted mb-4">
              A simple, two-way communication platform translating{" "}
              <strong>Sign Language ⇄ Voice &amp; Text</strong> in real time for
              hospitals, pharmacies, classrooms, and everyday life.
            </p>

            <div className="d-flex flex-wrap gap-3 mb-3">
              <button
                type="button"
                className="btn btn-primary btn-lg sb-btn px-4"
                onClick={() => handleTryDemo("sign-to-speech")}
              >
                Try Live Demo
              </button>

              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="btn btn-outline-primary btn-lg sb-btn px-4"
                >
                  Open Dashboard
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/signup"
                  className="btn btn-outline-primary btn-lg sb-btn px-4"
                >
                  Create Free Account
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              )}
            </div>

            {!isAuthenticated && (
              <p className="small text-muted mb-0">
                Already registered?{" "}
                <Link to="/login" className="fw-semibold">
                  Log in to your profile
                </Link>{" "}
                · Or test immediately with <strong>Try Live Demo</strong>.
              </p>
            )}
          </div>

          <div className="col-lg-6">
            <div className="sb-card p-2 p-sm-3 sb-float-image">
              <img
                src="/1.png"
                alt="SignBridge AI enabling sign language and voice conversation between two people"
                className="sb-showcase-img"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Two Core Workflows (Inspired by public/2.png and public/3.png) */}
      <section aria-labelledby="how-it-works-heading">
        <RevealOnScroll className="text-center mb-4">
          <h2 id="how-it-works-heading" className="h2 fw-bold mb-2">
            Two simple ways to communicate
          </h2>
          <p className="text-muted mb-0">
            Designed so anyone can understand and start using it in seconds.
          </p>
        </RevealOnScroll>

        <div className="row g-4">
          <div className="col-lg-6">
            <RevealOnScroll className="h-100" delayMs={60}>
              <article className="sb-card sb-card-interactive p-4 h-100 d-flex flex-column gap-3">
                <div>
                  <span className="sb-mode-pill mb-2">
                    <span className="sb-mode-pill-icon">
                      <Camera size={18} aria-hidden="true" />
                    </span>
                    Sign to Speech
                  </span>
                  <p className="text-muted mb-0">
                    Convert Indian Sign Language into clear text and spoken
                    audio in your preferred language.
                  </p>
                </div>

                <img
                  src="/2.png"
                  alt="Sign to Speech converting hand signs into spoken text such as I need medical help"
                  className="sb-showcase-img"
                />

                <ul className="list-unstyled small text-muted mb-0 d-flex flex-column gap-1">
                  <li className="d-flex align-items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="text-primary flex-shrink-0"
                      aria-hidden="true"
                    />
                    Live camera preview with one-tap sign confirmation &amp;
                    editing
                  </li>
                  <li className="d-flex align-items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="text-primary flex-shrink-0"
                      aria-hidden="true"
                    />
                    Instant voice output + visual captions (works without audio
                    too)
                  </li>
                </ul>

                <button
                  type="button"
                  className="btn btn-primary sb-btn mt-auto"
                  onClick={() => handleTryDemo("sign-to-speech")}
                >
                  Try Sign to Speech
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </article>
            </RevealOnScroll>
          </div>

          <div className="col-lg-6">
            <RevealOnScroll className="h-100" delayMs={180}>
              <article className="sb-card sb-card-interactive p-4 h-100 d-flex flex-column gap-3">
                <div>
                  <span className="sb-mode-pill mb-2">
                    <span className="sb-mode-pill-icon">
                      <Mic size={18} aria-hidden="true" />
                    </span>
                    Speech to Sign
                  </span>
                  <p className="text-muted mb-0">
                    Convert spoken or typed sentences into clear animated sign
                    language sequences.
                  </p>
                </div>

                <img
                  src="/3.png"
                  alt="Speech to Sign converting spoken words into an animated sign language avatar"
                  className="sb-showcase-img"
                />

                <ul className="list-unstyled small text-muted mb-0 d-flex flex-column gap-1">
                  <li className="d-flex align-items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="text-primary flex-shrink-0"
                      aria-hidden="true"
                    />
                    Supports English &amp; Tamil speech input with manual text
                    fallback
                  </li>
                  <li className="d-flex align-items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="text-primary flex-shrink-0"
                      aria-hidden="true"
                    />
                    Clear animated ISL avatar with replay controls
                  </li>
                </ul>

                <button
                  type="button"
                  className="btn btn-outline-primary sb-btn mt-auto"
                  onClick={() => handleTryDemo("speech-to-sign")}
                >
                  Try Speech to Sign
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </article>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* Real-World Healthcare (Inspired by public/5.png) */}
      {/* <RevealOnScroll>
        <section
          className="sb-card p-4 p-lg-5"
          aria-labelledby="impact-heading"
        >
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <span className="sb-pill-badge mb-2">
                <HeartPulse size={15} aria-hidden="true" />
                Built for Real-World Conversations
              </span>
              <h2 id="impact-heading" className="h3 fw-bold mb-3">
                Seamless communication in healthcare &amp; daily life
              </h2>
              <p className="text-muted mb-3">
                Whether explaining symptoms at a hospital desk, asking for
                medicine at a pharmacy, or setting your personal accessibility
                preferences in seconds, SignBridge AI keeps both speakers
                comfortable and understood.
              </p>

              <div className="d-flex flex-column gap-2 mb-4 small">
                <div className="d-flex align-items-center gap-2">
                  <ShieldCheck
                    size={18}
                    className="text-primary flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Privacy-first:</strong> Camera video &amp; mic audio
                    stay on your device
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <Captions
                    size={18}
                    className="text-primary flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Accessible by default:</strong> Large touch targets,
                    high contrast &amp; scalable text
                  </span>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <Link
                  to={isAuthenticated ? "/dashboard" : "/signup"}
                  className="btn btn-primary sb-btn"
                >
                  {isAuthenticated ? "Go to Dashboard" : "Get Started Free"}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-primary sb-btn"
                  onClick={() => handleTryDemo("sign-to-speech")}
                >
                  Launch Demo
                </button>
              </div>
            </div>

            <div className="col-lg-6">
              <img
                src="/5.png"
                alt="Seamless healthcare communication between a deaf patient and a doctor using SignBridge AI"
                className="sb-showcase-img sb-float-image"
              />
            </div>
          </div>
        </section>
      </RevealOnScroll> */}

      {/* Simple 3-Step Onboarding Showcase (Inspired by public/4.png) */}
      <RevealOnScroll delayMs={80}>
        <section
          className="sb-card p-4 p-lg-5"
          aria-labelledby="onboarding-heading"
        >
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-6 order-2 order-lg-1">
              <img
                src="/4.png"
                alt="Simple 3-step SignBridge AI mobile account, profile, and language setup"
                className="sb-showcase-img sb-float-image"
              />
            </div>

            <div className="col-lg-6 order-1 order-lg-2">
              <span className="sb-pill-badge mb-2">
                Ready in Under a Minute
              </span>
              <h2 id="onboarding-heading" className="h3 fw-bold mb-3">
                Personalized setup in 3 simple steps
              </h2>
              <p className="text-muted mb-4">
                Every user starts with a clean, guided setup tailored to how
                they prefer to communicate—on mobile or desktop.
              </p>

              <ol className="list-unstyled d-flex flex-column gap-3 mb-4">
                <li className="d-flex align-items-start gap-3">
                  <span className="sb-step-circle active flex-shrink-0">1</span>
                  <div>
                    <div className="fw-bold">Account</div>
                    <div className="small text-muted">
                      Sign up with name, email, and BCrypt-secured password.
                    </div>
                  </div>
                </li>
                <li className="d-flex align-items-start gap-3">
                  <span className="sb-step-circle active flex-shrink-0">2</span>
                  <div>
                    <div className="fw-bold">Profile</div>
                    <div className="small text-muted">
                      Choose Deaf / Hard-of-Hearing or Hearing User.
                    </div>
                  </div>
                </li>
                <li className="d-flex align-items-start gap-3">
                  <span className="sb-step-circle active flex-shrink-0">3</span>
                  <div>
                    <div className="fw-bold">Preferences</div>
                    <div className="small text-muted">
                      Pick Tamil, English, Hindi, or Telugu and live captions.
                    </div>
                  </div>
                </li>
              </ol>

              <Link
                to={isAuthenticated ? "/preferences" : "/signup"}
                className="btn btn-primary sb-btn"
              >
                {isAuthenticated
                  ? "Review Your Preferences"
                  : "Create Your Account"}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
