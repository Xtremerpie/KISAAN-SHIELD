import type { DemoField, SensorReading } from '../lib/database.types';

export const DEMO_FIELDS: DemoField[] = [
  {
    id: 'demo-field-1',
    name: 'North Wheat Plot (Demo)',
    crop_name: 'Wheat (HD-3086)',
    location_label: 'Ludhiana Demo Field',
    area_acres: 4.5,
    device_label: 'ESP32-Node-01 (Simulated)',
    hardware_type: 'ESP32 + Capacitive Soil + DHT22 + LDR',
    is_demo: true,
  },
  {
    id: 'demo-field-2',
    name: 'Vegetable Polyhouse (Demo)',
    crop_name: 'Tomato & Capsicum',
    location_label: 'Karnal Demo Plot',
    area_acres: 1.2,
    device_label: 'ESP8266-NodeMCU-02 (Simulated)',
    hardware_type: 'ESP8266 NodeMCU + Soil Probe + DHT11 + LDR',
    is_demo: true,
  },
];

export function generateDemoReadings(fieldId: string, range: '24h' | '6d'): SensorReading[] {
  const count = range === '24h' ? 12 : 18;
  const stepMs = range === '24h' ? 2 * 3600 * 1000 : 8 * 3600 * 1000;
  const baseMoisture = fieldId === 'demo-field-2' ? 62 : 46;
  const baseTemp = fieldId === 'demo-field-2' ? 25 : 21;
  const baseHumidity = fieldId === 'demo-field-2' ? 68 : 56;
  const now = Date.now();

  return Array.from({ length: count }, (_, idx) => {
    const i = count - 1 - idx;
    const wave = Math.sin(idx * 0.8);
    const moistureDecay = idx * (range === '24h' ? 0.5 : 0.7);
    const moisture = Math.max(22, Math.min(82, Number((baseMoisture - moistureDecay + wave * 3.5).toFixed(1))));
    const temp = Number((baseTemp + Math.cos(idx * 0.7) * 4.2).toFixed(1));
    const humidity = Math.max(30, Math.min(90, Number((baseHumidity - Math.cos(idx * 0.7) * 8).toFixed(1))));
    const light = Math.max(5, Math.min(98, Number((55 + Math.sin(idx * 1.1) * 38).toFixed(1))));

    return {
      id: `${fieldId}-r-${idx}`,
      field_id: fieldId,
      temperature_c: temp,
      soil_moisture_pct: moisture,
      humidity_pct: humidity,
      light_pct: light,
      is_demo: true,
      recorded_at: new Date(now - i * stepMs).toISOString(),
    };
  });
}
