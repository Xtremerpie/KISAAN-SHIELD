import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CloudRain,
  CloudSun,
  Cpu,
  Droplets,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  DataLoading,
  DataSourceLabel,
  LastUpdated,
} from '../components/DataStatus';
import { DemoBadge } from '../components/DemoBadge';
import { SpeakButton } from '../components/SpeakButton';
import { SensorTimeSeriesChart } from '../components/charts/AgriCharts';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { INDIAN_REGIONS } from '../data/indianRegions';
import type { RegisteredSensorDevice, SensorReading } from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_FIELDS, generateDemoReadings } from '../services/field.service';
import {
  fetchRealReadingsForField,
  fetchUserDevices,
  registerIoTDevice,
  runFieldSixDayAnalysis,
} from '../services/iot.service';
import { fetchLiveWeather, type WeatherResult } from '../services/weather.service';

export function FieldMonitorPage() {
  const { t, language } = useLanguage();
  const { user, isDemoSession } = useAuth();

  // Real Weather State (Open-Meteo)
  const [weatherState, setWeatherState] = useState(user?.state ?? 'Punjab');
  const [weatherCity, setWeatherCity] = useState(user?.district ?? 'Ludhiana');
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Real IoT Devices vs Demo Telemetry (Strictly Separated)
  const [dataMode, setDataMode] = useState<'demo' | 'real'>('demo');
  const [devices, setDevices] = useState<RegisteredSensorDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [realReadings, setRealReadings] = useState<SensorReading[]>([]);

  // Device Registration Form
  const [showRegisterDevice, setShowRegisterDevice] = useState(false);
  const [devUid, setDevUid] = useState('');
  const [devName, setDevName] = useState('');
  const [devField, setDevField] = useState('');
  const [devCrop, setDevCrop] = useState('Wheat');
  const [devHardware, setDevHardware] = useState<'ESP8266 NodeMCU' | 'ESP32'>('ESP8266 NodeMCU');
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  // Demo Field State
  const [selectedFieldId, setSelectedFieldId] = useState(DEMO_FIELDS[0].id);
  const [range, setRange] = useState<'24h' | '6d'>('6d');
  const [customDemoReadings, setCustomDemoReadings] = useState<SensorReading[]>([]);

  // 6-Day AI Analysis State
  const [aiCrop, setAiCrop] = useState('Wheat');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<{ mode: string; analysis: string } | null>(null);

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

  useEffect(() => {
    if (user && !isDemoSession && isSupabaseConfigured) {
      fetchUserDevices(user.id).then((list) => {
        setDevices(list);
        if (list.length > 0) {
          setSelectedDeviceId(list[0].id);
        }
      });
    }
  }, [user, isDemoSession]);

  const activeDevice = devices.find((d) => d.id === selectedDeviceId) ?? null;

  useEffect(() => {
    if (dataMode !== 'real' || !activeDevice) return;
    fetchRealReadingsForField(activeDevice.field_id, range === '24h' ? 1 : 6).then(setRealReadings);

    if (!isSupabaseConfigured || !supabase) return;
    const channel = supabase
      .channel(`iot-field-${activeDevice.field_id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'sensor_readings',
          filter: `field_id=eq.${activeDevice.field_id}`,
        },
        (payload) => {
          const row = payload.new as SensorReading;
          if (!row.is_demo) {
            setRealReadings((prev) => [...prev, row]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [dataMode, activeDevice, range]);

  const selectedDemoField = DEMO_FIELDS.find((f) => f.id === selectedFieldId) ?? DEMO_FIELDS[0];

  const demoReadings = useMemo(() => {
    const base = generateDemoReadings(selectedFieldId, range);
    return [...base, ...customDemoReadings.filter((r) => r.field_id === selectedFieldId)];
  }, [selectedFieldId, range, customDemoReadings]);

  const displayedReadings = dataMode === 'real' ? realReadings : demoReadings;
  const latest = displayedReadings[displayedReadings.length - 1] ?? null;

  const handleSimulateReading = () => {
    const newReading: SensorReading = {
      id: `sim-${Date.now()}`,
      field_id: selectedFieldId,
      temperature_c: Number((18 + Math.random() * 14).toFixed(1)),
      soil_moisture_pct: Number((26 + Math.random() * 44).toFixed(1)),
      humidity_pct: Number((40 + Math.random() * 40).toFixed(1)),
      light_pct: Number((30 + Math.random() * 65).toFixed(1)),
      is_demo: true,
      recorded_at: new Date().toISOString(),
    };
    setCustomDemoReadings((prev) => [...prev.slice(-5), newReading]);
  };

  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setCreatedToken(null);
    if (!user || isDemoSession) {
      setRegError('Please sign in with a real Supabase account to register hardware devices.');
      return;
    }
    try {
      const { device, plainToken } = await registerIoTDevice({
        farmerId: user.id,
        deviceUid: devUid.trim(),
        deviceName: devName.trim(),
        fieldName: devField.trim(),
        cropName: devCrop.trim(),
        hardwareType: devHardware,
      });
      setDevices((prev) => [device, ...prev]);
      setSelectedDeviceId(device.id);
      setDataMode('real');
      setCreatedToken(plainToken);
      setDevUid('');
      setDevName('');
      setDevField('');
    } catch (err) {
      setRegError('The device could not be registered. Check your connection, account access, and device details, then try again.');
    }
  };

  const handleRunSixDayAI = async () => {
    if (displayedReadings.length === 0) return;
    setAiLoading(true);
    const res = await runFieldSixDayAnalysis({
      crop: aiCrop,
      fieldName: dataMode === 'real' ? activeDevice?.assigned_field || 'Connected Field' : selectedDemoField.name,
      periodDays: range === '24h' ? 1 : 6,
      isDemoMode: dataMode === 'demo',
      language,
      readings: displayedReadings,
    });
    setAiReport(res);
    setAiLoading(false);
  };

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

      {/* SECTION B: IoT SENSOR TELEMETRY (Strict Real vs Sample Readings Separation) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              IoT Field Sensor Telemetry
            </h2>
            {dataMode === 'demo' ? (
              <DemoBadge label="Sample sensor readings" />
            ) : (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                REAL HARDWARE MODE
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${dataMode === 'demo' ? 'bg-amber-600 text-white' : 'ks-btn-secondary py-2 text-xs'}`}
            >
              Sample Readings
            </button>
            <button
              type="button"
              onClick={() => setDataMode('real')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${dataMode === 'real' ? 'bg-brand-700 text-white' : 'ks-btn-secondary py-2 text-xs'}`}
            >
              Connected Hardware
            </button>
            <button
              type="button"
              onClick={() => setShowRegisterDevice(!showRegisterDevice)}
              className="ks-btn-secondary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Register ESP8266/ESP32
            </button>
          </div>
        </div>

        {/* Device Registration Panel */}
        {showRegisterDevice && (
          <div className="ks-card space-y-4 border-brand-400 p-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Register Physical ESP8266 NodeMCU / ESP32 Sensor Node
            </h3>
            {regError && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{regError}</p>}
            {createdToken && (
              <div className="space-y-2 rounded-xl border border-emerald-400 bg-emerald-50 p-4 text-xs text-emerald-950">
                <p className="font-bold">Device Registered! Copy your Device Auth Token (shown once):</p>
                <code className="block rounded bg-white p-2 font-mono font-bold text-slate-900">{createdToken}</code>
                <p>POST telemetry via Wi-Fi to <code>/api/sensor-ingest</code> with header <code>x-device-token</code>.</p>
              </div>
            )}
            <form onSubmit={handleRegisterDevice} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input type="text" required value={devUid} onChange={(e) => setDevUid(e.target.value)} placeholder="Device ID (e.g., ESP32-FIELD-01)" className="ks-input text-xs" />
              <input type="text" required value={devName} onChange={(e) => setDevName(e.target.value)} placeholder="Device Name" className="ks-input text-xs" />
              <input type="text" required value={devField} onChange={(e) => setDevField(e.target.value)} placeholder="Assigned Field Name" className="ks-input text-xs" />
              <input type="text" required value={devCrop} onChange={(e) => setDevCrop(e.target.value)} placeholder="Crop Name" className="ks-input text-xs" />
              <select value={devHardware} onChange={(e) => setDevHardware(e.target.value as 'ESP8266 NodeMCU' | 'ESP32')} className="ks-input text-xs">
                <option value="ESP8266 NodeMCU">ESP8266 NodeMCU</option>
                <option value="ESP32">ESP32</option>
              </select>
              <button type="submit" className="ks-btn-primary py-2 text-xs">Register Device</button>
            </form>
          </div>
        )}

        {/* Controls Bar */}
        <div className="ks-card flex flex-wrap items-center justify-between gap-4 p-4">
          {dataMode === 'demo' ? (
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedFieldId}
                onChange={(e) => setSelectedFieldId(e.target.value)}
                className="ks-input w-auto text-sm"
              >
                {DEMO_FIELDS.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} — {f.crop_name}</option>
                ))}
              </select>
              <button type="button" onClick={handleSimulateReading} className="ks-btn-secondary py-2 text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> {t.monitor.simulateReading}
              </button>
            </div>
          ) : devices.length === 0 ? (
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              No supported sensor devices are linked to this account yet. Register an ESP8266 or ESP32 to view live readings.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="ks-input w-auto text-sm"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.device_label} ({d.device_uid}) — {d.assigned_field}
                  </option>
                ))}
              </select>
              {activeDevice && (
                <span>
                  Status: <strong>{activeDevice.status}</strong> • Last Communication:{' '}
                  {activeDevice.last_seen_at ? new Date(activeDevice.last_seen_at).toLocaleString() : 'Never'}
                </span>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRange('24h')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                range === '24h' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-200'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              onClick={() => setRange('6d')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                range === '6d' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-200'
              }`}
            >
              6-Day History
            </button>
          </div>
        </div>

        {/* Live Cards (4 sensors: Soil Moisture, Temperature, Humidity, Light Intensity) */}
        {latest ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="ks-card p-5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  <span>Soil Moisture</span>
                  <Droplets className="h-5 w-5 text-sky-600" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {latest.soil_moisture_pct}%
                </p>
              </div>
              <div className="ks-card p-5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  <span>Temperature</span>
                  <Thermometer className="h-5 w-5 text-orange-500" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {latest.temperature_c}°C
                </p>
              </div>
              <div className="ks-card p-5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  <span>Humidity</span>
                  <Wind className="h-5 w-5 text-teal-600" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {latest.humidity_pct}%
                </p>
              </div>
              <div className="ks-card p-5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  <span>Light Intensity (LDR)</span>
                  <Sun className="h-5 w-5 text-amber-500" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {latest.light_pct !== null && latest.light_pct !== undefined ? `${latest.light_pct}%` : 'N/A'}
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="ks-card p-5">
                <SensorTimeSeriesChart
                  readings={displayedReadings}
                  metric="soil_moisture_pct"
                  label="Soil Moisture (%)"
                  unit="%"
                  strokeColor="#0284c7"
                  optimalRange={[40, 65]}
                />
              </div>
              <div className="ks-card p-5">
                <SensorTimeSeriesChart
                  readings={displayedReadings}
                  metric="temperature_c"
                  label="Ambient Temperature (°C)"
                  unit="°C"
                  strokeColor="#ea580c"
                  optimalRange={[15, 28]}
                />
              </div>
              <div className="ks-card p-5">
                <SensorTimeSeriesChart
                  readings={displayedReadings}
                  metric="humidity_pct"
                  label="Relative Humidity (%)"
                  unit="%"
                  strokeColor="#0d9488"
                  optimalRange={[45, 75]}
                />
              </div>
              <div className="ks-card p-5">
                <SensorTimeSeriesChart
                  readings={displayedReadings}
                  metric="light_pct"
                  label="Light Intensity (%)"
                  unit="%"
                  strokeColor="#d97706"
                  optimalRange={[35, 85]}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">No live sensor readings yet.</p>
            <p className="mt-1 text-xs text-sky-800 dark:text-sky-200">Register a supported ESP8266 or ESP32 device and connect it to the sensor data endpoint to display measured readings here.</p>
          </div>
        )}

        {/* SECTION C: 6-DAY AI FIELD ANALYSIS */}
        <section className="ks-card space-y-4 border-brand-300 p-6 dark:border-emerald-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot className="h-6 w-6 text-brand-700 dark:text-brand-400" />
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Kisaan AI — 6-Day Field Sensor Analysis
                </h3>
                <p className="text-xs text-slate-500">
                  Distinguishes measured readings from general recommendations ({dataMode === 'demo' ? 'Using Sample Readings' : 'Using Real Sensor Readings'}).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select value={aiCrop} onChange={(e) => setAiCrop(e.target.value)} className="ks-input w-auto py-2 text-xs">
                <option value="Wheat">Wheat</option>
                <option value="Paddy">Paddy (Rice)</option>
                <option value="Mustard">Mustard</option>
                <option value="Cotton">Cotton</option>
                <option value="Tomato">Tomato / Vegetables</option>
              </select>
              <button
                type="button"
                disabled={aiLoading || displayedReadings.length === 0}
                onClick={handleRunSixDayAI}
                className="ks-btn-primary py-2 text-xs"
              >
                <Activity className="h-4 w-4" />
                <span>{aiLoading ? 'Analysing...' : 'Analyse Latest 6 Days'}</span>
              </button>
            </div>
          </div>

          {aiReport && (
            <div className="space-y-3 rounded-xl bg-stone-50 p-4 text-sm whitespace-pre-line dark:bg-[#0e1611]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-brand-700 dark:text-brand-400">
                  Analysis Mode: {aiReport.mode}
                </span>
                <SpeakButton text={aiReport.analysis} />
              </div>
              <p className="text-slate-800 dark:text-slate-200">{aiReport.analysis}</p>
            </div>
          )}
        </section>

        {/* Hardware Pipeline Reference */}
        <div className="ks-card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              ESP8266 / ESP32 → Wi-Fi → Backend → Supabase → Kisaan AI Pipeline
            </h3>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] text-emerald-300">
{`POST /api/sensor-ingest
Headers: { "Content-Type": "application/json", "x-device-token": "<YOUR_DEVICE_TOKEN>" }
Body:    { "deviceId": "ESP32-FIELD-01", "soilMoisture": 48.5, "temperature": 24.2, "humidity": 61.0, "lightIntensity": 72.0 }`}
          </pre>
        </div>
      </section>
    </div>
  );
}
