// Vercel Serverless Function: /api/mandi-prices
// Connects to official Government of India data.gov.in AGMARKNET dataset API.
// Requires server-side DATA_GOV_IN_API_KEY. Never invents or fabricates prices.

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

const MANDI_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

// Official AGMARKNET Daily Mandi Price Resource ID on data.gov.in
const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

function getParam(req: ApiRequest, key: string): string {
  const val = req.query?.[key];
  return (Array.isArray(val) ? val[0] : val)?.trim() ?? '';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.DATA_GOV_IN_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      available: false,
      source: 'AGMARKNET / data.gov.in',
      sourceUrl: 'https://agmarknet.gov.in/',
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'unavailable',
      disclaimer: 'Live market prices are temporarily unavailable. Check the official market portals for the latest reported rates.',
      records: [],
    });
  }

  const state = getParam(req, 'state');
  const district = getParam(req, 'district');
  const commodity = getParam(req, 'crop');
  const market = getParam(req, 'mandi');
  const arrivalDate = getParam(req, 'date');

  const cacheKey = `${state}|${district}|${commodity}|${market}|${arrivalDate}`.toLowerCase();
  const cached = MANDI_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.status(200).json({
      ...(cached.payload as Record<string, unknown>),
      cacheStatus: 'cached',
    });
  }

  const url = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '30');

  if (state) url.searchParams.set('filters[state]', state);
  if (district) url.searchParams.set('filters[district]', district);
  if (commodity) url.searchParams.set('filters[commodity]', commodity);
  if (market) url.searchParams.set('filters[market]', market);
  if (arrivalDate) url.searchParams.set('filters[arrival_date]', arrivalDate);

  try {
    const upstream = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) });
    if (!upstream.ok) {
      return res.status(200).json({
        available: false,
        source: 'AGMARKNET / data.gov.in',
        sourceUrl: 'https://agmarknet.gov.in/',
        lastUpdated: new Date().toISOString(),
        cacheStatus: 'unavailable',
        disclaimer: 'Live market prices are temporarily unavailable. Check the official market portals for the latest reported rates.',
        records: [],
      });
    }

    const json = (await upstream.json()) as {
      updated_date?: string;
      records?: Array<{
        state?: string;
        district?: string;
        market?: string;
        commodity?: string;
        variety?: string;
        arrival_date?: string;
        min_price?: string | number;
        max_price?: string | number;
        modal_price?: string | number;
      }>;
    };

    const records = (json.records ?? []).map((r) => ({
      state: r.state || state || 'Unknown',
      district: r.district || district || 'Unknown',
      mandi: r.market || 'Unknown Mandi',
      crop: r.commodity || commodity || 'Unknown',
      variety: r.variety || 'Standard',
      marketDate: r.arrival_date || 'Date not reported',
      minPriceInr: Number(r.min_price) || null,
      maxPriceInr: Number(r.max_price) || null,
      modalPriceInr: Number(r.modal_price) || null,
    }));

    const payload = {
      available: records.length > 0,
      source: 'AGMARKNET via Open Government Data (data.gov.in)',
      sourceUrl: 'https://agmarknet.gov.in/',
      datasetUpdated: json.updated_date || null,
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'live',
      disclaimer:
        'Mandi prices vary by market, crop quality, moisture, grade, and daily trading conditions. Prices shown reflect the reported market date.',
      records,
    };

    MANDI_CACHE.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return res.status(200).json(payload);
  } catch {
    return res.status(200).json({
      available: false,
      source: 'AGMARKNET / data.gov.in',
      sourceUrl: 'https://agmarknet.gov.in/',
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'unavailable',
      disclaimer: 'Live market prices are temporarily unavailable. Check the official market portals for the latest reported rates.',
      records: [],
    });
  }
}
