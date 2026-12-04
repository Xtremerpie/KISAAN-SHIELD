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
      const errData = (await response.json()) as { error?: string; diagnostic?: string; code?: string };
      const diagnostic = errData.diagnostic ? `\\nDiagnostic: ${errData.diagnostic}` : '';
      return {
        ok: false,
        error: `${errData.error || 'Kisaan AI is currently unavailable. Please verify GEMINI_API_KEY on the server.'}${diagnostic}`,
      };
    }

    return {
      ok: false,
      error:
        'Live Kisaan AI requires Vercel serverless functions (`/api/kisaan-ai`) with GEMINI_API_KEY configured. Use Crop Knowledge, Weather, or Government Services directly in the meantime.',
    };
  } catch {
    return {
      ok: false,
      error:
        'Unable to reach Kisaan AI right now. Your connection may be offline or the server is unavailable.',
    };
  }
}
