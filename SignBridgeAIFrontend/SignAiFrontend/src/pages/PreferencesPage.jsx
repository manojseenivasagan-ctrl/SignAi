import { useState } from 'react';
import { Save, SlidersHorizontal, UserCheck } from 'lucide-react';
import { AlertBanner } from '../components/common/AlertBanner';
import { FormField } from '../components/common/FormField';
import {
  COMMUNICATION_MODES,
  SUPPORTED_LANGUAGES,
  TEXT_SIZES,
  USER_TYPES,
} from '../constants/languages';
import { useAccessibility } from '../context/accessibilityContextInstance';
import { useAuth } from '../context/authContextInstance';
import { userService } from '../services/userService';

function PreferencesEditor({
  initialPreferences,
  user,
  isAuthenticated,
  savingPreferences,
  updatePreferences,
  hydrateUser,
}) {
  const [prefsForm, setPrefsForm] = useState(initialPreferences);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    userType: user?.userType || 'DEAF',
    preferredLanguage: user?.preferredLanguage || 'English',
  });
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSavePreferences = async (event) => {
    event.preventDefault();
    setStatusMessage('');
    setErrorMessage('');
    try {
      await updatePreferences(prefsForm, { persistToServer: isAuthenticated });
      setStatusMessage(
        isAuthenticated
          ? 'Accessibility and communication preferences saved to your account.'
          : 'Accessibility preferences updated for your demo session.'
      );
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save preferences.');
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) return;
    setSavingProfile(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      const updated = await userService.updateProfile(profileForm);
      hydrateUser(updated);
      setStatusMessage('Profile details updated.');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <>
      <AlertBanner variant="success" message={statusMessage} onClose={() => setStatusMessage('')} />
      <AlertBanner variant="danger" message={errorMessage} onClose={() => setErrorMessage('')} />

      <div className="row g-4">
        <div className="col-lg-7">
          <form onSubmit={handleSavePreferences} className="sb-card p-4">
            <h2 className="h5 fw-bold mb-3">Communication &amp; Accessibility</h2>

            <div className="row g-3">
              <div className="col-md-6">
                <FormField
                  id="pref-voice-lang"
                  label="Voice output language"
                  as="select"
                  value={prefsForm.voiceOutputLanguage}
                  onChange={(e) =>
                    setPrefsForm((prev) => ({ ...prev, voiceOutputLanguage: e.target.value }))
                  }
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </FormField>
              </div>

              <div className="col-md-6">
                <FormField
                  id="pref-text-size"
                  label="Text size"
                  as="select"
                  value={prefsForm.textSize}
                  onChange={(e) => setPrefsForm((prev) => ({ ...prev, textSize: e.target.value }))}
                >
                  {TEXT_SIZES.map((size) => (
                    <option key={size.value} value={size.value}>
                      {size.label}
                    </option>
                  ))}
                </FormField>
              </div>
            </div>

            <FormField
              id="pref-comm-mode"
              label="Preferred communication mode"
              as="select"
              value={prefsForm.communicationMode}
              onChange={(e) =>
                setPrefsForm((prev) => ({ ...prev, communicationMode: e.target.value }))
              }
            >
              {COMMUNICATION_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </FormField>

            <div className="d-flex flex-column gap-3 mb-4 pt-1">
              <div className="form-check form-switch">
                <input
                  id="pref-captions"
                  type="checkbox"
                  className="form-check-input"
                  checked={prefsForm.captionsEnabled}
                  onChange={(e) =>
                    setPrefsForm((prev) => ({ ...prev, captionsEnabled: e.target.checked }))
                  }
                />
                <label htmlFor="pref-captions" className="form-check-label fw-semibold">
                  Enable live captions and text transcripts
                </label>
              </div>

              <div className="form-check form-switch">
                <input
                  id="pref-high-contrast"
                  type="checkbox"
                  className="form-check-input"
                  checked={prefsForm.highContrastEnabled}
                  onChange={(e) =>
                    setPrefsForm((prev) => ({ ...prev, highContrastEnabled: e.target.checked }))
                  }
                />
                <label htmlFor="pref-high-contrast" className="form-check-label fw-semibold">
                  High-contrast accessibility mode
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary sb-btn"
              disabled={savingPreferences}
            >
              <Save size={18} aria-hidden="true" />
              {savingPreferences ? 'Saving Preferences...' : 'Save Preferences'}
            </button>
          </form>
        </div>

        <div className="col-lg-5">
          {isAuthenticated ? (
            <form onSubmit={handleSaveProfile} className="sb-card p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="h5 fw-bold mb-0">Profile Settings</h2>
                <span className="sb-pill-badge">
                  <UserCheck size={14} aria-hidden="true" />
                  {user?.emailVerified ? 'Verified' : 'Unverified'}
                </span>
              </div>

              <FormField
                id="profile-fullname"
                label="Full name"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))}
                required
              />

              <FormField
                id="profile-usertype"
                label="Communication profile"
                as="select"
                value={profileForm.userType}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, userType: e.target.value }))}
              >
                {USER_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </FormField>

              <FormField
                id="profile-lang"
                label="Preferred language"
                as="select"
                value={profileForm.preferredLanguage}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, preferredLanguage: e.target.value }))
                }
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </FormField>

              <button
                type="submit"
                className="btn btn-outline-primary sb-btn w-100"
                disabled={savingProfile}
              >
                {savingProfile ? 'Updating Profile...' : 'Update Profile'}
              </button>
            </form>
          ) : (
            <div className="sb-card p-4">
              <h2 className="h5 fw-bold mb-2">Demo Mode Active</h2>
              <p className="text-muted mb-0">
                Your accessibility preferences apply immediately for this session. Create a free account
                to save your profile and conversation history permanently.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function PreferencesPage() {
  const { user, isAuthenticated, hydrateUser } = useAuth();
  const { preferences, updatePreferences, savingPreferences } = useAccessibility();

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <span className="sb-pill-badge mb-2">
          <SlidersHorizontal size={15} aria-hidden="true" />
          Personalization &amp; Accessibility
        </span>
        <h1 className="h2 fw-bold mb-1">Preferences &amp; Profile Settings</h1>
        <p className="text-muted mb-0">
          Tailor language, text size, contrast, captions, and voice output to match how you communicate.
        </p>
      </div>

      <PreferencesEditor
        key={`${user?.id || 'demo'}-${JSON.stringify(preferences)}`}
        initialPreferences={preferences}
        user={user}
        isAuthenticated={isAuthenticated}
        savingPreferences={savingPreferences}
        updatePreferences={updatePreferences}
        hydrateUser={hydrateUser}
      />
    </div>
  );
}
