import { RotateCcw } from 'lucide-react';
import { getSignPhraseForLanguage } from '../../data/islVocabulary';

export function SignAvatar({
  activeSign,
  isAnimating,
  language = 'English',
  onReplay,
  sequenceIndex = 0,
  sequenceTotal = 0,
}) {
  const displayPhrase = activeSign
    ? getSignPhraseForLanguage(activeSign, language)
    : 'Ready to display ISL sign';

  return (
    <div className="sb-avatar-stage p-4 d-flex flex-column align-items-center justify-content-between text-center">
      <div className="w-100 d-flex justify-content-between align-items-center mb-2">
        <span className="sb-pill-badge">
          {activeSign ? `ISL Gloss: ${activeSign.gloss}` : 'ISL Avatar Ready'}
        </span>
        {sequenceTotal > 1 && (
          <span className="small fw-semibold text-muted">
            Sign {sequenceIndex + 1} of {sequenceTotal}
          </span>
        )}
      </div>

      <div className={`my-2 ${isAnimating ? 'sb-avatar-animating' : ''}`}>
        <svg
          width="200"
          height="190"
          viewBox="0 0 200 190"
          role="img"
          aria-label={activeSign ? `Sign avatar demonstrating ${activeSign.english}` : 'Sign avatar idle'}
        >
          {isAnimating && (
            <circle
              cx="100"
              cy="95"
              r="82"
              fill="none"
              stroke="#7c3aed"
              strokeWidth="2.5"
              strokeDasharray="8 6"
              className="sb-avatar-pulse"
            />
          )}
          {/* Head */}
          <circle cx="100" cy="54" r="24" fill="#4f46e5" />
          <circle cx="92" cy="51" r="2.8" fill="#ffffff" />
          <circle cx="108" cy="51" r="2.8" fill="#ffffff" />
          <path d="M92 61 Q100 68 108 61" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

          {/* Torso */}
          <path d="M62 156 C62 104, 138 104, 138 156 Z" fill="#6366f1" />

          {/* Left Arm & Hand */}
          <g className="sb-avatar-hand-left">
            <path d="M72 116 L44 88" stroke="#4338ca" strokeWidth="11" strokeLinecap="round" />
            <circle cx="42" cy="85" r="10" fill="#fde68a" stroke="#3730a3" strokeWidth="2.5" />
          </g>

          {/* Right Arm & Hand */}
          <g className="sb-avatar-hand-right">
            <path d="M128 116 L156 84" stroke="#4338ca" strokeWidth="11" strokeLinecap="round" />
            <circle cx="158" cy="81" r="10" fill="#fde68a" stroke="#3730a3" strokeWidth="2.5" />
          </g>
        </svg>
      </div>

      <div className="w-100">
        <p className="h5 fw-bold mb-1">{displayPhrase}</p>
        <p className="small text-muted mb-3">
          {activeSign
            ? activeSign.gestureHint
            : 'Speak or enter a supported phrase to play its Indian Sign Language gesture.'}
        </p>

        {activeSign && onReplay && (
          <button type="button" className="btn btn-outline-primary sb-btn" onClick={onReplay}>
            <RotateCcw size={17} aria-hidden="true" />
            Replay Sign Animation
          </button>
        )}
      </div>
    </div>
  );
}
