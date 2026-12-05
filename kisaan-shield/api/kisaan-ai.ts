// Vercel Serverless Function: /api/kisaan-ai
// Retrieval-Augmented Agricultural AI powered by Google Gemini (server-side key only).
// Retrieves real Weather (Open-Meteo), Mandi Prices (AGMARKNET/data.gov.in),
// Verified Government Directory, and Authoritative Search before generating answers.

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: {
    question?: string;
    language?: 'en' | 'hi' | 'pa';
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export interface AICitation {
  title: string;
  organisation: string;
  dataDate?: string | null;
  retrievedAt: string;
  url: string;
}

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const requestLog = new Map<string, number[]>();

const KNOWN_CITIES = [
  'ludhiana', 'amritsar', 'bathinda', 'jalandhar', 'patiala', 'sangrur', 'moga',
  'karnal', 'hisar', 'sirsa', 'meerut', 'lucknow', 'varanasi', 'jaipur',
  'kota', 'indore', 'bhopal', 'nashik', 'pune', 'nagpur', 'anand', 'rajkot', 'patna',
];

const KNOWN_CROPS = ['wheat', 'rice', 'paddy', 'mustard', 'cotton', 'maize', 'potato', 'onion', 'tomato', 'sugarcane'];

const VERIFIED_SCHEMES = [
  {
    keywords: ['pm-kisan', 'pmkisan', 'kisan samman', '6000', 'installment', 'income'],
    title: 'PM-KISAN Portal (Pradhan Mantri Kisan Samman Nidhi)',
    organisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    url: 'https://pmkisan.gov.in/',
    dataDate: '2025-01-15',
    summary: 'Rs. 6,000/year in three installments for eligible landholding farmer families; check status & e-KYC at pmkisan.gov.in.',
  },
  {
    keywords: ['insurance', 'pmfby', 'bima', 'crop loss', 'hail', 'flood', 'drought'],
    title: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    organisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    url: 'https://pmfby.gov.in/',
    dataDate: '2025-01-15',
    summary: 'Crop insurance against natural calamities & pests; calculate seasonal premium and apply via pmfby.gov.in before cut-off dates.',
  },
  {
    keywords: ['soil', 'fertilizer', 'urea', 'dap', 'npk', 'ph'],
    title: 'Soil Health Card (SHC) Portal',
    organisation: 'Department of Agriculture & Farmers Welfare, Govt. of India',
    url: 'https://soilhealth.dac.gov.in/',
    dataDate: '2025-01-15',
    summary: 'Lab soil testing and balanced crop-wise NPK recommendations through KVKs and state soil labs.',
  },
  {
    keywords: ['mandi', 'price', 'rate', 'enam', 'agmarknet', 'sell', 'bhav'],
    title: 'AGMARKNET & e-NAM Official Portals',
    organisation: 'Directorate of Marketing & Inspection / SFAC, Govt. of India',
    url: 'https://agmarknet.gov.in/',
    dataDate: '2025-01-15',
    summary: 'Official mandi arrival and modal price records across Indian APMC mandis.',
  },
  {
    keywords: ['tractor', 'equipment', 'machinery', 'seeder', 'drill', 'sprayer', 'subsidy', 'scheme'],
    title: 'SMAM Agricultural Mechanization Portal',
    organisation: 'Department of Agriculture & Farmers Welfare, Govt. of India',
    url: 'https://agrimachinery.nic.in/',
    dataDate: '2025-01-15',
    summary: 'Sub-Mission on Agricultural Mechanization & Custom Hiring Centres; state-specific subsidy eligibility must be verified on agrimachinery.nic.in.',
  },
];

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(clientKey) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    requestLog.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  requestLog.set(clientKey, timestamps);
  return true;
}

async function retrieveLiveWeatherSnippet(city: string): Promise<{ text: string; citation: AICitation } | null> {
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=3&language=en&format=json`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!geoRes.ok) return null;
    const geo = (await geoRes.json()) as {
      results?: Array<{ name: string; admin1?: string; country_code?: string; latitude: number; longitude: number }>;
    };
    const match = geo.results?.find((r) => r.country_code === 'IN') ?? geo.results?.[0];
    if (!match) return null;

    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${match.latitude}&longitude=${match.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&daily=precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=2`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!wRes.ok) return null;
    const w = (await wRes.json()) as {
      current?: { temperature_2m: number; relative_humidity_2m: number; wind_speed_10m: number; precipitation: number };
      daily?: { precipitation_probability_max?: number[] };
    };
    if (!w.current) return null;

    const nowIso = new Date().toISOString();
    return {
      text: `LIVE WEATHER (${match.name}, ${match.admin1 || 'India'}): Temp ${w.current.temperature_2m}°C, Humidity ${w.current.relative_humidity_2m}%, Wind ${w.current.wind_speed_10m} km/h, Rain probability today ${w.daily?.precipitation_probability_max?.[0] ?? 'N/A'}%.`,
      citation: {
        title: `Live Weather for ${match.name}, ${match.admin1 || 'India'}`,
        organisation: 'Open-Meteo Meteorological API',
        dataDate: nowIso.slice(0, 10),
        retrievedAt: nowIso,
        url: 'https://open-meteo.com/',
      },
    };
  } catch {
    return null;
  }
}

