import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpeechLangCode } from '../constants/languages';

const ML_API_BASE_URL = (import.meta.env.VITE_ML_API_URL || '/ml-api').replace(/\/$/, '');

export function useSpeechRecognition(languageName = 'English', onTranscript = null) {
  const SpeechRecognitionImpl =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const canRecordAudio =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const isSupported = Boolean(SpeechRecognitionImpl) || canRecordAudio;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);

  const stopWhisperRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    stopWhisperRecording();
    setListening(false);
  }, [stopWhisperRecording]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      stopWhisperRecording();
    };
  }, [stopWhisperRecording]);

  const startWhisperRecording = useCallback(async () => {
    if (!canRecordAudio) {
      setError('Microphone recording is unavailable in this browser. Please type your phrase manually.');
      return false;
    }

    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setListening(false);
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        if (!chunks.length) return;

        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const formData = new FormData();
        formData.append('file', blob, 'speech.webm');
        formData.append('language', languageName);

        try {
          const response = await fetch(`${ML_API_BASE_URL}/stt`, {
            method: 'POST',
            body: formData,
          });
          if (!response.ok) {
            throw new Error(`Whisper STT failed (${response.status})`);
          }
          const data = await response.json();
          const cleaned = String(data?.text || '').trim();
          if (cleaned) {
            setTranscript(cleaned);
            if (onTranscript) onTranscript(cleaned);
          } else {
            setError('No speech was detected. Please speak clearly or type below.');
          }
        } catch (err) {
          setError(err.message || 'Speech transcription failed. Please type manually.');
        }
      };

      recorder.start();
      setListening(true);
      return true;
    } catch {
      setError('Microphone permission was denied. Please enable mic access or type your phrase manually.');
      setListening(false);
      return false;
    }
  }, [canRecordAudio, languageName, onTranscript]);

  const startListening = useCallback(() => {
    if (!SpeechRecognitionImpl) {
      startWhisperRecording();
      return true;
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
        setListening(false);
      } else if (event.error === 'network') {
        // Fallback to local Whisper STT if browser speech service is unreachable
        recognitionRef.current = null;
        startWhisperRecording();
      } else if (event.error === 'no-speech') {
        setError('No speech was detected. Please speak clearly or try typing below.');
        setListening(false);
      } else {
        setError(`Speech recognition issue (${event.error}). You can type your phrase manually below.`);
        setListening(false);
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch {
      return startWhisperRecording();
    }
  }, [SpeechRecognitionImpl, languageName, onTranscript, startWhisperRecording]);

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
