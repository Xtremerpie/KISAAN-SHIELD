import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ExternalLink, Landmark, Send, ShieldAlert, Trash2, Volume2, VolumeX } from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { useLanguage } from '../contexts/LanguageContext';
import { askKisaanAI, type AIChatMessage } from '../services/ai.service';

const QUICK_PROMPTS: Record<'en' | 'hi' | 'pa', string[]> = {
  en: [
    "What is today's wheat price in Bathinda?",
    'What is the weather in Ludhiana today?',
    'Which government scheme helps buy farm equipment?',
    'Explain photosynthesis in simple words.',
    'What is artificial intelligence?',
  ],
  hi: [
    'बठिंडा में आज गेहूं का भाव क्या है?',
    'आज लुधियाना का मौसम कैसा है?',
    'खेती के औजार खरीदने में कौन सी सरकारी योजना मदद करती है?',
    'प्रकाश संश्लेषण को आसान भाषा में समझाइए।',
    'आर्टिफिशियल इंटेलिजेंस क्या है?',
  ],
  pa: [
    'ਬਠਿੰਡਾ ਵਿੱਚ ਅੱਜ ਕਣਕ ਦਾ ਕੀ ਰੇਟ ਹੈ?',
    'ਅੱਜ ਲੁਧਿਆਣਾ ਦਾ ਮੌਸਮ ਕਿਵੇਂ ਹੈ?',
    'ਖੇਤੀ ਸੰਦ ਖਰੀਦਣ ਲਈ ਕਿਹੜੀ ਸਰਕਾਰੀ ਸਕੀਮ ਮਦਦ ਕਰਦੀ ਹੈ?',
    'ਪੌਦੇ ਆਪਣਾ ਭੋਜਨ ਕਿਵੇਂ ਬਣਾਉਂਦੇ ਹਨ? ਸੌਖੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਸਮਝਾਓ।',
    'ਆਰਟੀਫੀਸ਼ੀਅਲ ਇੰਟੈਲੀਜੈਂਸ ਕੀ ਹੈ?'
  ],
};

function renderAssistantText(text: string) {
  const parts = text.split(/(https:\/\/kisaan-shield\.vercel\.app\/(?:exhibition)?)/g);
  return parts.map((part, index) =>
    part.startsWith('https://kisaan-shield.vercel.app/') ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900 dark:text-brand-300 dark:hover:text-brand-200"
      >
        {part}
      </a>
    ) : (
      <React.Fragment key={index}>{part}</React.Fragment>
    )
  );
}