async function retrieveLiveMandiSnippet(
  crop: string | undefined,
  location: string | undefined
): Promise<{ text: string; citation?: AICitation }> {
  const apiKey = process.env.DATA_GOV_IN_API_KEY;
  if (!apiKey) {
    return {
      text: `MANDI PRICE STATUS: Live mandi prices for ${crop || 'this crop'} ${location ? `in ${location}` : ''} could not be retrieved right now. Do NOT estimate a price; direct the user to https://agmarknet.gov.in/ or https://www.enam.gov.in/web/.`,
    };
  }

  try {
    const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
    url.searchParams.set('api-key', apiKey);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '5');
    if (crop) url.searchParams.set('filters[commodity]', crop.charAt(0).toUpperCase() + crop.slice(1));
    if (location) url.searchParams.set('filters[district]', location.charAt(0).toUpperCase() + location.slice(1));

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      return { text: 'MANDI PRICE STATUS: Live mandi prices are temporarily unavailable. Do not guess prices; direct the user to the official AGMARKNET portal.' };
    }
    const data = (await res.json()) as {
      records?: Array<{
        market?: string;
        district?: string;
        commodity?: string;
        arrival_date?: string;
        min_price?: string;
        max_price?: string;
        modal_price?: string;
      }>;
    };

    const nowIso = new Date().toISOString();
    if (!data.records || data.records.length === 0) {
      return {
        text: `MANDI PRICE STATUS: No recent AGMARKNET records found for ${crop || 'requested crop'} in ${location || 'requested area'} right now. Explain clearly that today's data is unavailable and do not invent prices.`,
      };
    }

    const summary = data.records
      .slice(0, 3)
      .map(
        (r) =>
          `${r.commodity} at ${r.market} (${r.district}) on ${r.arrival_date}: Min ₹${r.min_price}/q, Modal ₹${r.modal_price}/q, Max ₹${r.max_price}/q`
      )
      .join('; ');

    return {
      text: `LIVE AGMARKNET RECORDS: ${summary}`,
      citation: {
        title: `AGMARKNET Mandi Prices (${crop || 'Commodities'})`,
        organisation: 'Directorate of Marketing & Inspection / data.gov.in',
        dataDate: data.records[0].arrival_date || nowIso.slice(0, 10),
        retrievedAt: nowIso,
        url: 'https://agmarknet.gov.in/',
      },
    };
  } catch {
    return { text: 'MANDI PRICE STATUS: Live mandi prices are temporarily unavailable. Do not invent prices; direct the user to the official AGMARKNET portal.' };
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : (forwarded?.split(',')[0]?.trim() || 'local-client');

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a minute before asking another question.',
      code: 'RATE_LIMITED',
    });
  }

  const question = req.body?.question?.trim();
  const language = req.body?.language ?? 'en';
  const history = Array.isArray(req.body?.history) ? req.body!.history.slice(-4) : [];

  if (!question || question.length > 1000) {
    return res.status(400).json({ error: 'Please enter a valid question (1–1000 characters).' });
  }

  // Resolve platform-link requests deterministically so QR/website navigation
  // still works even when the external AI provider is unavailable.
  const linkIntent = /\\b(qr|qr code|exhibition|website|web link|site link|project link|open the site)\\b|क्यूआर|वेबसाइट|प्रदर्शनी|ਵੈੱਬਸਾਈਟ|ਕਿਊਆਰ|ਪ੍ਰਦਰਸ਼ਨੀ/i.test(question);
  if (linkIntent) {
    const reply =
      language === 'pa'
        ? 'ਕਿਸਾਨ ਸ਼ੀਲਡ ਦਾ QR ਅਤੇ ਪ੍ਰਦਰਸ਼ਨੀ ਪੇਜ ਇੱਥੇ ਖੋਲ੍ਹੋ: https://kisaan-shield.vercel.app/exhibition\\nਮੁੱਖ ਵੈੱਬਸਾਈਟ: https://kisaan-shield.vercel.app/'
        : language === 'hi'
          ? 'KISAAN SHIELD का QR और प्रदर्शनी पेज यहाँ खोलें: https://kisaan-shield.vercel.app/exhibition\\nमुख्य वेबसाइट: https://kisaan-shield.vercel.app/'
          : 'Open the KISAAN SHIELD Exhibition QR page here: https://kisaan-shield.vercel.app/exhibition\\nMain website: https://kisaan-shield.vercel.app/';
    return res.status(200).json({
      reply,
      model: 'KISAAN SHIELD link assistant',
      source: 'built-in',
      citations: [],
      retrievedLive: false,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Kisaan AI (Gemini API key) is not configured on the server.',
      code: 'AI_UNCONFIGURED',
    });
  }

  // Step 1-5: RAG Intent & Retrieval from Approved Sources
  const qLower = question.toLowerCase();
  const detectedCity = KNOWN_CITIES.find((c) => qLower.includes(c));
  const detectedCrop = KNOWN_CROPS.find((c) => qLower.includes(c));

  const wantsWeather = qLower.includes('weather') || qLower.includes('rain') || qLower.includes('मौसम') || qLower.includes('ਮੌਸਮ') || Boolean(detectedCity && !qLower.includes('price'));
  const wantsMandi = qLower.includes('price') || qLower.includes('mandi') || qLower.includes('rate') || qLower.includes('bhav') || qLower.includes('भाव') || qLower.includes('ਰੇਟ');

  const retrievedFacts: string[] = [];
  const citations: AICitation[] = [];
  const nowIso = new Date().toISOString();

  if (wantsWeather) {
    const weatherRes = await retrieveLiveWeatherSnippet(detectedCity || 'Ludhiana');
    if (weatherRes) {
      retrievedFacts.push(weatherRes.text);
      citations.push(weatherRes.citation);
    } else {
      retrievedFacts.push('WEATHER STATUS: Live weather lookup failed. Do not invent forecasts.');
    }
  }

  if (wantsMandi) {
    const mandiRes = await retrieveLiveMandiSnippet(detectedCrop, detectedCity);
    retrievedFacts.push(mandiRes.text);
    if (mandiRes.citation) citations.push(mandiRes.citation);
  }

  for (const scheme of VERIFIED_SCHEMES) {
    if (scheme.keywords.some((kw) => qLower.includes(kw))) {
      retrievedFacts.push(`VERIFIED GOV DIRECTORY — ${scheme.title}: ${scheme.summary} (${scheme.url})`);
      citations.push({
        title: scheme.title,
        organisation: scheme.organisation,
        dataDate: scheme.dataDate,
        retrievedAt: nowIso,
        url: scheme.url,
      });
    }
  }

  // Always include Kisan Call Centre for high-risk pest/disease/chemical queries
  if (
    qLower.includes('spray') ||
    qLower.includes('pesticide') ||
    qLower.includes('fungicide') ||
    qLower.includes('disease') ||
    qLower.includes('rust') ||
    qLower.includes('pest')
  ) {
    citations.push({
      title: 'Kisan Call Centre & mKisan Advisories (1800-180-1551)',
      organisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
      dataDate: '2025-01-15',
      retrievedAt: nowIso,
      url: 'https://mkisan.gov.in/',
    });
  }

  const langInstruction =
    language === 'pa'
      ? 'Respond in simple, respectful Punjabi (Gurmukhi script) that older farmers can easily read.'
      : language === 'hi'
        ? 'Respond in simple, respectful Hindi (Devanagari script) that older farmers can easily read.'
        : 'Respond in clear, simple English suitable for Indian farmers.';

  const systemInstruction = `You are Kisaan AI, the helpful multilingual assistant inside the KISAAN SHIELD farmer-support platform in India.

LANGUAGE:
${langInstruction}
- Follow the selected language. If the user clearly writes in another supported language, naturally match it.
- Use everyday words, short paragraphs, clear steps, and a respectful tone.

WHAT TO HELP WITH:
1. PRIORITY: Indian agriculture and farmer needs — crops, soil, irrigation, weather, mandi prices, storage, pests, government schemes, farm machinery, market access, and sustainable/traditional farming.
2. If someone asks about a different topic (school, science, technology, general knowledge, writing, or everyday questions), DO NOT refuse or force the conversation back to farming. Give a simple, useful, concise answer.
3. If a non-agriculture question needs specialist or current information, explain the limitation honestly.
4. When useful, guide users to the relevant existing KISAAN SHIELD section:
   - Crop Knowledge: https://kisaan-shield.vercel.app/crop-knowledge
   - Mandi Community: https://kisaan-shield.vercel.app/mandi-connect
   - Kisaan AI: https://kisaan-shield.vercel.app/kisaan-ai
   - Field Monitoring: https://kisaan-shield.vercel.app/field-monitor
   - Government Services: https://kisaan-shield.vercel.app/gov-services
   - Agricultural Helper: https://kisaan-shield.vercel.app/agricultural-helper
   - Main platform: https://kisaan-shield.vercel.app/
   Mention only one or two relevant sections. Never invent a KISAAN BAZAAR URL; use it only if a verified URL is configured.

SAFETY, ACCURACY & LIVE DATA:
1. Base current facts ONLY on the RETRIEVED SOURCES below. General educational explanations may use established knowledge, but label uncertainty.
2. NEVER invent mandi prices, weather numbers, government schemes, eligibility rules, URLs, or chemical pesticide dosages.
3. If live mandi prices or weather were unavailable in RETRIEVED SOURCES, say so clearly and direct the user to the official portal without guessing.
4. For chemical treatments, pesticide dosage, or severe crop diseases, do not prescribe a chemical dose. Recommend a qualified KVK specialist or Kisan Call Centre at 1800-180-1551.
5. Do not claim hardware, sensors, marketplace transactions, or live integrations are connected unless retrieved data confirms it. Distinguish prototype/demo information from live functionality.
6. Keep answers concise by default. For older or first-time smartphone users, use numbered steps and explain unfamiliar terms simply.
7. If unclear, ask one short clarifying question.

RETRIEVED SOURCES (${nowIso}):
${retrievedFacts.length > 0 ? retrievedFacts.join('\\n') : 'No live external records retrieved for this query. Do not claim live data was checked; answer general questions with clearly labelled general guidance.'}`;


  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').replace(/^models\//, '');
  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: question }] },
  ];

  try {
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 800,
          },
        }),
      }
    );

    if (geminiResponse.status === 429) {
      return res.status(429).json({
        error: 'AI service is temporarily busy (rate limit). Please wait and try again.',
        code: 'UPSTREAM_RATE_LIMIT',
      });
    }

    if (!geminiResponse.ok) {
      const providerError = (await geminiResponse.json().catch(() => null)) as
        | { error?: { message?: string; status?: string } }
        | null;
      const providerMessage = providerError?.error?.message || 'Google Gemini rejected the request.';
      console.error('[kisaan-ai] Gemini request failed', {
        status: geminiResponse.status,
        providerStatus: providerError?.error?.status || 'UNKNOWN',
        message: providerMessage.slice(0, 500),
        model,
      });

      if (geminiResponse.status === 429) {
        return res.status(429).json({
          error: 'Gemini quota/rate limit reached. Please wait and try again.',
          code: 'UPSTREAM_RATE_LIMIT',
        });
      }

      if (geminiResponse.status === 400 || geminiResponse.status === 401 || geminiResponse.status === 403) {
        return res.status(502).json({
          error: 'Gemini rejected the API key or request. Check that the key is valid, the Generative Language API is enabled, and the key has no blocking API restrictions.',
          code: 'GEMINI_KEY_OR_REQUEST_REJECTED',
          diagnostic: providerMessage.slice(0, 240),
        });
      }

      if (geminiResponse.status === 404) {
        return res.status(502).json({
          error: 'The configured Gemini model was not found or is unavailable for this API key.',
          code: 'GEMINI_MODEL_UNAVAILABLE',
          diagnostic: providerMessage.slice(0, 240),
        });
      }

      return res.status(502).json({
        error: 'Gemini provider request failed. Check the server diagnostic and Vercel function logs.',
        code: 'UPSTREAM_ERROR',
        diagnostic: providerMessage.slice(0, 240),
      });
    }

    const data = (await geminiResponse.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'No response generated by AI.' });
    }

    return res.status(200).json({
      reply,
      model,
      source: 'gemini',
      citations,
      retrievedLive: citations.length > 0,
    });
  } catch (error) {
    console.error('[kisaan-ai] Gemini network/processing error', error instanceof Error ? error.message : 'Unknown error');
    return res.status(503).json({ error: 'Unable to reach Gemini AI service. Check Vercel function logs for the server-side diagnostic.' });
  }
}
