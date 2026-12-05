// Vercel Serverless Function: /api/field-analysis
// Analyses the latest 6 days of field sensor readings for a selected crop & field.
// Strictly distinguishes measured readings from agricultural recommendations.

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  body?: {
    crop?: string;
    fieldName?: string;
    periodDays?: number;
    isDemoMode?: boolean;
    language?: 'en' | 'hi' | 'pa';
    readings?: Array<{
      temperature_c: number;
      soil_moisture_pct: number;
      humidity_pct: number;
      light_pct?: number | null;
      recorded_at: string;
    }>;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const readings = Array.isArray(req.body?.readings) ? req.body!.readings : [];
  if (readings.length === 0) {
    return res.status(400).json({ error: 'No sensor readings available for analysis.' });
  }

  const crop = req.body?.crop || 'Crop';
  const fieldName = req.body?.fieldName || 'Selected Field';
  const periodDays = req.body?.periodDays || 6;
  const isDemoMode = Boolean(req.body?.isDemoMode);
  const language = req.body?.language || 'en';

  const avg = (arr: number[]) =>
    Number((arr.reduce((s, v) => s + v, 0) / Math.max(1, arr.length)).toFixed(1));

  const moistArr = readings.map((r) => r.soil_moisture_pct);
  const tempArr = readings.map((r) => r.temperature_c);
  const humArr = readings.map((r) => r.humidity_pct);
  const lightArr = readings.map((r) => r.light_pct).filter((v): v is number => typeof v === 'number');

  const stats = {
    count: readings.length,
    moistureMin: Math.min(...moistArr),
    moistureMax: Math.max(...moistArr),
    moistureAvg: avg(moistArr),
    tempMin: Math.min(...tempArr),
    tempMax: Math.max(...tempArr),
    tempAvg: avg(tempArr),
    humidityAvg: avg(humArr),
    lightAvg: lightArr.length > 0 ? avg(lightArr) : null,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      mode: 'statistical-fallback',
      stats,
      analysis: [
        `Field Condition Summary (${isDemoMode ? 'SAMPLE SENSOR READINGS' : 'LIVE SENSOR DATA'}): Over ${periodDays} days (${stats.count} readings) on ${fieldName} (${crop}), measured soil moisture averaged ${stats.moistureAvg}% (range ${stats.moistureMin}%–${stats.moistureMax}%).`,
        `Irrigation Observations: Moisture readings alone do not guarantee exact irrigation volume—soil texture, crop root depth, and upcoming rain forecast should also be checked before irrigating.`,
        `Environmental Condition Summary: Ambient temperature ranged from ${stats.tempMin}°C to ${stats.tempMax}°C (avg ${stats.tempAvg}°C) with average relative humidity of ${stats.humidityAvg}%${stats.lightAvg !== null ? ` and average light intensity of ${stats.lightAvg}%` : ''}.`,
        `Unusual Readings: ${stats.moistureMin < 30 ? 'Periods below 30% soil moisture detected.' : stats.moistureMax > 78 ? 'Periods above 78% soil moisture detected.' : 'No extreme sensor spikes detected in this window.'}`,
        `Suggested Next Steps: Inspect root-zone moisture manually in the field and AI-assisted interpretation is temporarily unavailable; this summary is based on the readings shown.`,
      ].join('\n\n'),
    });
  }

  const langPrompt =
    language === 'pa'
      ? 'Respond in simple, friendly Punjabi (Gurmukhi).'
      : language === 'hi'
        ? 'Respond in simple, friendly Hindi (Devanagari).'
        : 'Respond in clear, simple English for Indian farmers.';

  const prompt = `You are Kisaan AI analysing ${periodDays}-day IoT field sensor telemetry.
${langPrompt}
Data Type: ${isDemoMode ? 'SAMPLE / SIMULATED READINGS (state clearly these are sample readings)' : 'REAL CONNECTED SENSOR READINGS'}
Crop: ${crop} | Field: ${fieldName}
Measured Summary (${stats.count} readings):
- Soil Moisture: avg ${stats.moistureAvg}%, min ${stats.moistureMin}%, max ${stats.moistureMax}%
- Temperature: avg ${stats.tempAvg}°C, min ${stats.tempMin}°C, max ${stats.tempMax}°C
- Humidity: avg ${stats.humidityAvg}%
${stats.lightAvg !== null ? `- Light Intensity: avg ${stats.lightAvg}%` : ''}

RULES:
1. Clearly separate measured readings from recommendations.
2. Explicitly state that soil moisture % alone does not guarantee irrigation needs (soil type, weather, and crop stage matter).
3. Do NOT claim scientifically validated crop disease diagnosis from sensor readings alone.
4. Structure the reply clearly with:
   - Field Condition Summary
   - Irrigation Observations
   - Environmental Condition Summary
   - Unusual Readings
   - Suggested Next Steps`;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
        }),
      }
    );

    if (geminiRes.ok) {
      const data = (await geminiRes.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) {
        return res.status(200).json({ mode: 'gemini', stats, analysis: text });
      }
    }
  } catch {
    // Fall through to honest statistical summary
  }

  return res.status(200).json({
    mode: 'statistical-fallback',
    stats,
    analysis: `AI-assisted interpretation is temporarily unavailable. A basic summary from the measured readings is shown. Measured ${periodDays}-day averages for ${fieldName} (${crop}): Soil Moisture ${stats.moistureAvg}%, Temperature ${stats.tempAvg}°C, Humidity ${stats.humidityAvg}%.`,
  });
}
