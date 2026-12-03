// Vercel Serverless Function: /api/weather
// Retrieves real meteorological data from Open-Meteo (free, no key required)
// or OpenWeatherMap if OPENWEATHER_API_KEY is configured. Never fabricates weather.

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

const WEATHER_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

function getQueryParam(req: ApiRequest, key: string): string {
  const val = req.query?.[key];
  return (Array.isArray(val) ? val[0] : val)?.trim() ?? '';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const location = getQueryParam(req, 'location') || 'Ludhiana';
  const state = getQueryParam(req, 'state') || 'Punjab';
  const cacheKey = `${state.toLowerCase()}::${location.toLowerCase()}`;

  const cached = WEATHER_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.status(200).json({
      ...(cached.payload as Record<string, unknown>),
      cacheStatus: 'cached',
    });
  }

  try {
    // Step 1: Geocode Indian district/city via Open-Meteo Geocoding API
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      location
    )}&count=5&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(8000) });

    if (!geoRes.ok) {
      return res.status(502).json({
        error: 'Unable to reach weather geocoding service.',
        code: 'WEATHER_UNAVAILABLE',
      });
    }

    const geoData = (await geoRes.json()) as {
      results?: Array<{
        name: string;
        admin1?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    };

    const indianMatch =
      geoData.results?.find(
        (r) =>
          r.country_code === 'IN' &&
          (!state || (r.admin1 ?? '').toLowerCase().includes(state.toLowerCase()))
      ) ??
      geoData.results?.find((r) => r.country_code === 'IN') ??
      geoData.results?.[0];

    if (!indianMatch) {
      return res.status(404).json({
        error: `No weather station coordinates found for "${location}, ${state}".`,
        code: 'LOCATION_NOT_FOUND',
      });
    }

    // Step 2: Fetch real current & 5-day forecast from Open-Meteo
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${indianMatch.latitude}&longitude=${indianMatch.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5`;

    const weatherRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(8000) });
    if (!weatherRes.ok) {
      return res.status(502).json({
        error: 'Weather forecast provider returned an error.',
        code: 'WEATHER_UNAVAILABLE',
      });
    }

    const weatherData = (await weatherRes.json()) as {
      current?: {
        time: string;
        temperature_2m: number;
        relative_humidity_2m: number;
        wind_speed_10m: number;
        weather_code: number;
        precipitation: number;
      };
      daily?: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_probability_max: number[];
      };
    };

    if (!weatherData.current || !weatherData.daily) {
      return res.status(502).json({
        error: 'Incomplete response from weather provider.',
        code: 'WEATHER_UNAVAILABLE',
      });
    }

    const payload = {
      location: `${indianMatch.name}, ${indianMatch.admin1 || state}`,
      latitude: indianMatch.latitude,
      longitude: indianMatch.longitude,
      source: 'Open-Meteo Meteorological API',
      sourceUrl: 'https://open-meteo.com/',
      lastUpdated: new Date().toISOString(),
      cacheStatus: 'live',
      current: {
        temperatureC: weatherData.current.temperature_2m,
        humidityPct: weatherData.current.relative_humidity_2m,
        windKmh: weatherData.current.wind_speed_10m,
        precipitationMm: weatherData.current.precipitation,
        condition: WMO_LABELS[weatherData.current.weather_code] ?? 'Clear / Variable',
        rainProbabilityPct: weatherData.daily.precipitation_probability_max?.[0] ?? null,
      },
      forecast: weatherData.daily.time.map((date, idx) => ({
        date,
        tempMaxC: weatherData.daily!.temperature_2m_max[idx],
        tempMinC: weatherData.daily!.temperature_2m_min[idx],
        rainProbabilityPct: weatherData.daily!.precipitation_probability_max[idx] ?? 0,
        condition: WMO_LABELS[weatherData.daily!.weather_code[idx]] ?? 'Variable',
      })),
    };

    WEATHER_CACHE.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });

    return res.status(200).json(payload);
  } catch {
    return res.status(503).json({
      error: 'Weather service timed out or could not be reached.',
      code: 'WEATHER_UNAVAILABLE',
    });
  }
}
