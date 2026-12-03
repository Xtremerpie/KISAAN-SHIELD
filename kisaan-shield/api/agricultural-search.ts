// Vercel Serverless Function: /api/agricultural-search
// Authoritative agricultural search via Google Custom Search (GOOGLE_SEARCH_API_KEY + GOOGLE_CSE_ID)
// or Tavily (TAVILY_API_KEY) restricted to Indian agricultural & government domains.
// Never invents web search results.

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

const AUTHORITATIVE_DOMAINS = [
  'icar.org.in',
  'agricoop.nic.in',
  'agmarknet.gov.in',
  'pmkisan.gov.in',
  'pmfby.gov.in',
  'enam.gov.in',
  'soilhealth.dac.gov.in',
  'mkisan.gov.in',
  'agrimachinery.nic.in',
  'imd.gov.in',
  'vikaspedia.in',
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const qRaw = req.query?.q;
  const query = (Array.isArray(qRaw) ? qRaw[0] : qRaw)?.trim() ?? '';
  if (!query || query.length > 200) {
    return res.status(400).json({ error: 'Please provide a search query (1–200 characters).' });
  }

  const tavilyKey = process.env.TAVILY_API_KEY;
  const googleKey = process.env.GOOGLE_SEARCH_API_KEY;
  const googleCx = process.env.GOOGLE_CSE_ID;

  try {
    if (tavilyKey) {
      const tavilyRes = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          api_key: tavilyKey,
          query,
          search_depth: 'basic',
          max_results: 5,
          include_domains: AUTHORITATIVE_DOMAINS,
        }),
      });

      if (tavilyRes.ok) {
        const data = (await tavilyRes.json()) as {
          results?: Array<{ title: string; url: string; content: string; published_date?: string }>;
        };
        return res.status(200).json({
          source: 'Tavily Authoritative Agricultural Search',
          retrievedAt: new Date().toISOString(),
          liveSearch: true,
          results: (data.results ?? []).map((r) => ({
            title: r.title,
            url: r.url,
            snippet: r.content,
            organisation: new URL(r.url).hostname,
            publishedDate: r.published_date || null,
          })),
        });
      }
    }

    if (googleKey && googleCx) {
      const domainFilter = AUTHORITATIVE_DOMAINS.slice(0, 6)
        .map((d) => `site:${d}`)
        .join(' OR ');
      const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(
        googleKey
      )}&cx=${encodeURIComponent(googleCx)}&q=${encodeURIComponent(`${query} (${domainFilter})`)}&num=5`;

      const gRes = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (gRes.ok) {
        const gData = (await gRes.json()) as {
          items?: Array<{ title: string; link: string; snippet: string; displayLink?: string }>;
        };
        return res.status(200).json({
          source: 'Google Custom Search (Authoritative Agri Domains)',
          retrievedAt: new Date().toISOString(),
          liveSearch: true,
          results: (gData.items ?? []).map((item) => ({
            title: item.title,
            url: item.link,
            snippet: item.snippet,
            organisation: item.displayLink || new URL(item.link).hostname,
            publishedDate: null,
          })),
        });
      }
    }

    return res.status(503).json({
      error:
        'Live authoritative web search requires TAVILY_API_KEY or GOOGLE_SEARCH_API_KEY + GOOGLE_CSE_ID on the server.',
      code: 'SEARCH_UNCONFIGURED',
      liveSearch: false,
      results: [],
    });
  } catch {
    return res.status(503).json({
      error: 'Agricultural search service is temporarily unavailable.',
      code: 'SEARCH_UNAVAILABLE',
      liveSearch: false,
      results: [],
    });
  }
}
