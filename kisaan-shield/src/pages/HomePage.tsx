import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Mic, ShoppingBasket, Users, Compass, Activity } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function HomePage() {
  const { t } = useLanguage();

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
    <div className="space-y-8">
      <section className="ks-card overflow-hidden border-brand-200 bg-gradient-to-br from-brand-50 via-white to-earth-100 p-6 dark:border-emerald-900 dark:from-[#12261a] dark:via-[#131d17] dark:to-[#18221b] sm:p-9">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
              <Bot className="h-4 w-4" /> {t.ai.title}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {t.home.heroTitle}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
              {t.ai.subtitle}
            </p>
          </div>
          <Link to="/kisaan-ai" className="ks-btn-primary shrink-0">
            <Mic className="h-5 w-5" />
            <span>{t.home.heroVoicePrompt}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section aria-label={t.home.featuresHeading}>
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
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{card.title}</h2>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{card.desc}</p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-400">
                <span>{card.action}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
