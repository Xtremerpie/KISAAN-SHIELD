import type { SupportedLanguage } from '../locales';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function getSpeechLocale(language: SupportedLanguage): string {
  switch (language) {
    case 'pa':
      return 'pa-IN';
    case 'hi':
      return 'hi-IN';
    default:
      return 'en-IN';
  }
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface VoiceSessionHandle {
  stop: () => void;
}

export function startVoiceRecognition(options: {
  language: SupportedLanguage;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (code: 'unsupported' | 'permission-denied' | 'failed', message?: string) => void;
  onEnd: () => void;
}): VoiceSessionHandle | null {
  const Recognition = getSpeechRecognitionConstructor();
  if (!Recognition) {
    options.onError('unsupported');
    return null;
  }

  const recognition = new Recognition();
  recognition.lang = getSpeechLocale(options.language);
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let combined = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      combined += result[0]?.transcript ?? '';
      if (result.isFinal) isFinal = true;
    }
    options.onTranscript(combined.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      options.onError('permission-denied');
    } else if (event.error !== 'aborted') {
      options.onError('failed', event.error);
    }
  };

  recognition.onend = () => {
    options.onEnd();
  };

  try {
    recognition.start();
  } catch {
    options.onError('failed');
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    },
  };
}

export function speakText(
  text: string,
  language: SupportedLanguage,
  onEnd?: () => void
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = getSpeechLocale(language);
    utterance.lang = targetLocale;
    // Soft, calm, friendly pace & gentle volume for older farmers
    utterance.rate = 0.88;
    utterance.pitch = 1.0;
    utterance.volume = 0.85;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(language) || v.lang.toLowerCase() === targetLocale.toLowerCase()
    );
    const naturalVoice =
      preferredVoices.find((v) => /natural|google|neural|microsoft/i.test(v.name)) ||
      preferredVoices[0] ||
      voices.find((v) => v.lang.toLowerCase().includes('in'));

    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
