-- ============================================================================
-- KISAAN SHIELD — Real IoT Device Registration & Telemetry Migration (ESP8266/ESP32)
-- Safe additive migration preserving existing tables and data.
-- ============================================================================

ALTER TABLE public.sensor_devices ADD COLUMN IF NOT EXISTS device_uid TEXT;
ALTER TABLE public.sensor_devices ADD COLUMN IF NOT EXISTS farmer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.sensor_devices ADD COLUMN IF NOT EXISTS assigned_field TEXT;
ALTER TABLE public.sensor_devices ADD COLUMN IF NOT EXISTS device_secret_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_sensor_devices_uid
  ON public.sensor_devices (device_uid) WHERE device_uid IS NOT NULL;

ALTER TABLE public.sensor_readings ADD COLUMN IF NOT EXISTS light_pct NUMERIC(5, 2);
ALTER TABLE public.sensor_readings ADD COLUMN IF NOT EXISTS device_uid TEXT;

-- Policies for authenticated farmers registering & managing their own fields/devices
DROP POLICY IF EXISTS "Owners manage own devices" ON public.sensor_devices;
CREATE POLICY "Owners manage own devices"
  ON public.sensor_devices FOR ALL
  USING (auth.uid() = farmer_id)
  WITH CHECK (auth.uid() = farmer_id);

DROP POLICY IF EXISTS "Owners update own fields" ON public.fields;
CREATE POLICY "Owners update own fields"
  ON public.fields FOR UPDATE
  USING (auth.uid() = owner_id);

-- Enable Realtime on sensor_readings for live dashboard updates
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sensor_readings;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
