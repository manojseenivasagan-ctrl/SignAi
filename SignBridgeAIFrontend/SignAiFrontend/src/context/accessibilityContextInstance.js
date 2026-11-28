import { createContext, useContext } from 'react';

export const DEFAULT_PREFERENCES = {
  voiceOutputLanguage: 'English',
  textSize: 'MEDIUM',
  communicationMode: 'BOTH',
  captionsEnabled: true,
  highContrastEnabled: false,
};

export const AccessibilityContext = createContext(null);

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
