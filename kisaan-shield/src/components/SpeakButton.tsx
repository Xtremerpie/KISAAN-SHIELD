import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '../services/voice.service';

interface SpeakButtonProps {
  text: string;
  label?: string;
  muted?: boolean;
  className?: string;
}

export function SpeakButton({ text, label, muted = false, className = '' }: SpeakButtonProps) {
  const { language, t } = useLanguage();
  const [speaking, setSpeaking] = useState(false);
  const supported = isSpeechSynthesisSupported();

  useEffect(() => {
    if (muted && speaking) {
      stopSpeaking();
      setSpeaking(false);
    }
  }, [muted, speaking]);

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  if (!supported) return null;

  const handleClick = () => {
    if (muted) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(text, language, () => setSpeaking(false));
  };

  return (
    <button
      type="button"
      disabled={muted}
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 disabled:opacity-50 dark:border-emerald-900 dark:bg-[#18261e] dark:text-slate-200 dark:hover:bg-[#1f3127] ${className}`}
    >
      {speaking ? (
        <>
          <VolumeX className="h-4 w-4 animate-pulse text-red-600 dark:text-red-400" />
          <span>{t.common.voiceStopReading}</span>
        </>
      ) : (
        <>
          <Volume2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />
          <span>{label ?? t.common.voiceReadAloud}</span>
        </>
      )}
    </button>
  );
}
