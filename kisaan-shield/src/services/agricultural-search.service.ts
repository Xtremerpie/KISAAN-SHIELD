export interface AgriSearchResult {
  title: string;
  url: string;
  snippet: string;
  organisation: string;
  publishedDate?: string | null;
}

export interface AgriSearchResponse {
  available: boolean;
  source: string;
  retrievedAt: string;
  results: AgriSearchResult[];
  error?: string;
}

export async function searchAuthoritativeAgriculture(query: string): Promise<AgriSearchResponse> {
  try {
    const res = await fetch(`/api/agricultural-search?q=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(10000),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        source: string;
        retrievedAt: string;
        results: AgriSearchResult[];
      };
      return {
        available: true,
        source: data.source,
        retrievedAt: data.retrievedAt,
        results: data.results,
      };
    }
    if (contentType.includes('application/json')) {
      const err = (await res.json()) as { error?: string };
      return {
        available: false,
        source: 'Authoritative Agricultural Search',
        retrievedAt: new Date().toISOString(),
        results: [],
        error: err.error || 'Live agricultural search is unavailable.',
      };
    }
  } catch {
    // Handle timeout or offline gracefully
  }

  return {
    available: false,
    source: 'Authoritative Agricultural Search',
    retrievedAt: new Date().toISOString(),
    results: [],
    error: 'Live web search API is not configured or unavailable.',
  };
}
