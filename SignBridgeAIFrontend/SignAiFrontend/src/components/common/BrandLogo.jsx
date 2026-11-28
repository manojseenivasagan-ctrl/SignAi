export function BrandLogo({ size = 'md', showText = true }) {
  const iconSize = size === 'lg' ? 48 : size === 'sm' ? 32 : 40;

  return (
    <span className="d-inline-flex align-items-center gap-2">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 56"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sbLogoGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5b21b6" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <linearGradient id="sbLogoGrad2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
        </defs>
        {/* Left speech bubble */}
        <circle cx="23" cy="24" r="18" fill="url(#sbLogoGrad1)" />
        <path d="M12 37 L8 47 L20 41 Z" fill="#5b21b6" />
        {/* Right overlapping speech bubble */}
        <circle cx="42" cy="28" r="17" fill="url(#sbLogoGrad2)" stroke="#ffffff" strokeWidth="2.5" />
        <path d="M51 40 L56 49 L44 43 Z" fill="#7c3aed" />
        {/* Left signing hand silhouette */}
        <path
          d="M18 30 V20 M21 29 V17 M24 29 V18 M27 30 V21 M15 26 L18 30"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect x="17" y="27" width="11" height="7" rx="3" fill="#ffffff" />
        {/* Right signing hand silhouette */}
        <path
          d="M38 33 V23 M41 32 V20 M44 32 V21 M47 33 V24"
          stroke="#ffffff"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <rect x="37" y="30" width="11" height="6.5" rx="3" fill="#ffffff" />
      </svg>

      {showText && (
        <span className="sb-heading fw-bold fs-5 mb-0" style={{ color: 'var(--sb-text)' }}>
          SignBridge <span style={{ color: 'var(--sb-primary)' }}>AI</span>
        </span>
      )}
    </span>
  );
}
