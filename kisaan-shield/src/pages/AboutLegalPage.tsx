import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function AboutLegalPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="ks-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-brand-700 dark:text-brand-400" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.footer.about}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.brand.tagline}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">
          KISAAN SHIELD is an integrated agricultural assistance ecosystem connecting farmers with local communities, verified government & crop knowledge, direct market access via KISAAN BAZAAR, IoT field monitoring, and multilingual AI support.
        </p>
        <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Developed by Xtremerpie
        </p>
      </div>

      <section id="privacy" className="ks-card p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.footer.privacy}</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          <li>Individual farmers&apos; private contact details and individual farm land measurements are protected by PostgreSQL Row Level Security (RLS) and are never publicly exposed.</li>
          <li>Regional crop trend rankings display only aggregated, anonymized community statistics.</li>
          <li>Browser localStorage is used solely for UI preferences such as theme (light/dark) and language selection.</li>
        </ul>
      </section>

      <section id="terms" className="ks-card p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.footer.terms}</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          <li>Marketplace orders and payments are handled separately on KISAAN BAZAAR according to its active integration mode (Sandbox vs Live).</li>
          <li>When physical IoT hardware is not connected, Field Monitor clearly labels simulated telemetry as sample data and never mixes it with real readings.</li>
          <li>Kisaan AI provides general agricultural guidance. Consult a qualified agricultural expert or Krishi Vigyan Kendra (KVK) before applying chemical treatments.</li>
        </ul>
      </section>

      <section id="contact" className="ks-card p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.footer.contact}</h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          For official Indian farmer helpline support, dial the Government of India Kisan Call Centre toll-free at{' '}
          <strong className="text-brand-700 dark:text-brand-400">1800-180-1551</strong>.
        </p>
      </section>
    </div>
  );
}
