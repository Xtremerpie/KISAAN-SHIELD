import {
  ArrowDownToLine,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Github,
  Globe2,
  Layers3,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';

const MAIN_URL = 'https://kisaan-shield.vercel.app/';
const BAZAAR_URL =
  (import.meta.env.VITE_KISAAN_BAZAAR_URL as string | undefined)?.trim() ||
  'https://kisaan-shield-hulj.vercel.app/';
const ARCHITECTURE_URL = 'https://kisaan-shield.vercel.app/architecture';
const REPOSITORY_URL = 'https://github.com/Xtremerpie/KISAAN-SHIELD';
const EXHIBITION_URL = 'https://kisaan-shield.vercel.app/exhibition';

type AccessItem = {
  title: string;
  description: string;
  url: string;
  label: string;
  icon: typeof Globe2;
  featured?: boolean;
};

const accessItems: AccessItem[] = [
  {
    title: 'KISAAN SHIELD',
    description: 'Open the main farmer platform and explore its tools.',
    url: MAIN_URL,
    label: 'Open main platform',
    icon: ShieldCheck,
    featured: true,
  },
  {
    title: 'KISAAN BAZAAR',
    description: 'Visit the connected marketplace for crop listings and discovery.',
    url: BAZAAR_URL,
    label: 'Open marketplace',
    icon: Globe2,
  },
  {
    title: 'System Architecture',
    description: 'See how the platform, data services, AI and field monitoring connect.',
    url: ARCHITECTURE_URL,
    label: 'View architecture',
    icon: Layers3,
  },
  {
    title: 'GitHub Repository',
    description: 'Review the source code, setup instructions and project documentation.',
    url: REPOSITORY_URL,
    label: 'View source code',
    icon: Github,
  },
];

function makeQrUrl(value: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&format=png&data=${encodeURIComponent(value)}`;
}

function QrCard({ item }: { item: AccessItem }) {
  const Icon = item.icon;
  return (
    <article className={`ks-card flex flex-col p-5 sm:p-6 ${item.featured ? 'border-brand-300 ring-1 ring-brand-200 dark:border-brand-700 dark:ring-brand-900' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-950/70 dark:text-brand-300">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
          <p className="mt-1 min-h-10 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
        </div>
      </div>
      <div className="mx-auto my-5 w-full max-w-[220px] rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-700">
        <img
          src={makeQrUrl(item.url)}
          alt={`QR code to open ${item.title}`}
          width="420"
          height="420"
          loading="lazy"
          className="block aspect-square w-full"
        />
      </div>
      <p className="break-all text-center text-[11px] text-slate-500">{item.url}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <a href={item.url} target="_blank" rel="noreferrer" className="ks-btn-primary min-h-11 px-4 py-2 text-sm">
          {item.label} <ArrowUpRight className="h-4 w-4" />
        </a>
        <a href={makeQrUrl(item.url)} target="_blank" rel="noreferrer" className="ks-btn-secondary min-h-11 px-3 py-2 text-sm" aria-label={`Open QR image for ${item.title}`}>
          <ArrowDownToLine className="h-4 w-4" /> QR image
        </a>
      </div>
    </article>
  );
}

export function ExhibitionPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 print:max-w-none print:space-y-5">
      <section className="ks-card overflow-hidden border-brand-200 bg-gradient-to-br from-brand-50 via-white to-emerald-50 p-6 dark:border-emerald-900 dark:from-[#12261a] dark:via-[#131d17] dark:to-[#18221b] sm:p-9 print:border-0 print:bg-white print:p-0 print:shadow-none">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-800 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-200 print:border-slate-300 print:bg-white">
              <QrCode className="h-4 w-4" /> Exhibition access hub
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl print:text-black">
              Explore KISAAN SHIELD
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700 dark:text-slate-300 print:text-slate-700">
              One scan connects you to our farmer-focused digital agriculture ecosystem — platform,
              marketplace, technical architecture and open-source project.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span className="rounded-full bg-white px-3 py-1.5 dark:bg-[#1b2b21] print:border print:border-slate-300">Punjabi • हिन्दी • English</span>
              <span className="rounded-full bg-white px-3 py-1.5 dark:bg-[#1b2b21] print:border print:border-slate-300">Mobile friendly</span>
              <span className="rounded-full bg-white px-3 py-1.5 dark:bg-[#1b2b21] print:border print:border-slate-300">Live web demonstration</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className="ks-btn-primary">
              <Printer className="h-4 w-4" /> Print QR access sheet
            </button>
            <a href={MAIN_URL} target="_blank" rel="noreferrer" className="ks-btn-secondary">
              Open live platform <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Scan to explore</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Open your phone camera and point it at any QR code.</p>
          </div>
          <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 sm:inline-flex print:hidden">
            <Smartphone className="h-4 w-4" /> No app installation required
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {accessItems.map((item) => <QrCard key={item.title} item={item} />)}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">A farmer-first digital ecosystem</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">A quick visual introduction for visitors and judges.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="ks-card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80" alt="Green agricultural fields" loading="lazy" className="h-40 w-full object-cover" />
            <div className="p-4"><h3 className="font-bold text-slate-900 dark:text-white">Understand the field</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Crop knowledge, weather context and field-monitoring concepts in one place.</p></div>
          </article>
          <article className="ks-card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80" alt="Farmer working in a crop field" loading="lazy" className="h-40 w-full object-cover" />
            <div className="p-4"><h3 className="font-bold text-slate-900 dark:text-white">Support better decisions</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Multilingual guidance, mandi information and government-service discovery.</p></div>
          </article>
          <article className="ks-card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80" alt="Agricultural landscape and farming activity" loading="lazy" className="h-40 w-full object-cover" />
            <div className="p-4"><h3 className="font-bold text-slate-900 dark:text-white">Connect the ecosystem</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">A digital marketplace concept and a pathway to future sensor integration.</p></div>
          </article>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">Illustrative photos are used for presentation; they are not photographs of deployed project hardware or live field installations.</p>
      </section>

      <section className="grid gap-5 md:grid-cols-[1.2fr_0.8fr] print:grid-cols-2">
        <div className="ks-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Suggested demonstration flow</h2>
          </div>
          <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            {[
              ['01', 'Start at KISAAN SHIELD', 'Introduce the farmer dashboard and language options.'],
              ['02', 'Explore farmer services', 'Show crop knowledge, mandi community, Kisaan AI and field monitoring.'],
              ['03', 'Open KISAAN BAZAAR', 'Demonstrate the connected marketplace and crop listing journey.'],
              ['04', 'Explain the technology', 'Use the architecture page to describe data flow and hardware integration.'],
            ].map(([number, title, detail]) => (
              <li key={number} className="flex gap-3">
                <span className="flex h-7 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-800 dark:bg-brand-950 dark:text-brand-300">{number}</span>
                <span><strong className="block text-slate-900 dark:text-white">{title}</strong><span>{detail}</span></span>
              </li>
            ))}
          </ol>
        </div>
        <div className="ks-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Wifi className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Before the demo</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            {[
              'Connect the demonstration phone or laptop to the internet.',
              'Open each QR destination once before visitors arrive.',
              'Use clearly labelled demo data wherever hardware is not connected.',
              'Never share passwords, API keys or private access tokens on the display.',
            ].map((line) => (
              <li key={line} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" /><span>{line}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-stone-200 pt-5 text-center text-xs text-slate-500 dark:border-emerald-950 print:pt-3">
        <p className="font-bold tracking-wide text-slate-700 dark:text-slate-300">KISAAN SHIELD</p>
        <p className="mt-1">Connecting Farmers. Empowering Agriculture.</p>
        <p className="mt-1">Project source: github.com/Xtremerpie/KISAAN-SHIELD</p>
        <p className="mt-3 print:hidden">Exhibition access page: {EXHIBITION_URL}</p>
      </footer>

      <style>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          body { background: #fff !important; color: #111827 !important; }
          header, nav, body > #root footer, button, .print\\:hidden { display: none !important; }
          main { max-width: none !important; padding: 0 !important; }
          article, section, .ks-card { break-inside: avoid; box-shadow: none !important; }
          img { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
}
