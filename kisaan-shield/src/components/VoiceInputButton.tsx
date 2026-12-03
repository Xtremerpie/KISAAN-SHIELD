import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  isSpeechRecognitionSupported,
  startVoiceRecognition,
  type VoiceSessionHandle,
} from '../services/voice.service';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  compact?: boolean;
  label?: string;
  className?: string;
}

export function VoiceInputButton({
  onTranscript,
  compact = false,
  label,
  className = '',
}: VoiceInputButtonProps) {
  const { language, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const sessionRef = useRef<VoiceSessionHandle | null>(null);
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
    };
  }, []);

  const handleToggle = () => {
    setErrorMsg(null);
    if (listening) {
      sessionRef.current?.stop();
      setListening(false);
      return;
    }

    if (!supported) {
      setErrorMsg(t.common.voiceUnsupported);
      return;
    }

    setListening(true);
    sessionRef.current = startVoiceRecognition({
      language,
      onTranscript: (text) => {
        if (text) onTranscript(text);
      },
      onError: (code) => {
        setListening(false);
        if (code === 'unsupported') setErrorMsg(t.common.voiceUnsupported);
        else if (code === 'permission-denied') setErrorMsg(t.common.voicePermissionDenied);
        else setErrorMsg(t.common.voiceUnsupported);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={listening ? t.common.voiceStop : label ?? t.common.voiceListen}
        title={supported ? (listening ? t.common.voiceStop : t.common.voiceListen) : t.common.voiceUnsupported}
        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
          listening
            ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
            : 'border-brand-300 bg-brand-50 text-brand-900 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-200 dark:hover:bg-brand-900/60'
        } ${className}`}
      >
        {listening ? (
          <>
            <Square className="h-4 w-4 fill-current" />
            <span>{compact ? t.common.voiceStop : t.common.voiceListening}</span>
          </>
        ) : supported ? (
          <>
            <Mic className="h-4 w-4" />
            {!compact && <span>{label ?? t.common.voiceListen}</span>}
          </>
        ) : (
          <>
            <MicOff className="h-4 w-4" />
            {!compact && <span>{label ?? t.common.voiceListen}</span>}
          </>
        )}
      </button>
      {errorMsg && (
        <p className="max-w-xs text-xs font-medium text-amber-700 dark:text-amber-300" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
