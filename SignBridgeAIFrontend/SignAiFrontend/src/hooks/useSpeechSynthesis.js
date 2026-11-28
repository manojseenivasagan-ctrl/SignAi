import { useCallback, useEffect, useState } from 'react';
import { getSpeechLangCode } from '../constants/languages';

export function useSpeechSynthesis() {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState('');

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [isSupported]);

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const speak = useCallback(
    (text, languageName = 'English') => {
      const cleaned = String(text || '').trim();
      if (!cleaned) return false;

      if (!isSupported) {
        setTtsError('Text-to-Speech is unavailable in this browser. Text captions remain visible.');
        return false;
      }

      setTtsError('');
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      const targetLang = getSpeechLangCode(languageName);
      utterance.lang = targetLang;
      utterance.rate = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const matchingVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase())
      );
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => {
        setSpeaking(false);
        setTtsError('Audio playback could not start, but visual captions are shown.');
      };

      window.speechSynthesis.speak(utterance);
      return true;
    },
    [isSupported]
  );

  return { isSupported, speaking, ttsError, speak, stop };
}
