import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Clock,
  Mic,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AccessibilityToolbar } from '../components/accessibility/AccessibilityToolbar';
import { AlertBanner } from '../components/common/AlertBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { useAccessibility } from '../context/accessibilityContextInstance';
import { useAuth } from '../context/authContextInstance';
import { conversationService } from '../services/conversationService';

export function DashboardPage() {
  const { user, isAuthenticated, isDemoMode, enterDemoMode } = useAuth();
  const { preferences } = useAccessibility();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(isAuthenticated);
  const [historyError, setHistoryError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;

    conversationService
      .list()
      .then((items) => {
        if (active) {
          setConversations(items || []);
          setHistoryError('');
        }
      })
      .catch((err) => {
        if (active) {
          setHistoryError(err.message || 'Could not load your recent conversations.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadingHistory(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, reloadTick]);

  const handleRefreshHistory = () => {
    setLoadingHistory(true);
    setReloadTick((prev) => prev + 1);
  };

  const handleDeleteOne = async (id) => {
    try {
      await conversationService.remove(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setHistoryError(err.message || 'Could not delete conversation.');
    }
  };

  const handleClearAll = async () => {
    setClearModalOpen(false);
    try {
      await conversationService.clearAll();
      setConversations([]);
    } catch (err) {
      setHistoryError(err.message || 'Could not clear conversation history.');
    }
  };

  const startConversation = (mode) => {
    if (!isAuthenticated && !isDemoMode) {
      enterDemoMode();
    }
    navigate(`/conversation?mode=${mode}`);
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Welcome Banner */}
      <section className="sb-hero-panel p-4 p-md-5" aria-labelledby="dashboard-welcome">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <span className="sb-pill-badge mb-2">
              {isAuthenticated ? 'Signed-In Profile' : 'Guest / Try Demo'}
            </span>
            <h1 id="dashboard-welcome" className="h2 fw-bold mb-1">
              {isAuthenticated ? `Welcome back, ${user?.fullName}` : 'Welcome to SignBridge AI'}
            </h1>
            {isAuthenticated ? (
              <p className="text-muted mb-0">
                <strong>{user?.email}</strong> · Profile: <strong>{user?.userType}</strong> ·
                Preferred language: <strong>{user?.preferredLanguage}</strong> · Voice output:{' '}
                <strong>{preferences.voiceOutputLanguage}</strong>
              </p>
            ) : (
              <p className="text-muted mb-0">
                Create an account or log in to view your profile and saved conversations, or try the live demo right away.
              </p>
            )}
          </div>

          <div className="d-flex flex-wrap gap-2">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary sb-btn px-4"
                  onClick={() => startConversation('sign-to-speech')}
                >
                  Start Conversation
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <Link to="/preferences" className="btn btn-outline-primary sb-btn">
                  <SlidersHorizontal size={18} aria-hidden="true" />
                  Profile &amp; Settings
                </Link>
              </>
            ) : (
              <>
                <Link to="/signup" className="btn btn-primary sb-btn px-4">
                  Create Account
                </Link>
                <Link to="/login" className="btn btn-outline-primary sb-btn px-4">
                  Login
                </Link>
                <button
                  type="button"
                  className="btn btn-light sb-btn border"
                  onClick={() => startConversation('sign-to-speech')}
                >
                  <Sparkles size={18} aria-hidden="true" />
                  Try Demo
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <AccessibilityToolbar />

      {/* Communication Mode Cards */}
      <section aria-labelledby="modes-heading">
        <h2 id="modes-heading" className="h4 fw-bold mb-3">
          Choose a communication mode
        </h2>
        <div className="row g-4">
          <div className="col-md-6">
            <div className="sb-card sb-card-interactive p-4 h-100 d-flex flex-column">
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="sb-brand-badge" style={{ width: '3rem', height: '3rem' }}>
                  <Camera size={22} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="h5 fw-bold mb-0">Sign to Speech</h3>
                  <span className="small text-muted">Camera + ISL Signs → Text &amp; Voice</span>
                </div>
              </div>
              <p className="text-muted flex-grow-1">
                Use your camera to perform supported Indian Sign Language signs, review or edit
                the recognized text, and play natural speech aloud.
              </p>
              <button
                type="button"
                className="btn btn-primary sb-btn w-100"
                onClick={() => startConversation('sign-to-speech')}
              >
                Open Sign to Speech
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="col-md-6">
            <div className="sb-card sb-card-interactive p-4 h-100 d-flex flex-column">
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="sb-brand-badge" style={{ width: '3rem', height: '3rem' }}>
                  <Mic size={22} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="h5 fw-bold mb-0">Speech to Sign</h3>
                  <span className="small text-muted">Microphone or Text → ISL Sign Avatar</span>
                </div>
              </div>
              <p className="text-muted flex-grow-1">
                Speak into your microphone (or type manually if preferred) in English or Tamil and
                display animated ISL sign sequences for clear visual understanding.
              </p>
              <button
                type="button"
                className="btn btn-outline-primary sb-btn w-100"
                onClick={() => startConversation('speech-to-sign')}
              >
                Open Speech to Sign
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Conversations */}
      <section className="sb-card p-4" aria-labelledby="history-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Clock size={20} className="text-primary" aria-hidden="true" />
            <h2 id="history-heading" className="h5 fw-bold mb-0">
              Recent Conversations
            </h2>
          </div>

          {isAuthenticated && conversations.length > 0 && (
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
                onClick={handleRefreshHistory}
              >
                <RefreshCw size={14} className="me-1" aria-hidden="true" />
                Refresh
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm rounded-pill px-3"
                onClick={() => setClearModalOpen(true)}
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="p-4 rounded-4 text-center" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
            <Sparkles size={24} className="text-primary mb-2" aria-hidden="true" />
            <p className="fw-semibold mb-1">You are exploring in Try Demo mode</p>
            <p className="small text-muted mb-3">
              Conversation history is saved only when you sign in to an account.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Link to="/signup" className="btn btn-primary btn-sm sb-btn px-3">
                Sign Up to Save History
              </Link>
              <Link to="/login" className="btn btn-outline-primary btn-sm sb-btn px-3">
                Login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <AlertBanner variant="danger" message={historyError} onClose={() => setHistoryError('')} />

            {loadingHistory ? (
              <div className="text-center py-4" role="status">
                <div className="spinner-border text-primary mb-2" aria-hidden="true" />
                <p className="small text-muted mb-0">Loading conversations...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 rounded-4 text-center" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
                <p className="fw-semibold mb-1">No saved conversations yet</p>
                <p className="small text-muted mb-0">
                  Start a Sign-to-Speech or Speech-to-Sign conversation and save turns you want to keep.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="border rounded-4 p-3 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2"
                  >
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span className="badge text-bg-primary rounded-pill">
                          {conv.conversationType === 'SIGN_TO_SPEECH' ? 'Sign → Speech' : 'Speech → Sign'}
                        </span>
                        <span className="small text-muted">
                          {conv.sourceLanguage} → {conv.targetLanguage}
                        </span>
                        <span className="small text-muted">
                          · {new Date(conv.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mb-0 fw-medium">
                        {conv.messages?.[0]?.translatedText || conv.messages?.[0]?.recognizedText || 'Conversation turn'}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm align-self-start align-self-sm-center"
                      onClick={() => handleDeleteOne(conv.id)}
                      aria-label="Delete conversation"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <ConfirmModal
        isOpen={clearModalOpen}
        title="Clear all conversation history?"
        description="This permanently deletes all saved text conversation records from your account."
        confirmLabel="Clear History"
        confirmVariant="danger"
        onConfirm={handleClearAll}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
}
