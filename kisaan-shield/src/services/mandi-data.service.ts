export interface MandiPriceRecord {
  state: string;
  district: string;
  mandi: string;
  crop: string;
  variety: string;
  marketDate: string;
  minPriceInr: number | null;
  maxPriceInr: number | null;
  modalPriceInr: number | null;
}

export interface MandiPriceResponse {
  available: boolean;
  source: string;
  sourceUrl: string;
  lastUpdated: string;
  cacheStatus: 'live' | 'cached' | 'unavailable';
  disclaimer: string;
  error?: string;
  records: MandiPriceRecord[];
}

export async function fetchLiveMandiPrices(filters: {
  crop?: string;
  state?: string;
  district?: string;
  mandi?: string;
  date?: string;
}): Promise<MandiPriceResponse> {
  const params = new URLSearchParams();
  if (filters.crop) params.set('crop', filters.crop);
  if (filters.state) params.set('state', filters.state);
  if (filters.district) params.set('district', filters.district);
  if (filters.mandi) params.set('mandi', filters.mandi);
  if (filters.date) params.set('date', filters.date);

  try {
    const res = await fetch(`/api/mandi-prices?${params.toString()}`, {
      signal: AbortSignal.timeout(10000),
    });
    const contentType = res.headers.get('content-type') || '';

    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        source: string;
        sourceUrl: string;
        lastUpdated: string;
        cacheStatus: 'live' | 'cached';
        disclaimer: string;
        records: MandiPriceRecord[];
      };
      return {
        available: true,
        source: data.source,
        sourceUrl: data.sourceUrl,
        lastUpdated: data.lastUpdated,
        cacheStatus: data.cacheStatus,
        disclaimer: data.disclaimer,
        records: data.records,
      };
    }

    if (contentType.includes('application/json')) {
      const err = (await res.json()) as { error?: string };
      return {
        available: false,
        source: 'AGMARKNET / data.gov.in',
        sourceUrl: 'https://agmarknet.gov.in/',
        lastUpdated: new Date().toISOString(),
        cacheStatus: 'unavailable',
        disclaimer: 'Live mandi prices require DATA_GOV_IN_API_KEY configured on the server.',
        error: err.error || 'Official mandi price feed is currently unavailable.',
        records: [],
      };
    }

    return {
      available: false,
      source: 'AGMARKNET / data.gov.in',
      sourceUrl: 'https://agmarknet.gov.in/',
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'unavailable',
      disclaimer:
        'Live AGMARKNET API route (/api/mandi-prices) is served via Vercel Functions with DATA_GOV_IN_API_KEY.',
      error:
        'Live mandi price API is unavailable in local static dev mode. Deploy to Vercel or run `vercel dev` with DATA_GOV_IN_API_KEY, or check official AGMARKNET directly.',
      records: [],
    };
  } catch {
    return {
      available: false,
      source: 'AGMARKNET / data.gov.in',
      sourceUrl: 'https://agmarknet.gov.in/',
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'unavailable',
      disclaimer: 'Could not reach AGMARKNET price endpoint.',
      error: 'Network timeout or server unavailable while loading mandi prices.',
      records: [],
    };
  }
}
