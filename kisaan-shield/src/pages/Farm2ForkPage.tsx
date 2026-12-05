import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MapPin,
  PlusCircle,
  Search,
  ShoppingBasket,
  Store,
  Users,
} from 'lucide-react';
import { DataSourceLabel, LastUpdated } from '../components/DataStatus';
import { useLanguage } from '../contexts/LanguageContext';
import { fetchPublicBazaarListings, type BazaarFeedResult } from '../services/bazaar.service';

export function Farm2ForkPage() {
  const { t } = useLanguage();
  const rawUrl = (import.meta.env.VITE_KISAAN_BAZAAR_URL as string | undefined)?.trim();
  const bazaarUrl = rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl.replace(/\/+$/, '') : null;

  const [feed, setFeed] = useState<BazaarFeedResult | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(true);

  useEffect(() => {
    fetchPublicBazaarListings().then((res) => {
      setFeed(res);
      setLoadingFeed(false);
    });
  }, []);

  return (
    <div className="space-y-8">
      {/* Header & Branding */}
      <section className="ks-card border-brand-200 bg-gradient-to-br from-brand-50 via-white to-earth-100 p-6 dark:border-emerald-900 dark:from-[#12261a] dark:via-[#131d17] dark:to-[#18221b] sm:p-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
            <Store className="h-3.5 w-3.5" />
            <span>KISAAN BAZAAR — By KISAAN SHIELD</span>
          </span>

          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            From Farmer to Buyer. Without the Unnecessary Middle.
          </h1>

          <p className="text-base text-slate-700 dark:text-slate-300">
            Farm2Fork is powered by our dedicated commercial marketplace website,{' '}
            <strong>KISAAN BAZAAR</strong> — built so Indian farmers can set their own prices, manage stock, and receive orders directly from buyers.
          </p>

          {bazaarUrl ? (
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={bazaarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn-primary"
              >
                <ShoppingBasket className="h-5 w-5" />
                <span>Visit KISAAN BAZAAR</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href={`${bazaarUrl}/sell`}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn-secondary"
              >
                <PlusCircle className="h-4 w-4 text-brand-700 dark:text-brand-400" />
                <span>Start Selling</span>
              </a>
              <a
                href={`${bazaarUrl}/explore`}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn-secondary"
              >
                <Search className="h-4 w-4 text-brand-700 dark:text-brand-400" />
                <span>Explore Products</span>
              </a>
            </div>
          ) : (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">KISAAN BAZAAR URL Not Configured</p>
                <p className="mt-1 text-xs">
                  Set <code>VITE_KISAAN_BAZAAR_URL</code> in your environment variables (for example{' '}
                  <code>http://localhost:3000</code> locally or your deployed KISAAN BAZAAR Vercel URL) to enable direct navigation.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* For Farmers & For Buyers */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="ks-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <PlusCircle className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <span>For Farmers (How Selling Works)</span>
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>Register as a farmer/seller and create crop listings with photos, variety, and grade.</li>
            <li>Control your own prices per kg, quintal, tonne, bag, or piece and update stock anytime.</li>
            <li>Receive orders directly, accept or prepare stock, and coordinate pickup or delivery.</li>
          </ul>
        </div>

        <div className="ks-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <span>For Buyers (How Purchasing Works)</span>
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>Search and filter crops by state, district, grade, pricing mode, and quantity available.</li>
            <li>Inspect seller verification status, harvest dates, and transparent price breakdowns.</li>
            <li>Place multi-seller orders split cleanly per farmer and track order progress.</li>
          </ul>
        </div>
      </section>

      {/* Marketplace Overview & Honest Payment Status */}
      <section className="ks-card space-y-3 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Marketplace Capabilities & Transparency
        </h2>
        <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {[
            'Farmers list products and control prices & quantities',
            'Buyers discover products and place orders',
            'Sellers manage order acceptance & status updates',
            'Private contact numbers & home addresses stay protected',
            'Multi-seller carts split cleanly per farmer',
            'Payment availability depends on KISAAN BAZAAR active integration status (Sandbox vs Live)',
          ].map((point) => (
            <div
              key={point}
              className="flex items-start gap-2 rounded-xl bg-stone-50 p-3 text-xs font-medium text-slate-700 dark:bg-[#0e1611] dark:text-slate-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
              <span>{point}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Public Live Listings Preview (Only real DB published products, never private data) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Public Listings from KISAAN BAZAAR
          </h2>
          {feed?.status === 'LIVE' && (
            <div className="flex flex-wrap items-center gap-2">
              <DataSourceLabel
                source="KISAAN BAZAAR Public Catalog"
                status={feed.status === 'LIVE' ? 'live' : 'unavailable'}
              />
              <LastUpdated isoDate={feed.lastUpdated} />
            </div>
          )}
        </div>

        {loadingFeed ? (
          <div className="ks-card p-6 text-sm text-slate-500">{t.common.loading}</div>
        ) : feed?.status === 'LIVE' && feed.listings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {feed.listings.map((item) => (
              <article key={item.id} className="ks-card flex flex-col justify-between p-4 space-y-3">
                <div>
                  {item.coverImage && (
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      className="mb-3 h-40 w-full rounded-xl object-cover"
                      loading="lazy"
                    />
                  )}
                  <span className="text-xs font-bold text-brand-700 dark:text-brand-400">
                    {item.cropType}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1 text-lg font-extrabold text-brand-800 dark:text-brand-300">
                    ₹{item.pricePerUnit.toLocaleString('en-IN')} / {item.unit}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{item.district}, {item.state} • {item.sellerName}</span>
                  </p>
                </div>
                {bazaarUrl && (
                  <a
                    href={`${bazaarUrl}/products/${item.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ks-btn-secondary w-full py-2 text-xs"
                  >
                    <span>View on KISAAN BAZAAR</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="font-semibold text-sky-950 dark:text-sky-100">Marketplace listings are not available in this panel right now.</p>
            <p className="mt-1 text-sm text-sky-800 dark:text-sky-200">Open KISAAN BAZAAR to browse the product catalogue and farmer listings.</p>
            {bazaarUrl && (
              <a href={bazaarUrl} target="_blank" rel="noopener noreferrer" className="ks-btn-primary mt-3 inline-flex py-2 text-xs">
                Open KISAAN BAZAAR <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
