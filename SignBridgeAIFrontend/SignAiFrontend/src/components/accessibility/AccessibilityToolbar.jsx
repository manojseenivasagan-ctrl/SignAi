import { Captions, Contrast, Type } from 'lucide-react';
import { TEXT_SIZES } from '../../constants/languages';
import { useAccessibility } from '../../context/accessibilityContextInstance';
import { useAuth } from '../../context/authContextInstance';

export function AccessibilityToolbar({ compact = false }) {
  const { preferences, updatePreferences } = useAccessibility();
  const { isAuthenticated } = useAuth();

  const cycleTextSize = () => {
    const idx = TEXT_SIZES.findIndex((item) => item.value === preferences.textSize);
    const next = TEXT_SIZES[(idx + 1) % TEXT_SIZES.length];
    updatePreferences({ textSize: next.value }, { persistToServer: isAuthenticated }).catch(() => {});
  };

  const toggleHighContrast = () => {
    updatePreferences(
      { highContrastEnabled: !preferences.highContrastEnabled },
      { persistToServer: isAuthenticated }
    ).catch(() => {});
  };

  const toggleCaptions = () => {
    updatePreferences(
      { captionsEnabled: !preferences.captionsEnabled },
      { persistToServer: isAuthenticated }
    ).catch(() => {});
  };

  const currentSizeLabel =
    TEXT_SIZES.find((item) => item.value === preferences.textSize)?.label.split(' ')[0] || 'Medium';

  return (
    <div
      className={`d-flex flex-wrap align-items-center gap-2 ${compact ? '' : 'sb-card p-3'}`}
      role="region"
      aria-label="Quick accessibility controls"
    >
      <button
        type="button"
        className="btn btn-outline-primary btn-sm px-3 py-2 rounded-pill d-inline-flex align-items-center gap-1"
        onClick={cycleTextSize}
        aria-label={`Change text size, currently ${currentSizeLabel}`}
      >
        <Type size={16} aria-hidden="true" />
        <span>Text: {currentSizeLabel}</span>
      </button>

      <button
        type="button"
        className={`btn btn-sm px-3 py-2 rounded-pill d-inline-flex align-items-center gap-1 ${
          preferences.highContrastEnabled ? 'btn-dark' : 'btn-outline-primary'
        }`}
        onClick={toggleHighContrast}
        aria-pressed={preferences.highContrastEnabled}
      >
        <Contrast size={16} aria-hidden="true" />
        <span>High Contrast</span>
      </button>

      <button
        type="button"
        className={`btn btn-sm px-3 py-2 rounded-pill d-inline-flex align-items-center gap-1 ${
          preferences.captionsEnabled ? 'btn-primary' : 'btn-outline-primary'
        }`}
        onClick={toggleCaptions}
        aria-pressed={preferences.captionsEnabled}
      >
        <Captions size={16} aria-hidden="true" />
        <span>Captions: {preferences.captionsEnabled ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}
