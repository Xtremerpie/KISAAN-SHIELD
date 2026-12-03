import { Link } from 'react-router-dom';
import {
  Activity,
  Bot,
  Compass,
  Cpu,
  Database,
  ShoppingBasket,
  Users,
  Wifi,
} from 'lucide-react';

export function ArchitecturePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          KISAAN SHIELD — Exhibition System Architecture
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          End-to-end view of how farmers, community intelligence, KISAAN BAZAAR, IoT field sensors, and Kisaan AI work together.
        </p>
      </div>

      {/* Unified Ecosystem Diagram */}
      <div className="ks-card space-y-6 p-6">
        <div className="mx-auto max-w-xs rounded-2xl bg-brand-700 p-4 text-center text-white shadow-sm">
          <p className="text-xs font-bold uppercase opacity-80">Primary User</p>
          <p className="text-lg font-extrabold">Indian Farmer</p>
        </div>

        <div className="text-center text-sm font-bold text-brand-700 dark:text-brand-400">↓</div>

        <div className="mx-auto max-w-md rounded-2xl border-2 border-brand-600 bg-brand-50 p-4 text-center dark:bg-brand-950/60">
          <p className="text-lg font-extrabold text-slate-900 dark:text-white">KISAAN SHIELD Platform</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">Punjabi • Hindi • English | Voice & Mobile-First</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/mandi-connect" className="ks-card p-4 text-center hover:border-brand-600">
            <Users className="mx-auto h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            <p className="mt-2 font-bold">1. Mandi Community</p>
            <p className="mt-1 text-xs text-slate-500">District chat, crop survey & AGMARKNET trends</p>
          </Link>
          <Link to="/farm2fork" className="ks-card p-4 text-center hover:border-brand-600">
            <ShoppingBasket className="mx-auto h-6 w-6 text-amber-600 dark:text-amber-400" />
            <p className="mt-2 font-bold">2. KISAAN BAZAAR</p>
            <p className="mt-1 text-xs text-slate-500">Separate Next.js marketplace for direct sales</p>
          </Link>
          <Link to="/agricultural-helper" className="ks-card p-4 text-center hover:border-brand-600">
            <Compass className="mx-auto h-6 w-6 text-sky-600 dark:text-sky-400" />
            <p className="mt-2 font-bold">3. Agricultural Helper</p>
            <p className="mt-1 text-xs text-slate-500">Gov portals, crop guides, weather & Kisaan AI</p>
          </Link>
          <Link to="/field-monitor" className="ks-card p-4 text-center hover:border-brand-600">
            <Activity className="mx-auto h-6 w-6 text-teal-600 dark:text-teal-400" />
            <p className="mt-2 font-bold">4. Field Monitoring</p>
            <p className="mt-1 text-xs text-slate-500">Real IoT sensors + 6-day AI insights</p>
          </Link>
        </div>

        {/* Real IoT Sensor Data Chain */}
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5 dark:border-emerald-950 dark:bg-[#0e1611]">
          <h2 className="mb-4 text-center text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            Live IoT & AI Analysis Pipeline
          </h2>
          <div className="grid gap-3 text-center text-xs font-bold sm:grid-cols-6">
            {[
              { icon: Cpu, label: 'Soil, DHT11/22 & LDR Sensors' },
              { icon: Cpu, label: 'ESP8266 / ESP32' },
              { icon: Wifi, label: 'Wi-Fi HTTPS POST' },
              { icon: Database, label: 'Backend API + Supabase' },
              { icon: Activity, label: 'Live Field Dashboard' },
              { icon: Bot, label: '6-Day Kisaan AI Analysis' },
            ].map((node) => (
              <div key={node.label} className="ks-card flex flex-col items-center justify-center gap-1.5 p-3">
                <node.icon className="h-5 w-5 text-brand-700 dark:text-brand-400" />
                <span>{node.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
