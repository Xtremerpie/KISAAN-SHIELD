export interface WeatherForecastDay {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbabilityPct: number;
  condition: string;
}

export interface WeatherResult {
  location: string;
  source: string;
  sourceUrl: string;
  lastUpdated: string;
  cacheStatus: 'live' | 'cached';
  current: {
    temperatureC: number;
    humidityPct: number;
    windKmh: number;
    precipitationMm: number;
    condition: string;
    rainProbabilityPct: number | null;
  };
  forecast: WeatherForecastDay[];
}

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  51: 'Light drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  80: 'Rain showers',
  95: 'Thunderstorm',
};

const localCache = new Map<string, { expiresAt: number; data: WeatherResult }>();

export async function fetchLiveWeather(location: string, state: string): Promise<WeatherResult> {
  const key = `${state.toLowerCase()}::${location.toLowerCase()}`;
  const cached = localCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, cacheStatus: 'cached' };
  }

  // Prefer server-side /api/weather (Vercel serverless)
  try {
    const res = await fetch(
      `/api/weather?location=${encodeURIComponent(location)}&state=${encodeURIComponent(state)}`,
      { signal: AbortSignal.timeout(9000) }
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as WeatherResult;
      localCache.set(key, { expiresAt: Date.now() + 10 * 60 * 1000, data });
      return data;
    }
    if (res.status >= 400 && contentType.includes('application/json')) {
      const errBody = (await res.json()) as { error?: string };
      throw new Error(errBody.error || 'Weather service unavailable.');
    }
  } catch (err) {
    // Only fall back to direct Open-Meteo public CORS API during local `npm run dev` where /api/* isn't served
    if (!import.meta.env.DEV) {
      throw err instanceof Error ? err : new Error('Weather service unavailable.');
    }
  }

  // Direct Open-Meteo lookup for local Vite dev server (no API key required)
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=5&language=en&format=json`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!geoRes.ok) throw new Error('Unable to reach Open-Meteo geocoding service.');

  const geoData = (await geoRes.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  const match =
    geoData.results?.find(
      (r) =>
        r.country_code === 'IN' &&
        (!state || (r.admin1 ?? '').toLowerCase().includes(state.toLowerCase()))
    ) ?? geoData.results?.find((r) => r.country_code === 'IN');

  if (!match) {
    throw new Error(`No Indian weather station coordinates found for ${location}, ${state}.`);
  }

  const forecastRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${match.latitude}&longitude=${match.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!forecastRes.ok) throw new Error('Unable to fetch Open-Meteo forecast.');

  const w = (await forecastRes.json()) as {
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      wind_speed_10m: number;
      weather_code: number;
      precipitation: number;
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: number[];
    };
  };

  const result: WeatherResult = {
    location: `${match.name}, ${match.admin1 || state}`,
    source: 'Open-Meteo Meteorological API',
    sourceUrl: 'https://open-meteo.com/',
    lastUpdated: new Date().toISOString(),
    cacheStatus: 'live',
    current: {
      temperatureC: w.current.temperature_2m,
      humidityPct: w.current.relative_humidity_2m,
      windKmh: w.current.wind_speed_10m,
      precipitationMm: w.current.precipitation,
      condition: WMO_LABELS[w.current.weather_code] ?? 'Variable',
      rainProbabilityPct: w.daily.precipitation_probability_max?.[0] ?? null,
    },
    forecast: w.daily.time.map((date, idx) => ({
      date,
      tempMaxC: w.daily.temperature_2m_max[idx],
      tempMinC: w.daily.temperature_2m_min[idx],
      rainProbabilityPct: w.daily.precipitation_probability_max[idx] ?? 0,
      condition: WMO_LABELS[w.daily.weather_code[idx]] ?? 'Variable',
    })),
  };

  localCache.set(key, { expiresAt: Date.now() + 10 * 60 * 1000, data: result });
  return result;
}
