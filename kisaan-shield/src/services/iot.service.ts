import type { RegisteredSensorDevice, SensorReading } from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function fetchUserDevices(farmerId: string): Promise<RegisteredSensorDevice[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('sensor_devices')
    .select('*')
    .eq('farmer_id', farmerId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as RegisteredSensorDevice[];
}

export async function registerIoTDevice(payload: {
  farmerId: string;
  deviceUid: string;
  deviceName: string;
  fieldName: string;
  cropName: string;
  hardwareType: 'ESP8266 NodeMCU' | 'ESP32';
}): Promise<{ device: RegisteredSensorDevice; plainToken: string }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase must be configured to register real IoT devices.');
  }

  const plainToken = `ks_dev_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const secretHash = await sha256Hex(plainToken);

  const { data: fieldRow, error: fieldErr } = await supabase
    .from('fields')
    .insert({
      owner_id: payload.farmerId,
      name: payload.fieldName,
      crop_name: payload.cropName,
      location_label: payload.fieldName,
      is_demo: false,
    })
    .select('id')
    .single();

  if (fieldErr || !fieldRow) throw fieldErr ?? new Error('Unable to create field record.');

  const { data: deviceRow, error: devErr } = await supabase
    .from('sensor_devices')
    .insert({
      field_id: fieldRow.id,
      farmer_id: payload.farmerId,
      device_uid: payload.deviceUid,
      device_label: payload.deviceName,
      assigned_field: payload.fieldName,
      hardware_type: payload.hardwareType,
      status: 'offline',
      device_secret_hash: secretHash,
    })
    .select('*')
    .single();

  if (devErr || !deviceRow) throw devErr ?? new Error('Unable to register device.');
  return { device: deviceRow as RegisteredSensorDevice, plainToken };
}

export async function fetchRealReadingsForField(
  fieldId: string,
  days = 6
): Promise<SensorReading[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('sensor_readings')
    .select('*')
    .eq('field_id', fieldId)
    .eq('is_demo', false)
    .gte('recorded_at', sinceIso)
    .order('recorded_at', { ascending: true });

  if (error || !data) return [];
  return data as SensorReading[];
}

export async function runFieldSixDayAnalysis(payload: {
  crop: string;
  fieldName: string;
  periodDays: number;
  isDemoMode: boolean;
  language: 'en' | 'hi' | 'pa';
  readings: SensorReading[];
}): Promise<{ mode: string; analysis: string }> {
  try {
    const res = await fetch('/api/field-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify(payload),
    });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return (await res.json()) as { mode: string; analysis: string };
    }
  } catch {
    // Fall back to honest local statistical summary in static vite dev mode
  }

  const moistArr = payload.readings.map((r) => r.soil_moisture_pct);
  const tempArr = payload.readings.map((r) => r.temperature_c);
  const humArr = payload.readings.map((r) => r.humidity_pct);
  const avg = (arr: number[]) =>
    Number((arr.reduce((s, v) => s + v, 0) / Math.max(1, arr.length)).toFixed(1));

  return {
    mode: 'local-summary',
    analysis: [
      `Field Condition Summary (${payload.isDemoMode ? 'SAMPLE SENSOR READINGS' : 'REAL SENSOR DATA'}): Over ${payload.periodDays} days (${payload.readings.length} readings) for ${payload.fieldName} (${payload.crop}), soil moisture averaged ${avg(moistArr)}% (range ${Math.min(...moistArr)}%–${Math.max(...moistArr)}%).`,
      `Irrigation Observations: Soil moisture percentage alone does not guarantee irrigation needs — verify soil type, root depth, and weather forecast.`,
      `Environmental Summary: Temperature averaged ${avg(tempArr)}°C and humidity averaged ${avg(humArr)}%.`,
      `Suggested Next Steps: AI-assisted interpretation is temporarily unavailable; this summary is calculated from the readings shown.`,
    ].join('\n\n'),
  };
}
