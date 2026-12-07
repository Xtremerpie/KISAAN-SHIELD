import React, { useEffect, useState } from 'react';
import {
  Activity,
  CloudRain,
  CloudSun,
  Droplets,
  ExternalLink,
  MapPin,
  RefreshCw,
  Wind,
} from 'lucide-react';
import {
  DataLoading,
  DataSourceLabel,
  LastUpdated,
} from '../components/DataStatus';
import { useAuth } from '../contexts/AuthContext';
import { INDIAN_REGIONS } from '../data/indianRegions';
import { fetchLiveWeather, type WeatherResult } from '../services/weather.service';

export function FieldMonitorPage() {
  const { user } = useAuth();

  // Real Weather State (Open-Meteo)
  const [weatherState, setWeatherState] = useState(user?.state ?? 'Punjab');
  const [weatherCity, setWeatherCity] = useState(user?.district ?? 'Ludhiana');
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const stateObj = INDIAN_REGIONS.find((r) => r.state === weatherState) ?? INDIAN_REGIONS[0];

  const loadWeather = async (city: string, state: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchLiveWeather(city, state);
      setWeather(data);
    } catch (err) {
      setWeatherError('Weather updates are temporarily unavailable. Please try again later.');
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(weatherCity, weatherState);
  }, [weatherCity, weatherState]);


  return (
    <div className="space-y-7">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0d3324] via-[#145b3c] to-[#0b241b] p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10 bg-white/[0.04]" />
        <div className="pointer-events-none absolute -bottom-28 right-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-100">
              <Activity className="h-3.5 w-3.5" /> SMART FARM FIELD CENTRE
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              Field Monitoring
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/85 sm:text-base">
              Weather intelligence, field sensor readings and crop-focused insights — together in one simple workspace.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-100/90">
              <span className="rounded-full bg-white/10 px-3 py-1.5">Live weather</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">ESP32 / ESP8266</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">Kisaan AI insights</span>
            </div>
          </div>
          <a
            href="https://feild-monitor-system.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Open Dedicated Monitor <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* SECTION A: LIVE LOCAL WEATHER + FIVE DAY FORECAST */}
      <section className="overflow-hidden rounded-[1.75rem] border border-sky-100 bg-white shadow-sm dark:border-sky-950 dark:bg-[#111d19]">
        <div className="border-b border-sky-100 bg-gradient-to-r from-sky-50 via-white to-emerald-50 px-5 py-5 dark:border-sky-950 dark:from-[#132b30] dark:via-[#111d19] dark:to-[#14271d] sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-sky-100 p-3 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                <CloudSun className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">Weather intelligence</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">Local Weather & 5-Day Forecast</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Live conditions and upcoming weather for your selected district</p>
              </div>
            </div>
            {weather && (
              <div className="flex flex-wrap items-center gap-2">
                <DataSourceLabel source={weather.source} status={weather.cacheStatus} />
                <LastUpdated isoDate={weather.lastUpdated} />
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">State</span>
              <select
                value={weatherState}
                onChange={(e) => {
                  const next = e.target.value;
                  setWeatherState(next);
                  const found = INDIAN_REGIONS.find((r) => r.state === next);
                  if (found) setWeatherCity(found.districts[0]);
                }}
                className="ks-input"
              >
                {INDIAN_REGIONS.map((r) => (
                  <option key={r.state} value={r.state}>{r.state}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">District</span>
              <select
                value={stateObj.districts.includes(weatherCity) ? weatherCity : ''}
                onChange={(e) => { if (e.target.value) setWeatherCity(e.target.value); }}
                className="ks-input"
              >
                <option value="">Select District</option>
                {stateObj.districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Search another location</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={weatherCity}
                  onChange={(e) => setWeatherCity(e.target.value)}
                  placeholder="City or district"
                  className="ks-input"
                />
                <button
                  type="button"
                  onClick={() => loadWeather(weatherCity, weatherState)}
                  className="ks-btn-secondary px-3"
                  aria-label="Refresh weather"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </label>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {weatherLoading && <DataLoading message="Fetching live local weather and five-day forecast..." />}
          {!weatherLoading && weatherError && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
              <p className="font-semibold">Weather updates are temporarily unavailable.</p>
              <p className="mt-1 text-xs">Please try again in a moment. Sensor monitoring and the rest of the platform remain available.</p>
              <button type="button" onClick={() => loadWeather(weatherCity, weatherState)} className="ks-btn-secondary mt-3 py-2 text-xs">Try again</button>
            </div>
          )}

          {!weatherLoading && !weatherError && weather && (
            <>
              <div className="grid gap-4 lg:grid-cols-[1.05fr_1.95fr]">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e7490] to-[#164e63] p-5 text-white">
                  <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
                  <div className="relative">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-100">
                      <MapPin className="h-3.5 w-3.5" /> {weather.location}
                    </div>
                    <p className="mt-5 text-sm font-medium text-sky-100">Current conditions</p>
                    <div className="mt-1 flex items-end gap-2">
                      <span className="text-5xl font-black tracking-tight">{weather.current.temperatureC}°</span>
                      <span className="pb-1 text-sm text-sky-100">C</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold">{weather.current.condition}</p>
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-white/10 p-3">
                        <span className="text-[11px] text-sky-100">Feels like / humidity</span>
                        <p className="mt-1 text-lg font-bold">{weather.current.humidityPct}%</p>
                        <span className="text-[10px] text-sky-100">Relative humidity</span>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3">
                        <span className="text-[11px] text-sky-100">Wind speed</span>
                        <p className="mt-1 text-lg font-bold">{weather.current.windKmh}</p>
                        <span className="text-[10px] text-sky-100">km/h</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-[#263b31] dark:bg-[#17251e]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400"><CloudRain className="h-4 w-4 text-sky-600" /> Rain chance</div>
                    <p className="mt-3 text-3xl font-black text-sky-700 dark:text-sky-300">{weather.current.rainProbabilityPct ?? '—'}{weather.current.rainProbabilityPct !== null ? '%' : ''}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Today</p>
                  </div>
                  <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-[#263b31] dark:bg-[#17251e]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400"><Droplets className="h-4 w-4 text-cyan-600" /> Humidity</div>
                    <p className="mt-3 text-3xl font-black text-slate-900 dark:text-white">{weather.current.humidityPct}%</p>
                    <p className="mt-1 text-[11px] text-slate-500">Relative humidity</p>
                  </div>
                  <div className="col-span-2 rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-[#263b31] dark:bg-[#17251e] sm:col-span-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400"><Wind className="h-4 w-4 text-teal-600" /> Precipitation</div>
                    <p className="mt-3 text-3xl font-black text-slate-900 dark:text-white">{weather.current.precipitationMm} <span className="text-base font-bold">mm</span></p>
                    <p className="mt-1 text-[11px] text-slate-500">Recorded now</p>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Next 5 days</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Daily temperature range and rain probability</p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">Forecast • {weather.forecast.length} days</span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {weather.forecast.slice(0, 5).map((day) => (
                    <div key={day.date} className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3.5 dark:border-sky-950 dark:bg-[#14242a]">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {new Date(day.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                      </p>
                      <CloudSun className="my-3 h-6 w-6 text-sky-600 dark:text-sky-300" />
                      <p className="min-h-8 text-[11px] font-medium text-slate-600 dark:text-slate-300">{day.condition}</p>
                      <p className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                        {Math.round(day.tempMaxC)}° <span className="text-sm font-semibold text-slate-400">/ {Math.round(day.tempMinC)}°</span>
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                        <CloudRain className="h-3.5 w-3.5" /> {day.rainProbabilityPct}% rain
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

    </div>
  );
}
