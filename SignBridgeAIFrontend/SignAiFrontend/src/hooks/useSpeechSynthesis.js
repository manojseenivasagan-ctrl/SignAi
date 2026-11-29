import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpeechLangCode } from '../constants/languages';

const ML_API_BASE_URL = (import.meta.env.VITE_ML_API_URL || '/ml-api').replace(/\/$/, '');

export function useSpeechSynthesis() {
  const isBrowserTtsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isSupported = true;
  const [speaking, setSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState('');
  const audioRef = useRef(null);
  const objectUrlRef = useRef('');

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }
  }, []);

  const stop = useCallback(() => {
    cleanupAudio();
    if (isBrowserTtsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [cleanupAudio, isBrowserTtsSupported]);

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (isBrowserTtsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [cleanupAudio, isBrowserTtsSupported]);

  const speakWithBrowserFallback = useCallback(
    (cleaned, languageName) => {
      if (!isBrowserTtsSupported) {
        setTtsError('Text-to-Speech is unavailable in this browser. Text captions remain visible.');
        return false;
      }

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
    [isBrowserTtsSupported]
  );

  const speak = useCallback(
    async (text, languageName = 'English') => {
      const cleaned = String(text || '').trim();
      if (!cleaned) return false;

      setTtsError('');
      stop();
      setSpeaking(true);

      try {
        const response = await fetch(`${ML_API_BASE_URL}/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned, language: languageName }),
        });

        if (!response.ok) {
          throw new Error(`Google TTS request failed (${response.status})`);
        }

        const audioBlob = await response.blob();
        const url = URL.createObjectURL(audioBlob);
        objectUrlRef.current = url;

        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          cleanupAudio();
          setSpeaking(false);
        };
        audio.onerror = () => {
          cleanupAudio();
          setSpeaking(false);
          speakWithBrowserFallback(cleaned, languageName);
        };

        await audio.play();
        return true;
      } catch {
        setSpeaking(false);
        return speakWithBrowserFallback(cleaned, languageName);
      }
    },
    [cleanupAudio, speakWithBrowserFallback, stop]
  );

  return { isSupported, speaking, ttsError, speak, stop };
}
