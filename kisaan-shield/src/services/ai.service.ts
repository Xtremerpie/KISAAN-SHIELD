import type { SupportedLanguage } from '../locales';

export interface AICitation {
  title: string;
  organisation: string;
  dataDate?: string | null;
  retrievedAt: string;
  url: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: AICitation[];
  isError?: boolean;
  createdAt: string;
}

let lastRequestTime = 0;
const MIN_COOLDOWN_MS = 2000;

export async function askKisaanAI(payload: {
  question: string;
  language: SupportedLanguage;
  history: AIChatMessage[];
}): Promise<{
  ok: boolean;
  reply?: string;
  citations?: AICitation[];
  error?: string;
}> {
  const now = Date.now();
  if (now - lastRequestTime < MIN_COOLDOWN_MS) {
    return {
      ok: false,
      error: 'Please wait a moment before sending another question.',
    };
  }
  lastRequestTime = now;

  try {
    const response = await fetch('/api/kisaan-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(16000),
      body: JSON.stringify({
        question: payload.question,
        language: payload.language,
        history: payload.history
          .filter((m) => !m.isError)
          .slice(-4)
          .map((m) => ({ role: m.role, text: m.text })),
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as {
        reply?: string;
        citations?: AICitation[];
      };
      if (data.reply) {
        return {
          ok: true,
          reply: data.reply,
          citations: data.citations ?? [],
        };
      }
    }

    if (contentType.includes('application/json')) {
      const errData = (await response.json()) as { error?: string; code?: string };
      const friendlyMessages: Record<string, string> = {
        AI_UNCONFIGURED: 'Kisaan AI is temporarily unavailable. Please use the other platform sections in the meantime.',
        RATE_LIMITED: 'Kisaan AI is receiving many requests. Please wait a moment and try again.',
        UPSTREAM_RATE_LIMIT: 'Kisaan AI is busy right now. Please wait a moment and try again.',
        GEMINI_KEY_OR_REQUEST_REJECTED: 'Kisaan AI is temporarily unavailable. Please try again later.',
        GEMINI_MODEL_UNAVAILABLE: 'Kisaan AI is being updated. Please try again shortly.',
        UPSTREAM_ERROR: 'Kisaan AI is temporarily unavailable. Please try again later.',
      };
      return {
        ok: false,
        error: friendlyMessages[errData.code || ''] || 'Kisaan AI could not complete this request right now. Please try again shortly.',
      };
    }

    return {
      ok: false,
      error:
        'Kisaan AI is temporarily unavailable. Please use the other platform sections in the meantime.',
    };
  } catch {
    return {
      ok: false,
      error:
        'Kisaan AI could not be reached. Check your internet connection and try again.',
    };
  }
}