export function KisaanAIPage() {
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome-ai',
      role: 'assistant',
      text:
        language === 'pa'
          ? 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਕਿਸਾਨ AI ਹਾਂ। ਪੰਜਾਬੀ, ਹਿੰਦੀ ਜਾਂ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਮੌਸਮ, ਮੰਡੀ ਰੇਟ, ਫ਼ਸਲ ਜਾਂ ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਬਾਰੇ ਲਿਖ ਕੇ ਜਾਂ ਬੋਲ ਕੇ ਪੁੱਛੋ।'
          : language === 'hi'
            ? 'नमस्ते! मैं किसान AI हूँ। हिंदी, पंजाबी या अंग्रेजी में मौसम, मंडी भाव, फसल या सरकारी योजनाओं के बारे में लिखकर या बोलकर पूछें।'
            : 'Hello! I am Kisaan AI. Ask about weather, mandi prices, crops, or government schemes in English, Hindi, or Punjabi using text or voice.',
      createdAt: new Date().toISOString(),
    },
  ]);

  const [input, setInput] = useState('');
  const [voiceDraft, setVoiceDraft] = useState<string | null>(null);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const sendQuestion = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || loading) return;

    const userMsg: AIChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceDraft(null);
    setLoading(true);
    setAiError(null);

    const res = await askKisaanAI({
      question: clean,
      language,
      history: messages,
    });

    if (res.ok && res.reply) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply!,
          citations: res.citations,
          createdAt: new Date().toISOString(),
        },
      ]);
    } else {
      setAiError(res.error || 'Live AI service is currently unavailable.');
    }

    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {t.nav.ai} (Kisaan AI)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.ai.subtitle}</p>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">Agriculture is our priority, but you can also ask simple questions about science, school, technology, or everyday topics.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVoiceMuted(!voiceMuted)}
            className="ks-btn-secondary text-xs"
          >
            {voiceMuted ? <VolumeX className="h-4 w-4 text-red-600" /> : <Volume2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />}
            <span>{voiceMuted ? 'Unmute Voice' : 'Mute Voice'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMessages((prev) => prev.slice(0, 1));
              setAiError(null);
            }}
            className="ks-btn-secondary text-xs"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.ai.clearChat}</span>
          </button>
        </div>
      </div>

      {/* Agricultural Safety Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t.ai.safetyBanner}</span>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          {t.ai.suggestedQuestions}:
        </span>
        {QUICK_PROMPTS[language].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendQuestion(q)}
            className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-200"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Honest AI Unavailable State (never fakes AI answers) */}
      {aiError && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">Kisaan AI could not complete that request.</p>
            <p className="mt-1 text-xs text-sky-800 dark:text-sky-200">{aiError}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/crop-knowledge" className="ks-btn-secondary py-2 text-xs">
              Browse Crop Knowledge
            </Link>
            <Link to="/gov-services" className="ks-btn-secondary py-2 text-xs">
              <Landmark className="h-3.5 w-3.5" />
              Verified Government Services
            </Link>
            <a href="tel:18001801551" className="ks-btn-secondary py-2 text-xs">
              Kisan Call Centre: 1800-180-1551
            </a>
          </div>
        </div>
      )}

      {/* Chat Panel */}
      <div className="ks-card flex flex-col p-4 sm:p-5">
        <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-brand-700 text-white'
                    : 'border border-stone-200 bg-stone-50 text-slate-800 dark:border-emerald-950 dark:bg-[#0e1611] dark:text-slate-100'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold opacity-85">
                  {msg.role === 'assistant' && <Bot className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />}
                  <span>{msg.role === 'user' ? 'You' : 'Kisaan AI'}</span>
                </div>

                <p className="leading-relaxed">{msg.role === 'assistant' ? renderAssistantText(msg.text) : msg.text}</p>

                {/* Clickable Retrieved Source Citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-stone-200 pt-2.5 text-xs dark:border-emerald-900">
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      Retrieved Sources:
                    </p>
                    {msg.citations.map((cite, idx) => (
                      <div
                        key={`${cite.url}-${idx}`}
                        className="rounded-lg bg-white p-2 dark:bg-[#131d17]"
                      >
                        <a
                          href={cite.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline dark:text-brand-400"
                        >
                          <span>{cite.title}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cite.organisation}
                          {cite.dataDate ? ` • Data Date: ${cite.dataDate}` : ''} • Retrieved:{' '}
                          {new Date(cite.retrievedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {msg.role === 'assistant' && (
                  <div className="mt-2.5">
                    <SpeakButton text={msg.text} muted={voiceMuted} />
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs font-semibold text-brand-700 dark:text-brand-400">
              Checking verified sources & preparing answer...
            </div>
          )}
        </div>

        {voiceDraft !== null && (
          <p className="mt-3 text-xs font-semibold text-brand-700 dark:text-brand-300">
            {t.common.voiceEditHint}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-3 dark:border-emerald-950"
        >
          <VoiceInputButton
            onTranscript={(txt) => {
              setInput(txt);
              setVoiceDraft(txt);
            }}
          />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.ai.placeholder}
            className="ks-input flex-1"
          />
          <button type="submit" disabled={loading || !input.trim()} className="ks-btn-primary">
            <Send className="h-4 w-4" />
            <span>{t.ai.askBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
