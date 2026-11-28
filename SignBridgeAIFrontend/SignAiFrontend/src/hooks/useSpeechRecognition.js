import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpeechLangCode } from '../constants/languages';

export function useSpeechRecognition(languageName = 'English', onTranscript = null) {
  const SpeechRecognitionImpl =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionImpl);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognitionImpl) {
      setError('Speech recognition is not supported in this browser. Please type your message below.');
      return false;
    }

    setError('');
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = getSpeechLangCode(languageName);
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript;
      }
      const cleaned = combined.trim();
      setTranscript(cleaned);
      if (onTranscript) {
        onTranscript(cleaned);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission was denied. Please enable mic access or type your phrase manually.');
      } else if (event.error === 'no-speech') {
        setError('No speech was detected. Please speak clearly or try typing below.');
      } else {
        setError(`Speech recognition issue (${event.error}). You can type your phrase manually below.`);
      }
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch {
      setError('Could not start speech recognition. Please try again or type manually.');
      setListening(false);
      return false;
    }
  }, [SpeechRecognitionImpl, languageName, onTranscript]);

  return {
    isSupported,
    listening,
    transcript,
    setTranscript,
    error,
    setError,
    startListening,
    stopListening,
  };
}
