import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTextSizeScale } from '../constants/languages';
import { userService } from '../services/userService';
import { AccessibilityContext, DEFAULT_PREFERENCES } from './accessibilityContextInstance';

const DEMO_PREFS_STORAGE_KEY = 'signbridge_demo_preferences';

function loadStoredDemoPreferences() {
  try {
    const raw = sessionStorage.getItem(DEMO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function AccessibilityProvider({ children }) {
  const [preferences, setPreferences] = useState(loadStoredDemoPreferences);
  const [savingPreferences, setSavingPreferences] = useState(false);

  useEffect(() => {
    const scale = getTextSizeScale(preferences.textSize);
    document.documentElement.style.setProperty('--sb-font-scale', String(scale));
    document.documentElement.setAttribute(
      'data-high-contrast',
      preferences.highContrastEnabled ? 'true' : 'false'
    );
  }, [preferences.textSize, preferences.highContrastEnabled]);

  const hydratePreferences = useCallback((serverPrefs) => {
    if (!serverPrefs) return;
    setPreferences({ ...DEFAULT_PREFERENCES, ...serverPrefs });
  }, []);

  const resetToLocalPreferences = useCallback(() => {
    setPreferences(loadStoredDemoPreferences());
  }, []);

  const updatePreferences = useCallback(async (nextPrefs, { persistToServer = false } = {}) => {
    const merged = { ...preferences, ...nextPrefs };
    setPreferences(merged);

    if (!persistToServer) {
      try {
        sessionStorage.setItem(DEMO_PREFS_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage errors in private browsing modes
      }
      return merged;
    }

    setSavingPreferences(true);
    try {
      const saved = await userService.updatePreferences(merged);
      setPreferences(saved);
      return saved;
    } finally {
      setSavingPreferences(false);
    }
  }, [preferences]);

  const value = useMemo(
    () => ({
      preferences,
      savingPreferences,
      hydratePreferences,
      resetToLocalPreferences,
      updatePreferences,
    }),
    [preferences, savingPreferences, hydratePreferences, resetToLocalPreferences, updatePreferences]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}
