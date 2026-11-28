export const SUPPORTED_LANGUAGES = [
  { value: 'English', label: 'English', speechCode: 'en-IN', priority: 'MVP Core' },
  { value: 'Tamil', label: 'Tamil (தமிழ்)', speechCode: 'ta-IN', priority: 'MVP Core' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)', speechCode: 'hi-IN', priority: 'Beta' },
  { value: 'Telugu', label: 'Telugu (తెలుగు)', speechCode: 'te-IN', priority: 'Beta' },
];

export const USER_TYPES = [
  {
    value: 'DEAF',
    label: 'Deaf User',
    description: 'Prefer visual captions, sign avatar output, and sign-to-speech.',
  },
  {
    value: 'HARD_OF_HEARING',
    label: 'Hard-of-Hearing User',
    description: 'Prefer large captions, visual cues, and flexible two-way tools.',
  },
  {
    value: 'HEARING',
    label: 'Hearing User',
    description: 'Prefer speech-to-sign translation and spoken audio playback.',
  },
];

export const COMMUNICATION_MODES = [
  { value: 'BOTH', label: 'Both (Two-Way Conversation)' },
  { value: 'SIGN_TO_SPEECH', label: 'Sign to Speech' },
  { value: 'SPEECH_TO_SIGN', label: 'Speech to Sign' },
];

export const TEXT_SIZES = [
  { value: 'SMALL', label: 'Small', scale: 0.92 },
  { value: 'MEDIUM', label: 'Medium (Default)', scale: 1 },
  { value: 'LARGE', label: 'Large', scale: 1.14 },
  { value: 'EXTRA_LARGE', label: 'Extra Large', scale: 1.28 },
];

export function getSpeechLangCode(languageName) {
  const match = SUPPORTED_LANGUAGES.find(
    (item) => item.value.toLowerCase() === String(languageName || '').toLowerCase()
  );
  return match ? match.speechCode : 'en-IN';
}

export function getTextSizeScale(sizeValue) {
  const match = TEXT_SIZES.find((item) => item.value === sizeValue);
  return match ? match.scale : 1;
}
