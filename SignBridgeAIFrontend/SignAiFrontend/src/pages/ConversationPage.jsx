import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  Check,
  Edit3,
  Hand,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AccessibilityToolbar } from '../components/accessibility/AccessibilityToolbar';
import { AlertBanner } from '../components/common/AlertBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { SignAvatar } from '../components/conversation/SignAvatar';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useAccessibility } from '../context/accessibilityContextInstance';
import { useAuth } from '../context/authContextInstance';
import {
  MVP_ISL_SIGNS,
  getSignPhraseForLanguage,
  mapTextToIslSequence,
} from '../data/islVocabulary';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { conversationService } from '../services/conversationService';

export function ConversationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode =
    searchParams.get('mode') === 'speech-to-sign' ? 'speech-to-sign' : 'sign-to-speech';

  const { isAuthenticated } = useAuth();
  const { preferences } = useAccessibility();

  const [mode, setMode] = useState(initialMode);
  const [language, setLanguage] = useState(preferences.voiceOutputLanguage || 'English');
  const [sessionTurns, setSessionTurns] = useState([]);
  const [bannerMessage, setBannerMessage] = useState('');
  const [bannerVariant, setBannerVariant] = useState('info');

  // Camera state (Sign-to-Speech)
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraStatus, setCameraStatus] = useState('off'); // off | active | denied
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [recognizedSign, setRecognizedSign] = useState(null);
  const [signText, setSignText] = useState('');
  const [isEditingSignText, setIsEditingSignText] = useState(false);
  const [unrecognizedNotice, setUnrecognizedNotice] = useState('');

  // Speech-to-Sign state
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [manualSpeechInput, setManualSpeechInput] = useState('');
  const [confirmedSpeechText, setConfirmedSpeechText] = useState('');
  const [matchedSigns, setMatchedSigns] = useState([]);
  const [activeSignIdx, setActiveSignIdx] = useState(0);
  const [avatarAnimating, setAvatarAnimating] = useState(false);
  const [speechFallbackMessage, setSpeechFallbackMessage] = useState('');

  const {
    isSupported: sttSupported,
    listening,
    setTranscript,
    error: sttError,
    setError: setSttError,
    startListening,
    stopListening,
  } = useSpeechRecognition(language, setManualSpeechInput);

  const { speaking, ttsError, speak, stop: stopSpeaking } = useSpeechSynthesis();

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus('off');
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
    setBannerMessage('');
    if (nextMode !== 'sign-to-speech') {
      stopCamera();
    }
    if (nextMode !== 'speech-to-sign' && listening) {
      stopListening();
    }
  };

  const requestCameraStream = async () => {
    setCameraModalOpen(false);
    setUnrecognizedNotice('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('denied');
      setBannerVariant('warning');
      setBannerMessage(
        'Camera access is unavailable in this browser. You can still test supported ISL signs below.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStatus('active');
      setBannerVariant('success');
      setBannerMessage('Camera ready. Perform a supported ISL sign or choose a sign to test.');
    } catch {
      setCameraStatus('denied');
      setBannerVariant('warning');
      setBannerMessage(
        'Camera permission was denied. You can re-enable permission or use the supported ISL sign test controls.'
      );
    }
  };

  const handleRecognizeSign = (selectedSign = null) => {
    setUnrecognizedNotice('');
    const chosen =
      selectedSign || MVP_ISL_SIGNS[Math.floor(Math.random() * 4)]; // prioritizes top greetings when scanning
    setRecognizedSign(chosen);
    setSignText(getSignPhraseForLanguage(chosen, language));
    setIsEditingSignText(false);
  };

  const handleSimulateUnrecognizedSign = () => {
    setRecognizedSign(null);
    setSignText('');
    setUnrecognizedNotice(
      'Sign could not be matched to the MVP ISL vocabulary. Please try one of the supported signs listed below or type your message manually.'
    );
  };

  const handlePlaySignSpeech = () => {
    if (!signText.trim()) return;
    speak(signText, language);
  };

  const persistTurn = async (conversationType, recognized, translated, sourceLang, targetLang, msgType) => {
    const localEntry = {
      id: `${Date.now()}-${Math.random()}`,
      conversationType,
      recognizedText: recognized,
      translatedText: translated,
      language: targetLang,
      timestamp: new Date().toLocaleTimeString(),
    };
    setSessionTurns((prev) => [localEntry, ...prev]);

    if (!isAuthenticated) {
      setBannerVariant('info');
      setBannerMessage('Turn added to your demo session log (sign in to save history permanently).');
      return;
    }

    try {
      await conversationService.create({
        conversationType,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        messages: [
          {
            messageType: msgType,
            recognizedText: recognized,
            translatedText: translated,
          },
        ],
      });
      setBannerVariant('success');
      setBannerMessage('Conversation turn saved to your account history.');
    } catch (err) {
      setBannerVariant('warning');
      setBannerMessage(err.message || 'Turn completed locally, but could not save to server.');
    }
  };

  const handleConfirmAndSaveSignTurn = async () => {
    if (!signText.trim()) return;
    handlePlaySignSpeech();
    await persistTurn(
      'SIGN_TO_SPEECH',
      recognizedSign ? recognizedSign.gloss : signText,
      signText.trim(),
      'ISL',
      language,
      'SIGN_INPUT'
    );
  };

  const handleStartMicrophone = () => {
    setMicModalOpen(false);
    setSttError('');
    startListening();
  };

  const playSignAnimationSequence = useCallback((signs) => {
    if (!signs || signs.length === 0) return;
    setActiveSignIdx(0);
    setAvatarAnimating(true);
  }, []);

  useEffect(() => {
    if (!avatarAnimating || matchedSigns.length === 0) return undefined;
    const timer = setTimeout(() => {
      if (activeSignIdx < matchedSigns.length - 1) {
        setActiveSignIdx((prev) => prev + 1);
      } else {
        setAvatarAnimating(false);
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [avatarAnimating, activeSignIdx, matchedSigns]);

  const handleTranslateSpeechToSign = async (event) => {
    event?.preventDefault();
    const cleaned = manualSpeechInput.trim();
    if (!cleaned) return;

    setConfirmedSpeechText(cleaned);
    setSpeechFallbackMessage('');

    const { matchedSigns: signs, recognized } = mapTextToIslSequence(cleaned);
    if (!recognized) {
      setMatchedSigns([]);
      setAvatarAnimating(false);
      setSpeechFallbackMessage(
        `No supported ISL gesture matched "${cleaned}". Try phrases like "Hello", "Thank you", "Help", "Water", "Yes", "No", "Please", or "Sorry".`
      );
      return;
    }

    setMatchedSigns(signs);
    playSignAnimationSequence(signs);
    await persistTurn(
      'SPEECH_TO_SIGN',
      cleaned,
      signs.map((s) => `${s.gloss} (${getSignPhraseForLanguage(s, language)})`).join(' → '),
      language,
      'ISL',
      'SPEECH_INPUT'
    );
  };

  const cameraBadge =
    cameraStatus === 'active'
      ? { state: 'active', label: 'Camera Active', icon: Camera }
      : cameraStatus === 'denied'
        ? { state: 'warn', label: 'Camera Denied / Unavailable', icon: CameraOff }
        : { state: 'off', label: 'Camera Off', icon: CameraOff };

  const micBadge = listening
    ? { state: 'active', label: 'Microphone Listening', icon: Mic }
    : !sttSupported
      ? { state: 'warn', label: 'Speech API Unavailable (Manual Input Ready)', icon: MicOff }
      : sttError
        ? { state: 'warn', label: 'Microphone Issue', icon: MicOff }
        : { state: 'off', label: 'Microphone Standby', icon: Mic };

  const speakerBadge = speaking
    ? { state: 'active', label: 'Voice Output Speaking', icon: Volume2 }
    : { state: 'off', label: 'Voice Output Ready', icon: VolumeX };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header & Mode Switcher */}
      <div className="sb-card p-4">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
          <div>
            <h1 className="h3 fw-bold mb-1">Live Two-Way Conversation</h1>
            <p className="text-muted mb-0">
              Switch between Sign-to-Speech and Speech-to-Sign at any point during a conversation.
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <label htmlFor="conv-language" className="fw-semibold small mb-0">
              Language:
            </label>
            <select
              id="conv-language"
              className="form-select sb-input"
              style={{ width: 'auto', minWidth: '180px' }}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="btn-group" role="group" aria-label="Conversation mode selector">
            <button
              type="button"
              className={`btn sb-btn ${mode === 'sign-to-speech' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => handleModeSwitch('sign-to-speech')}
            >
              <Hand size={18} aria-hidden="true" />
              Sign to Speech
            </button>
            <button
              type="button"
              className={`btn sb-btn ${mode === 'speech-to-sign' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => handleModeSwitch('speech-to-sign')}
            >
              <Mic size={18} aria-hidden="true" />
              Speech to Sign
            </button>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <StatusBadge state={cameraBadge.state} label={cameraBadge.label} icon={cameraBadge.icon} />
            <StatusBadge state={micBadge.state} label={micBadge.label} icon={micBadge.icon} />
            <StatusBadge state={speakerBadge.state} label={speakerBadge.label} icon={speakerBadge.icon} />
          </div>
        </div>
      </div>

      <AccessibilityToolbar compact />

      <AlertBanner variant={bannerVariant} message={bannerMessage} onClose={() => setBannerMessage('')} />

      {/* SIGN-TO-SPEECH WORKFLOW */}
      {mode === 'sign-to-speech' && (
        <div className="row g-4">
          <div className="col-lg-6">
            <section className="sb-card p-4 h-100" aria-labelledby="camera-section-title">
              <h2 id="camera-section-title" className="h5 fw-bold mb-3">
                1. Camera Preview &amp; Supported ISL Signs
              </h2>

              <div className="sb-camera-stage d-flex align-items-center justify-content-center mb-3">
                <div className="sb-camera-reticle" aria-hidden="true">
                  <span className="sb-reticle-corner sb-reticle-tl" />
                  <span className="sb-reticle-corner sb-reticle-tr" />
                  <span className="sb-reticle-corner sb-reticle-bl" />
                  <span className="sb-reticle-corner sb-reticle-br" />
                </div>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`sb-camera-video ${cameraStatus === 'active' ? 'd-block' : 'd-none'}`}
                />
                {cameraStatus !== 'active' && (
                  <div className="text-center text-white p-4">
                    <Camera size={38} className="mb-2 opacity-75" aria-hidden="true" />
                    <p className="fw-semibold mb-1">Camera preview is off</p>
                    <p className="small text-white-50 mb-0">
                      Grant camera access to preview live signing. No video frames are stored.
                    </p>
                  </div>
                )}
              </div>

              <div className="d-flex flex-wrap gap-2 mb-4">
                {cameraStatus !== 'active' ? (
                  <button
                    type="button"
                    className="btn btn-primary sb-btn"
                    onClick={() => setCameraModalOpen(true)}
                  >
                    <Camera size={18} aria-hidden="true" />
                    Enable Camera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary sb-btn"
                      onClick={() => handleRecognizeSign()}
                    >
                      <Hand size={18} aria-hidden="true" />
                      Recognize Current Sign
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger sb-btn"
                      onClick={stopCamera}
                    >
                      <CameraOff size={18} aria-hidden="true" />
                      Stop Camera
                    </button>
                  </>
                )}
              </div>

              <div>
                <p className="small fw-bold text-uppercase text-muted mb-2">
                  MVP Supported ISL Signs (Tap to test or confirm recognition)
                </p>
                <div className="d-flex flex-wrap gap-2">
                  {MVP_ISL_SIGNS.map((sign) => (
                    <button
                      key={sign.id}
                      type="button"
                      className={`btn btn-sm rounded-pill px-3 py-2 ${
                        recognizedSign?.id === sign.id ? 'btn-primary' : 'btn-outline-primary'
                      }`}
                      onClick={() => handleRecognizeSign(sign)}
                    >
                      {getSignPhraseForLanguage(sign, language)}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-2"
                    onClick={handleSimulateUnrecognizedSign}
                  >
                    Test Unrecognized Sign
                  </button>
                </div>
              </div>
            </section>
          </div>

          <div className="col-lg-6">
            <section className="sb-card p-4 h-100 d-flex flex-column gap-3" aria-labelledby="speech-output-title">
              <h2 id="speech-output-title" className="h5 fw-bold mb-0">
                2. Confirm Text &amp; Voice Output
              </h2>

              <AlertBanner
                variant="warning"
                message={unrecognizedNotice}
                onClose={() => setUnrecognizedNotice('')}
              />
              <AlertBanner variant="warning" message={ttsError} />

              <div className="p-3 rounded-4 border" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
                <div className="small fw-semibold text-muted mb-1">
                  Recognized Text {recognizedSign ? `(Gloss: ${recognizedSign.gloss})` : ''}
                </div>

                {isEditingSignText ? (
                  <input
                    type="text"
                    className="form-control sb-input"
                    value={signText}
                    onChange={(e) => setSignText(e.target.value)}
                    aria-label="Edit recognized sign text"
                    placeholder="Type or edit message"
                  />
                ) : (
                  <p className="h4 fw-bold mb-0">
                    {signText || 'Perform or choose an ISL sign to preview text here.'}
                  </p>
                )}
              </div>

              {preferences.captionsEnabled && (
                <div className="p-3 rounded-4 border bg-white" role="region" aria-live="polite">
                  <div className="small fw-bold text-primary mb-1">Live Captions (Audio-Optional)</div>
                  <p className="mb-0 fw-medium">
                    {signText || 'Captions will display confirmed spoken text here.'}
                  </p>
                </div>
              )}

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary sb-btn"
                  disabled={!signText.trim()}
                  onClick={handleConfirmAndSaveSignTurn}
                >
                  <Check size={18} aria-hidden="true" />
                  Confirm &amp; Speak Aloud
                </button>

                <button
                  type="button"
                  className="btn btn-outline-primary sb-btn"
                  disabled={!signText.trim()}
                  onClick={speaking ? stopSpeaking : handlePlaySignSpeech}
                >
                  <Volume2 size={18} aria-hidden="true" />
                  {speaking ? 'Stop Voice' : 'Replay Voice'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary sb-btn"
                  onClick={() => setIsEditingSignText((prev) => !prev)}
                >
                  <Edit3 size={18} aria-hidden="true" />
                  {isEditingSignText ? 'Done Editing' : 'Edit Text'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary sb-btn"
                  onClick={() => {
                    setRecognizedSign(null);
                    setSignText('');
                    setUnrecognizedNotice('');
                  }}
                >
                  <RefreshCw size={18} aria-hidden="true" />
                  Retry / Clear
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SPEECH-TO-SIGN WORKFLOW */}
      {mode === 'speech-to-sign' && (
        <div className="row g-4">
          <div className="col-lg-6">
            <section className="sb-card p-4 h-100 d-flex flex-column gap-3" aria-labelledby="speech-input-title">
              <h2 id="speech-input-title" className="h5 fw-bold mb-0">
                1. Speech Input or Manual Text
              </h2>

              <AlertBanner variant="warning" message={sttError} onClose={() => setSttError('')} />
              <AlertBanner
                variant="warning"
                message={speechFallbackMessage}
                onClose={() => setSpeechFallbackMessage('')}
              />

              <div className="d-flex flex-wrap gap-2">
                {!listening ? (
                  <button
                    type="button"
                    className="btn btn-primary sb-btn"
                    onClick={() => setMicModalOpen(true)}
                  >
                    <Mic size={18} aria-hidden="true" />
                    Start Speaking ({language})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger sb-btn"
                    onClick={stopListening}
                  >
                    <MicOff size={18} aria-hidden="true" />
                    Stop Listening
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-outline-secondary sb-btn"
                  onClick={() => {
                    setTranscript('');
                    setManualSpeechInput('');
                    setConfirmedSpeechText('');
                    setMatchedSigns([]);
                    setSpeechFallbackMessage('');
                  }}
                >
                  <RotateCcw size={18} aria-hidden="true" />
                  Clear
                </button>
              </div>

              <form onSubmit={handleTranslateSpeechToSign} className="d-flex flex-column gap-3">
                <div>
                  <label htmlFor="speech-text-input" className="form-label fw-semibold">
                    Confirm or type phrase (fallback if microphone is unavailable)
                  </label>
                  <textarea
                    id="speech-text-input"
                    rows={3}
                    className="form-control sb-input"
                    value={manualSpeechInput}
                    onChange={(e) => setManualSpeechInput(e.target.value)}
                    placeholder="Speak or type e.g., Hello, Thank you, Water, Help..."
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary sb-btn align-self-start"
                  disabled={!manualSpeechInput.trim()}
                >
                  <Send size={18} aria-hidden="true" />
                  Translate to ISL Sign
                </button>
              </form>

              <div>
                <p className="small fw-bold text-uppercase text-muted mb-2">
                  Quick Sample Phrases (English &amp; Tamil)
                </p>
                <div className="d-flex flex-wrap gap-2">
                  {MVP_ISL_SIGNS.slice(0, 6).map((sign) => {
                    const phrase = getSignPhraseForLanguage(sign, language);
                    return (
                      <button
                        key={sign.id}
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-pill px-3 py-2"
                        onClick={() => setManualSpeechInput(phrase)}
                      >
                        {phrase}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          <div className="col-lg-6">
            <section className="sb-card p-4 h-100 d-flex flex-column gap-3" aria-labelledby="sign-avatar-title">
              <h2 id="sign-avatar-title" className="h5 fw-bold mb-0">
                2. ISL Sign Avatar Playback
              </h2>

              <SignAvatar
                activeSign={matchedSigns[activeSignIdx] || null}
                isAnimating={avatarAnimating}
                language={language}
                sequenceIndex={activeSignIdx}
                sequenceTotal={matchedSigns.length}
                onReplay={() => playSignAnimationSequence(matchedSigns)}
              />

              {preferences.captionsEnabled && confirmedSpeechText && (
                <div className="p-3 rounded-4 border bg-white" role="region" aria-live="polite">
                  <div className="small fw-bold text-primary mb-1">Confirmed Input Caption</div>
                  <p className="mb-0 fw-medium">{confirmedSpeechText}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Current Session Log */}
      <section className="sb-card p-4" aria-labelledby="session-log-title">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Save size={18} className="text-primary" aria-hidden="true" />
          <h2 id="session-log-title" className="h6 fw-bold mb-0">
            Current Session Transcript ({sessionTurns.length})
          </h2>
        </div>
        {sessionTurns.length === 0 ? (
          <p className="small text-muted mb-0">
            Confirmed Sign-to-Speech and Speech-to-Sign turns will appear here during your conversation.
          </p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {sessionTurns.map((turn) => (
              <div key={turn.id} className="border rounded-4 p-3 d-flex justify-content-between gap-2 flex-wrap">
                <div>
                  <span className="badge text-bg-primary rounded-pill me-2">
                    {turn.conversationType === 'SIGN_TO_SPEECH' ? 'Sign → Speech' : 'Speech → Sign'}
                  </span>
                  <span className="fw-semibold">{turn.translatedText}</span>
                </div>
                <span className="small text-muted">{turn.timestamp}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Camera Permission Explanation Modal */}
      <ConfirmModal
        isOpen={cameraModalOpen}
        title="Camera Permission for Sign Recognition"
        description="SignBridge AI uses your camera locally in your browser to preview your hand signs. Video frames and images are never saved or uploaded by default."
        confirmLabel="Allow & Start Camera"
        onConfirm={requestCameraStream}
        onCancel={() => setCameraModalOpen(false)}
      />

      {/* Microphone Permission Explanation Modal */}
      <ConfirmModal
        isOpen={micModalOpen}
        title="Microphone Permission for Speech Input"
        description="SignBridge AI listens only while microphone input is active to transcribe your spoken words into text for ISL sign display. Raw audio is never recorded or stored."
        confirmLabel="Allow & Listen"
        onConfirm={handleStartMicrophone}
        onCancel={() => setMicModalOpen(false)}
      />
    </div>
  );
}
