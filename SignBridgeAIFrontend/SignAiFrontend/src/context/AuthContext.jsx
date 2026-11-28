import { useCallback, useEffect, useMemo, useState } from 'react';
import { registerUnauthorizedHandler } from '../services/apiClient';
import { authService } from '../services/authService';
import { useAccessibility } from './accessibilityContextInstance';
import { AuthContext } from './authContextInstance';

const DEMO_MODE_KEY = 'signbridge_demo_mode';

export function AuthProvider({ children }) {
  const { hydratePreferences, resetToLocalPreferences } = useAccessibility();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(() => sessionStorage.getItem(DEMO_MODE_KEY) === 'true');

  const clearSessionState = useCallback(() => {
    setUser(null);
    resetToLocalPreferences();
  }, [resetToLocalPreferences]);

  const hydrateUser = useCallback(
    (profile) => {
      setUser(profile);
      setIsDemoMode(false);
      sessionStorage.removeItem(DEMO_MODE_KEY);
      if (profile?.preferences) {
        hydratePreferences(profile.preferences);
      }
    },
    [hydratePreferences]
  );

  const refreshUser = useCallback(async () => {
    const profile = await authService.me();
    hydrateUser(profile);
    return profile;
  }, [hydrateUser]);

  useEffect(() => {
    registerUnauthorizedHandler(clearSessionState);
    let active = true;

    async function bootstrapSession() {
      try {
        const session = await authService.session();
        if (active && session?.authenticated && session.user) {
          hydrateUser(session.user);
        } else if (active) {
          setUser(null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, [clearSessionState, hydrateUser]);

  const signup = useCallback(
    async (payload) => {
      const response = await authService.signup(payload);
      hydrateUser(response.user);
      return response;
    },
    [hydrateUser]
  );

  const login = useCallback(
    async (payload) => {
      const response = await authService.login(payload);
      hydrateUser(response.user);
      return response;
    },
    [hydrateUser]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSessionState();
      setIsDemoMode(false);
      sessionStorage.removeItem(DEMO_MODE_KEY);
    }
  }, [clearSessionState]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    sessionStorage.setItem(DEMO_MODE_KEY, 'true');
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    sessionStorage.removeItem(DEMO_MODE_KEY);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isDemoMode,
      signup,
      login,
      logout,
      refreshUser,
      hydrateUser,
      enterDemoMode,
      exitDemoMode,
    }),
    [
      user,
      loading,
      isDemoMode,
      signup,
      login,
      logout,
      refreshUser,
      hydrateUser,
      enterDemoMode,
      exitDemoMode,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
