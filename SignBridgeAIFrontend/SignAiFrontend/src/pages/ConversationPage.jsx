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
import { predictSignFromVideoFrame } from '../services/signRecognitionService';

const MIC_PERMISSION_ACK_KEY = 'sb_mic_permission_ack';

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
  const [cameraDevices, setCameraDevices] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [recognizedSign, setRecognizedSign] = useState(null);
  const [signText, setSignText] = useState('');
  const [isEditingSignText, setIsEditingSignText] = useState(false);
  const [unrecognizedNotice, setUnrecognizedNotice] = useState('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [autoDetect, setAutoDetect] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const recognizingRef = useRef(false);
  const lastSpokenRef = useRef({ text: '', time: 0 });
  const speakingRef = useRef(false);

  // Speech-to-Sign state
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [manualSpeechInput, setManualSpeechInput] = useState('');
  const [confirmedSpeechText, setConfirmedSpeechText] = useState('');
  const [matchedSigns, setMatchedSigns] = useState([]);
  const [activeSignIdx, setActiveSignIdx] = useState(0);
  const [avatarAnimating, setAvatarAnimating] = useState(false);
  const [avatarPaused, setAvatarPaused] = useState(false);
  const [avatarMediaStage, setAvatarMediaStage] = useState('svg');
  const [speechGlossConfidence, setSpeechGlossConfidence] = useState(null);
  const [speechFallbackMessage, setSpeechFallbackMessage] = useState('');
  const autoTranslateTimerRef = useRef(null);
  const lastAutoTranslatedRef = useRef('');
  const translationRequestIdRef = useRef(0);
  const translateSpeechRef = useRef(null);
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const handleFinalTranscript = useCallback((spokenText) => {
    const cleaned = String(spokenText || '').trim();
    if (!cleaned) return;
    if (autoTranslateTimerRef.current) {
      clearTimeout(autoTranslateTimerRef.current);
      autoTranslateTimerRef.current = null;
    }
    setManualSpeechInput(cleaned);
    lastAutoTranslatedRef.current = `${languageRef.current}::${cleaned}`;
    translateSpeechRef.current?.(cleaned);
  }, []);

  const {
    isSupported: sttSupported,
    listening,
    transcribing,
    setTranscript,
    error: sttError,
    setError: setSttError,
    startListening,
    stopListening,
  } = useSpeechRecognition(language, setManualSpeechInput, handleFinalTranscript);

  const { speaking, ttsError, speak, stop: stopSpeaking } = useSpeechSynthesis();

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  const refreshCameraDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setCameraDevices(videoInputs);
      setSelectedCameraId((prev) => {
        if (prev && videoInputs.some((d) => d.deviceId === prev)) {
          return prev;
        }
        return videoInputs[0]?.deviceId || '';
      });
    } catch {
      // ignore enumeration errors
    }
  }, []);

  useEffect(() => {
    refreshCameraDevices();
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.addEventListener) return undefined;
    mediaDevices.addEventListener('devicechange', refreshCameraDevices);
    return () => {
      mediaDevices.removeEventListener('devicechange', refreshCameraDevices);
    };
  }, [refreshCameraDevices]);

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

  const requestCameraStream = async (overrideDeviceId = null) => {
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

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    const targetDeviceId =
      typeof overrideDeviceId === 'string' ? overrideDeviceId : selectedCameraId;
    const primaryConstraints = targetDeviceId
      ? { deviceId: { exact: targetDeviceId } }
      : true;

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: primaryConstraints,
          audio: false,
        });
      } catch (firstErr) {
        if (targetDeviceId && firstErr?.name !== 'NotAllowedError') {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw firstErr;
        }
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      const activeDeviceId = stream.getVideoTracks()[0]?.getSettings()?.deviceId;
      if (activeDeviceId) {
        setSelectedCameraId(activeDeviceId);
      }
      await refreshCameraDevices();
      setCameraStatus('active');
      setBannerVariant('success');
      setBannerMessage('Camera ready. Perform a supported ISL sign or choose a sign to test.');
    } catch (err) {
      setCameraStatus('denied');
      setBannerVariant('warning');
      const reason =
        err?.name === 'NotAllowedError'
          ? 'Camera permission is blocked in your browser. Click the site-permissions icon in the address bar to allow Camera access, then try again.'
          : err?.name === 'NotReadableError'
            ? 'The selected webcam is currently in use by another app or could not be opened. Close other camera apps or switch webcams.'
            : err?.name === 'NotFoundError'
              ? 'No webcam was detected by the browser. Check the USB connection and try again.'
              : `Unable to start camera (${err?.name || 'Error'}). You can switch cameras or use the supported ISL sign test controls.`;
      setBannerMessage(reason);
    }
  };

  const handleCameraDeviceChange = async (nextDeviceId) => {
    setSelectedCameraId(nextDeviceId);
    if (cameraStatus === 'active') {
      await requestCameraStream(nextDeviceId);
    }
  };

  const applyRecognizedLabel = useCallback(
    (label, confidence = null) => {
      const normalized = label.trim().toLowerCase().replace(/[-_]+/g, ' ');
      const matchedMvp = MVP_ISL_SIGNS.find((sign) => {
        const glossNorm = sign.gloss.toLowerCase().replace(/[-_]+/g, ' ');
        const englishNorm = sign.english.toLowerCase().replace(/[-_]+/g, ' ');
        return glossNorm === normalized || englishNorm === normalized;
      });

      let nextText = label;
      if (matchedMvp) {
        nextText = getSignPhraseForLanguage(matchedMvp, language);
        setRecognizedSign({ ...matchedMvp, confidence });
        setSignText(nextText);
      } else {
        setRecognizedSign({
          id: label,
          gloss: label.toUpperCase(),
          confidence,
        });
        setSignText(nextText);
      }
      setIsEditingSignText(false);

      if (autoSpeak && nextText.trim() && !speakingRef.current) {
        const now = Date.now();
        const isDifferent =
          nextText.trim().toLowerCase() !== lastSpokenRef.current.text.trim().toLowerCase();
        const cooldownElapsed = now - lastSpokenRef.current.time > 4000;
        if (isDifferent || cooldownElapsed) {
          lastSpokenRef.current = { text: nextText, time: now };
          speak(nextText, language);
        }
      }
    },
    [autoSpeak, language, speak]
  );

  const handleRecognizeSign = useCallback(
    async (selectedSign = null, { silentNoMatch = false } = {}) => {
      if (selectedSign) {
        setUnrecognizedNotice('');
        setRecognizedSign(selectedSign);
        setSignText(getSignPhraseForLanguage(selectedSign, language));
        setIsEditingSignText(false);
        return;
      }

      if (recognizingRef.current || cameraStatus !== 'active' || !videoRef.current) {
        return;
      }

      recognizingRef.current = true;
      if (!silentNoMatch) {
        setIsRecognizing(true);
        setUnrecognizedNotice('');
      }

      try {
        const result = await predictSignFromVideoFrame(videoRef.current);
        if (result?.recognized && result.label) {
          setUnrecognizedNotice('');
          applyRecognizedLabel(result.label, result.confidence ?? null);
        } else if (!silentNoMatch) {
          setUnrecognizedNotice(
            'No sign detected in the current camera frame. Hold your hand clearly in view and try again.'
          );
        }
      } catch (err) {
        if (!silentNoMatch) {
          setUnrecognizedNotice(err.message || 'Sign recognition service is unavailable.');
        }
      } finally {
        recognizingRef.current = false;
        if (!silentNoMatch) {
          setIsRecognizing(false);
        }
      }
    },
    [applyRecognizedLabel, cameraStatus, language]
  );

  useEffect(() => {
    if (
      mode !== 'sign-to-speech' ||
      cameraStatus !== 'active' ||
      !autoDetect ||
      isEditingSignText
    ) {
      return undefined;
    }

    let cancelled = false;
    let timerId = null;

    const runLoop = async () => {
      if (cancelled) return;
      try {
        await handleRecognizeSign(null, { silentNoMatch: true });
      } catch {
        // keep continuous loop alive
      }
      if (!cancelled) {
        timerId = setTimeout(runLoop, 150);
      }
    };

    timerId = setTimeout(runLoop, 150);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [mode, cameraStatus, autoDetect, isEditingSignText, handleRecognizeSign]);

  const handlePlaySignSpeech = () => {
    if (!signText.trim()) return;
    speak(signText, language);
  };

  const persistTurn = useCallback(
    async (conversationType, recognized, translated, sourceLang, targetLang, msgType) => {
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
    },
    [isAuthenticated]
  );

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

  const handleStartMicrophone = useCallback(() => {
    setMicModalOpen(false);
    setSttError('');
    try {
      localStorage.setItem(MIC_PERMISSION_ACK_KEY, 'true');
    } catch {
      // ignore storage failures
    }
    startListening();
  }, [setSttError, startListening]);

  const handleMicButtonClick = async () => {
    let hasConsent = false;
    try {
      hasConsent = localStorage.getItem(MIC_PERMISSION_ACK_KEY) === 'true';
    } catch {
      // ignore storage failures
    }

    if (!hasConsent && navigator.permissions?.query) {
      try {
        const perm = await navigator.permissions.query({ name: 'microphone' });
        if (perm?.state === 'granted') {
          hasConsent = true;
        }
      } catch {
        // ignore unsupported Permissions API query
      }
    }

    if (hasConsent) {
      handleStartMicrophone();
      return;
    }
    setMicModalOpen(true);
  };

  const playSignAnimationSequence = useCallback((signs) => {
    if (!signs || signs.length === 0) return;
    setActiveSignIdx(0);
    setAvatarPaused(false);
    setAvatarAnimating(true);
  }, []);

  const advanceSignSequence = useCallback(() => {
    setActiveSignIdx((prev) => {
      if (prev < matchedSigns.length - 1) {
        return prev + 1;
      }
      setAvatarAnimating(false);
      return prev;
    });
  }, [matchedSigns.length]);

  useEffect(() => {
    if (!avatarAnimating || avatarPaused || matchedSigns.length === 0 || avatarMediaStage === 'mp4') {
      return undefined;
    }
    const timer = setTimeout(() => {
      advanceSignSequence();
    }, 2200);
    return () => clearTimeout(timer);
  }, [avatarAnimating, avatarPaused, avatarMediaStage, activeSignIdx, matchedSigns, advanceSignSequence]);

  const translateSpeechText = useCallback(
    async (rawText) => {
      const cleaned = String(rawText || '').trim();
      if (!cleaned) return;

      const requestId = ++translationRequestIdRef.current;
      setConfirmedSpeechText(cleaned);
      setSpeechFallbackMessage('');
      setSpeechGlossConfidence(null);

      let signs = [];
      let recognized = false;
      let displayText = cleaned;
      let backendNotice = '';
      let confidence = null;

      try {
        const response = await fetch('/ml-api/speak-to-sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned, language }),
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.translated_text && data.translated_text.toLowerCase() !== cleaned.toLowerCase()) {
            displayText = `${cleaned} → ${data.translated_text}`;
          }
          if (typeof data?.confidence === 'number') {
            confidence = data.confidence;
          }
          if (data?.unrecognized_message) {
            backendNotice = data.unrecognized_message;
          }
          if (Array.isArray(data?.signs) && data.signs.length > 0) {
            signs = data.signs;
            recognized = true;
          }
        }
      } catch {
        // fall back to local vocabulary matcher
      }

      if (requestId !== translationRequestIdRef.current) return;

      if (!recognized && !backendNotice) {
        const localResult = mapTextToIslSequence(cleaned);
        signs = localResult.matchedSigns;
        recognized = localResult.recognized;
      }

      setConfirmedSpeechText(displayText);
      setSpeechGlossConfidence(confidence);

      if (!recognized) {
        setMatchedSigns([]);
        setAvatarAnimating(false);
        setSpeechFallbackMessage(
          backendNotice ||
            `No supported ISL gesture matched "${cleaned}". Try phrases like "I need water", "I have pain", "Call a doctor", or "Thank you".`
        );
        return;
      }

      if (backendNotice) {
        setSpeechFallbackMessage(backendNotice);
      }

      setMatchedSigns(signs);
      playSignAnimationSequence(signs);
      await persistTurn(
        'SPEECH_TO_SIGN',
        cleaned,
        signs
          .map((s) => {
            const label = s.english || getSignPhraseForLanguage(s, language);
            return s.gloss.toLowerCase() === String(label).toLowerCase()
              ? s.gloss
              : `${s.gloss} (${label})`;
          })
          .join(' → '),
        language,
        'ISL',
        'SPEECH_INPUT'
      );
    },
    [language, persistTurn, playSignAnimationSequence]
  );

  useEffect(() => {
    translateSpeechRef.current = translateSpeechText;
  }, [translateSpeechText]);

  useEffect(() => {
    if (autoTranslateTimerRef.current) {
      clearTimeout(autoTranslateTimerRef.current);
      autoTranslateTimerRef.current = null;
    }
    if (mode !== 'speech-to-sign' || listening || transcribing) {
      return undefined;
    }
    const cleaned = manualSpeechInput.trim();
    if (!cleaned) {
      return undefined;
    }
    const translationKey = `${language}::${cleaned}`;
    if (lastAutoTranslatedRef.current === translationKey) {
      return undefined;
    }

    autoTranslateTimerRef.current = setTimeout(() => {
      autoTranslateTimerRef.current = null;
      lastAutoTranslatedRef.current = translationKey;
      translateSpeechText(cleaned);
    }, 800);

    return () => {
      if (autoTranslateTimerRef.current) {
        clearTimeout(autoTranslateTimerRef.current);
        autoTranslateTimerRef.current = null;
      }
    };
  }, [mode, listening, transcribing, manualSpeechInput, language, translateSpeechText]);

  const handleTranslateSpeechToSign = async (event) => {
    event?.preventDefault();
    const cleaned = manualSpeechInput.trim();
    if (!cleaned) return;
    if (autoTranslateTimerRef.current) {
      clearTimeout(autoTranslateTimerRef.current);
      autoTranslateTimerRef.current = null;
    }
    lastAutoTranslatedRef.current = `${language}::${cleaned}`;
    await translateSpeechText(cleaned);
  };

  const handleSamplePhraseClick = (phrase) => {
    const cleaned = String(phrase || '').trim();
    if (autoTranslateTimerRef.current) {
      clearTimeout(autoTranslateTimerRef.current);
      autoTranslateTimerRef.current = null;
    }
    setManualSpeechInput(phrase);
    if (cleaned) {
      lastAutoTranslatedRef.current = `${language}::${cleaned}`;
      translateSpeechText(cleaned);
    }
  };

  const cameraBadge =
    cameraStatus === 'active'
      ? { state: 'active', label: 'Camera Active', icon: Camera }
      : cameraStatus === 'denied'
        ? { state: 'warn', label: 'Camera Denied / Unavailable', icon: CameraOff }
        : { state: 'off', label: 'Camera Off', icon: CameraOff };

  const micBadge = listening
    ? { state: 'active', label: 'Microphone Listening', icon: Mic }
    : transcribing
      ? { state: 'active', label: 'Transcribing Speech...', icon: Mic }
      : !sttSupported
        ? { state: 'warn', label: 'Speech API Unavailable (Manual Input Ready)', icon: MicOff }
        : sttError
          ? { state: 'warn', label: 'Microphone Issue', icon: MicOff }
          : { state: 'off', label: 'Microphone Standby', icon: Mic };

  const speakerBadge = speaking
    ? { state: 'active', label: 'Voice Output Speaking', icon: Volume2 }
    : { state: 'off', label: 'Voice Output Ready', icon: VolumeX };

  const languageSelector = (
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
  );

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

          {mode !== 'speech-to-sign' && languageSelector}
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
                1. Camera Preview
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
                {cameraStatus === 'active' && autoDetect && (
                  <span
                    className="badge rounded-pill text-bg-success position-absolute top-0 start-0 m-3 px-3 py-2"
                    style={{ zIndex: 2 }}
                  >
                    ● Live Continuous Prediction
                  </span>
                )}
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

              {cameraDevices.length > 0 && (
                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                  <label htmlFor="camera-device-select" className="small fw-semibold mb-0">
                    Webcam:
                  </label>
                  <select
                    id="camera-device-select"
                    className="form-select form-select-sm sb-input"
                    style={{ width: 'auto', minWidth: '220px', maxWidth: '100%' }}
                    value={selectedCameraId}
                    onChange={(e) => handleCameraDeviceChange(e.target.value)}
                  >
                    {cameraDevices.map((device, idx) => (
                      <option key={device.deviceId || idx} value={device.deviceId}>
                        {device.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="d-flex flex-wrap gap-2 mb-0">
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
                      disabled={isRecognizing}
                      onClick={() => handleRecognizeSign()}
                    >
                      <Hand size={18} aria-hidden="true" />
                      <span style={{ display: 'inline-grid', placeItems: 'center' }}>
                        <span
                          style={{
                            gridArea: '1 / 1',
                            visibility: isRecognizing ? 'hidden' : 'visible',
                          }}
                          aria-hidden={isRecognizing}
                        >
                          Recognize Current Sign
                        </span>
                        <span
                          style={{
                            gridArea: '1 / 1',
                            visibility: isRecognizing ? 'visible' : 'hidden',
                          }}
                          aria-hidden={!isRecognizing}
                        >
                          Recognizing...
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`btn sb-btn ${autoDetect ? 'btn-success' : 'btn-outline-secondary'}`}
                      onClick={() => setAutoDetect((prev) => !prev)}
                    >
                      Live Auto-Detect: {autoDetect ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className={`btn sb-btn ${autoSpeak ? 'btn-success' : 'btn-outline-secondary'}`}
                      onClick={() => setAutoSpeak((prev) => !prev)}
                    >
                      <Volume2 size={18} aria-hidden="true" />
                      Auto-Speak: {autoSpeak ? 'ON' : 'OFF'}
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
                  Recognized Text{' '}
                  {recognizedSign
                    ? `(Gloss: ${recognizedSign.gloss}${
                        typeof recognizedSign.confidence === 'number'
                          ? ` • ${Math.round(recognizedSign.confidence * 100)}%`
                          : ''
                      })`
                    : ''}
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
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h2 id="speech-input-title" className="h5 fw-bold mb-0">
                  1. Speech Input or Manual Text
                </h2>
                {languageSelector}
              </div>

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
                    disabled={transcribing}
                    onClick={handleMicButtonClick}
                  >
                    <Mic size={18} aria-hidden="true" />
                    {transcribing ? 'Transcribing...' : `Start Speaking (${language})`}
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
                    if (autoTranslateTimerRef.current) {
                      clearTimeout(autoTranslateTimerRef.current);
                      autoTranslateTimerRef.current = null;
                    }
                    translationRequestIdRef.current += 1;
                    lastAutoTranslatedRef.current = '';
                    setTranscript('');
                    setManualSpeechInput('');
                    setConfirmedSpeechText('');
                    setMatchedSigns([]);
                    setAvatarAnimating(false);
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
                    Speak, dictate, or type phrase (translates automatically to ISL sign)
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
                        onClick={() => handleSamplePhraseClick(phrase)}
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
                isPaused={avatarPaused}
                onTogglePause={() => setAvatarPaused((prev) => !prev)}
                confidence={speechGlossConfidence}
                language={language}
                sequenceIndex={activeSignIdx}
                sequenceTotal={matchedSigns.length}
                onMediaAdvance={advanceSignSequence}
                onMediaStageChange={setAvatarMediaStage}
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
        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Save size={18} className="text-primary" aria-hidden="true" />
            <h2 id="session-log-title" className="h6 fw-bold mb-0">
              Current Session Transcript ({sessionTurns.length})
            </h2>
          </div>
          {sessionTurns.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary sb-btn"
              onClick={() => setSessionTurns([])}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Clear History
            </button>
          )}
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
