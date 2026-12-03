import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CloudSun,
  Droplets,
  ExternalLink,
  Landmark,
  ShieldAlert,
  Sprout,
} from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { useLanguage } from '../contexts/LanguageContext';
import { VERIFIED_GOV_SERVICES } from '../data/govServicesData';

export function AgriculturalHelperPage() {
  const { t } = useLanguage();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {t.home.cardHelperTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t.home.cardHelperDesc}
          </p>
        </div>
        <SpeakButton text={`${t.home.cardHelperTitle}. ${t.home.cardHelperDesc}`} />
      </div>

      {/* 4 Practical Helper Pillars */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/crop-knowledge" className="ks-card flex flex-col justify-between p-5 hover:border-brand-600">
          <div className="space-y-2">
            <BookOpen className="h-7 w-7 text-brand-700 dark:text-brand-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Crop Knowledge</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Sowing windows, harvesting, soil pH, irrigation, NPK fertilizer & pest safety guides.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-400">
            Open Crop Guides <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link to="/gov-services" className="ks-card flex flex-col justify-between p-5 hover:border-brand-600">
          <div className="space-y-2">
            <Landmark className="h-7 w-7 text-amber-600 dark:text-amber-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Government Portals</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Verified official links for PM-KISAN, PMFBY, e-NAM, Soil Health Card & mKisan.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-400">
            View All Portals <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link to="/field-monitor" className="ks-card flex flex-col justify-between p-5 hover:border-brand-600">
          <div className="space-y-2">
            <CloudSun className="h-7 w-7 text-sky-600 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Weather Resources</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Live Indian district weather, rain probability, humidity & 5-day Open-Meteo forecast.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-400">
            Check Local Weather <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link to="/kisaan-ai" className="ks-card flex flex-col justify-between p-5 hover:border-brand-600">
          <div className="space-y-2">
            <Bot className="h-7 w-7 text-violet-600 dark:text-violet-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Kisaan AI Voice & Text</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Ask crop, fertilizer, irrigation, disease, or scheme questions in Punjabi, Hindi, or English.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-400">
            Ask Kisaan AI <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Quick Guidance Summary: Soil, Irrigation, Fertilizers, Pests */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="ks-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Droplets className="h-5 w-5 text-sky-600" />
            <span>Irrigation & Fertilizer Guidance</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Always match Urea and DAP doses to a laboratory Soil Health Card rather than fixed guesswork, and prioritize critical growth stages like Crown Root Initiation in wheat or flowering in mustard.
          </p>
        </div>
        <div className="ks-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <span>Safe Pest & Disease Support</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Confirm pest or rust symptoms with your nearest Krishi Vigyan Kendra (KVK) or call Kisan Call Centre (<strong>1800-180-1551</strong>) before selecting chemical sprays.
          </p>
        </div>
      </section>

      {/* Verified Official External Services */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Verified Official Agricultural Portals (External Links)
          </h2>
          <Link to="/gov-services" className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400">
            Search Full Directory →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {VERIFIED_GOV_SERVICES.map((svc) => (
            <div key={svc.id} className="ks-card flex flex-col justify-between gap-3 p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-400">
                    <Sprout className="h-3.5 w-3.5" /> {svc.category}
                  </span>
                  {svc.last_verified && (
                    <span className="text-[11px] text-slate-500">Last checked: {svc.last_verified}</span>
                  )}
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{svc.name}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{svc.description}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Official Source: {svc.official_url}
                </p>
              </div>
              <a
                href={svc.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn-primary w-fit py-2 text-xs"
              >
                <span>Open Service</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
