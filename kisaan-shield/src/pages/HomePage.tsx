import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Compass,
  Mic,
  QrCode,
  ShoppingBasket,
  Users,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const cards = [
    {
      title: t.home.cardMandiTitle,
      desc: t.home.cardMandiDesc,
      action: t.home.cardMandiAction,
      to: '/mandi-connect',
      icon: Users,
      accent: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
    },
    {
      title: t.home.cardBazaarTitle,
      desc: t.home.cardFarm2ForkDesc,
      action: t.home.cardBazaarAction,
      to: '/farm2fork',
      icon: ShoppingBasket,
      accent: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
    },
    {
      title: t.home.cardHelperTitle,
      desc: t.home.cardHelperDesc,
      action: t.home.cardHelperAction,
      to: '/agricultural-helper',
      icon: Compass,
      accent: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
    },
    {
      title: t.home.cardMonitorTitle,
      desc: t.home.cardMonitorDesc,
      action: t.home.cardMonitorAction,
      to: '/field-monitor',
      icon: Activity,
      accent: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Polished Farmer-Friendly Hero */}
      <section className="ks-card border-brand-200 bg-gradient-to-br from-brand-50 via-white to-earth-100 p-6 dark:border-emerald-900 dark:from-[#12261a] dark:via-[#131d17] dark:to-[#18221b] sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-4">
            <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
              {t.brand.name} — {t.brand.tagline}
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              {t.home.heroTitle}
            </h1>

            <p className="text-base text-slate-700 dark:text-slate-300 sm:text-lg">
              {t.brand.subtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/agricultural-helper" className="ks-btn-primary">
                <Compass className="h-5 w-5" />
                <span>{t.home.heroExploreServices}</span>
              </Link>
              <Link to="/farm2fork" className="ks-btn-secondary">
                <ShoppingBasket className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <span>{t.home.heroFarm2Fork}</span>
              </Link>
              <Link to="/kisaan-ai" className="ks-btn-secondary">
                <Bot className="h-5 w-5 text-brand-700 dark:text-brand-400" />
                <span>{t.home.heroExploreAI}</span>
              </Link>
              <Link to="/exhibition" className="ks-btn-secondary">
                <QrCode className="h-5 w-5 text-brand-700 dark:text-brand-400" />
                <span>Exhibition QR Hub</span>
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/kisaan-ai')}
            className="flex w-full shrink-0 items-center justify-center gap-3 rounded-2xl bg-brand-700 px-6 py-4 text-base font-bold text-white shadow-sm transition-colors hover:bg-brand-800 lg:w-auto"
          >
            <Mic className="h-6 w-6" />
            <span>{t.home.heroVoicePrompt}</span>
          </button>
        </div>
      </section>

      {/* Four Large Core Module Cards */}
      <section aria-label={t.home.featuresHeading} className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.home.featuresHeading}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.home.featuresSubheading}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="ks-card group flex min-h-[170px] flex-col justify-between p-6 transition-colors hover:border-brand-600 dark:hover:border-brand-500"
            >
              <div className="flex items-start gap-4">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${card.accent}`}>
                  <card.icon className="h-7 w-7" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.desc}
                  </p>
                </div>
              </div>

              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 group-hover:translate-x-0.5 dark:text-brand-400">
                <span>{card.action}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Simple How KISAAN SHIELD Works Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t.home.howItWorksHeading}
          </h2>
          <Link to="/architecture" className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400">
            View System Architecture →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {t.home.howSteps.map((step) => (
            <div key={step.title} className="ks-card space-y-2 p-6">
              <h3 className="text-lg font-bold text-brand-800 dark:text-brand-300">{step.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
