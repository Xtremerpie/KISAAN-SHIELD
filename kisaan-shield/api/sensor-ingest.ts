// Vercel Serverless Function: /api/sensor-ingest
// Secure IoT Ingestion endpoint for ESP8266 NodeMCU / ESP32 Wi-Fi sensors.
// Authenticates device token, rate-limits, validates sensor bounds, and stores in Supabase.

declare const process: { env: Record<string, string | undefined> };

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: {
    deviceId?: string;
    soilMoisture?: number;
    temperature?: number;
    humidity?: number;
    lightIntensity?: number;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const RATE_WINDOW_MS = 60_000;
const MAX_READINGS_PER_MIN = 20;
const deviceRateLog = new Map<string, number[]>();

function isRateAllowed(key: string): boolean {
  const now = Date.now();
  const list = (deviceRateLog.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= MAX_READINGS_PER_MIN) {
    deviceRateLog.set(key, list);
    return false;
  }
  list.push(now);
  deviceRateLog.set(key, list);
  return true;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const tokenHeader = req.headers['x-device-token'];
  const authHeader = req.headers['authorization'];
  const rawToken = (Array.isArray(tokenHeader) ? tokenHeader[0] : tokenHeader) ||
    (typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '');

  const deviceId = req.body?.deviceId?.trim();
  if (!deviceId || !rawToken) {
    return res.status(401).json({ error: 'Device ID and x-device-token authentication are required.' });
  }

  if (!isRateAllowed(deviceId)) {
    return res.status(429).json({ error: 'Rate limit exceeded for this sensor device.' });
  }

  // Validate physical sensor ranges to reject malformed/noisy payloads
  const soilMoisture = Number(req.body?.soilMoisture);
  const temperature = Number(req.body?.temperature);
  const humidity = Number(req.body?.humidity);
  const lightIntensity =
    req.body?.lightIntensity !== undefined ? Number(req.body.lightIntensity) : null;

  if (
    !Number.isFinite(soilMoisture) || soilMoisture < 0 || soilMoisture > 100 ||
    !Number.isFinite(temperature) || temperature < -10 || temperature > 65 ||
    !Number.isFinite(humidity) || humidity < 0 || humidity > 100 ||
    (lightIntensity !== null && (!Number.isFinite(lightIntensity) || lightIntensity < 0 || lightIntensity > 100))
  ) {
    return res.status(400).json({
      error: 'Invalid sensor reading bounds (soil/humidity/light: 0–100%, temperature: -10–65°C).',
    });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const globalIngestSecret = process.env.FIELD_SENSOR_INGEST_SECRET;

  if (!supabaseUrl || !serviceKey || supabaseUrl.includes('your-project-id')) {
    return res.status(503).json({
      error: 'Supabase server credentials (VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) are required to store live IoT readings.',
    });
  }

  // Verify either per-device secret hash in Supabase or server FIELD_SENSOR_INGEST_SECRET
  const deviceRes = await fetch(
    `${supabaseUrl}/rest/v1/sensor_devices?device_uid=eq.${encodeURIComponent(deviceId)}&select=id,field_id,device_secret_hash`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    }
  );

  if (!deviceRes.ok) {
    return res.status(502).json({ error: 'Unable to verify sensor device registration.' });
  }

  const devices = (await deviceRes.json()) as Array<{
    id: string;
    field_id: string;
    device_secret_hash?: string | null;
  }>;
  const device = devices[0];
  if (!device) {
    return res.status(404).json({ error: `Device "${deviceId}" is not registered.` });
  }

  const tokenHash = await sha256Hex(rawToken);
  const matchesDeviceSecret = Boolean(device.device_secret_hash && device.device_secret_hash === tokenHash);
  const matchesGlobalSecret = Boolean(globalIngestSecret && rawToken === globalIngestSecret);

  if (!matchesDeviceSecret && !matchesGlobalSecret) {
    return res.status(403).json({ error: 'Invalid device authentication token.' });
  }

  const insertRes = await fetch(`${supabaseUrl}/rest/v1/sensor_readings`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      field_id: device.field_id,
      device_id: device.id,
      device_uid: deviceId,
      soil_moisture_pct: soilMoisture,
      temperature_c: temperature,
      humidity_pct: humidity,
      light_pct: lightIntensity,
      is_demo: false,
      recorded_at: new Date().toISOString(),
    }),
  });

  if (!insertRes.ok) {
    return res.status(500).json({ error: 'Failed to store sensor reading.' });
  }

  // Update device heartbeat timestamp & online status
  await fetch(`${supabaseUrl}/rest/v1/sensor_devices?id=eq.${device.id}`, {
    method: 'PATCH',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: 'online',
      last_seen_at: new Date().toISOString(),
    }),
  });

  return res.status(201).json({
    ok: true,
    deviceId,
    recordedAt: new Date().toISOString(),
  });
}
