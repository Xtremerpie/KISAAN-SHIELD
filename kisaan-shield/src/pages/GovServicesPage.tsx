import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Globe, Landmark, Search } from 'lucide-react';
import { DataLoading, LastUpdated } from '../components/DataStatus';
import { SpeakButton } from '../components/SpeakButton';
import { useLanguage } from '../contexts/LanguageContext';
import {
  searchAuthoritativeAgriculture,
  type AgriSearchResponse,
} from '../services/agricultural-search.service';
import {
  fetchGovernmentServicesDirectory,
  type GovDirectoryItem,
} from '../services/government-data.service';

export function GovServicesPage() {
  const { t } = useLanguage();
  const [services, setServices] = useState<GovDirectoryItem[]>([]);
  const [sourceLabel, setSourceLabel] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  // Authoritative institutional search
  const [webQuery, setWebQuery] = useState('');
  const [webLoading, setWebLoading] = useState(false);
  const [webResults, setWebResults] = useState<AgriSearchResponse | null>(null);

  useEffect(() => {
    fetchGovernmentServicesDirectory().then((res) => {
      setServices(res.services);
      setSourceLabel(res.source);
      setLastUpdated(res.lastUpdated);
    });
  }, []);

  const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))];

  const filtered = services.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.relevant_problem.toLowerCase().includes(q);
    const matchesCat = category === 'All' || s.category === category;
    return matchesSearch && matchesCat;
  });

  const handleAuthoritativeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webQuery.trim()) return;
    setWebLoading(true);
    const res = await searchAuthoritativeAgriculture(webQuery.trim());
    setWebResults(res);
    setWebLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {t.gov.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.gov.subtitle}</p>
        </div>
        {lastUpdated && (
          <div className="text-right">
            <span className="block text-xs font-semibold text-brand-700 dark:text-brand-400">
              {sourceLabel}
            </span>
            <LastUpdated isoDate={lastUpdated} />
          </div>
        )}
      </div>

      {/* Filter Verified Directory */}
      <div className="ks-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.gov.searchPlaceholder}
            className="ks-input pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="ks-input w-auto"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? t.common.all : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Directory Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((svc) => (
          <article key={svc.id} className="ks-card flex flex-col justify-between space-y-4 p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-emerald-950 dark:text-slate-200">
                  <Landmark className="h-3.5 w-3.5 text-brand-700 dark:text-brand-400" />
                  {svc.category}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    svc.verificationBadge === 'verified'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {svc.verificationBadge === 'verified'
                    ? 'Verified Official Portal'
                    : 'Verify State Details on Portal'}
                </span>
              </div>

              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{svc.name}</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300">{svc.description}</p>

              <div className="space-y-1.5 rounded-xl bg-stone-50 p-3.5 text-xs dark:bg-[#0e1611]">
                <p>
                  <strong className="text-slate-900 dark:text-white">{t.gov.problemSolved}:</strong>{' '}
                  <span className="text-slate-700 dark:text-slate-300">{svc.relevant_problem}</span>
                </p>
                {svc.eligibility && (
                  <p>
                    <strong className="text-slate-900 dark:text-white">Eligibility:</strong>{' '}
                    <span className="text-slate-700 dark:text-slate-300">{svc.eligibility}</span>
                  </p>
                )}
                <p>
                  <strong className="text-slate-900 dark:text-white">{t.gov.howToUse}:</strong>{' '}
                  <span className="text-slate-700 dark:text-slate-300">{svc.instructions}</span>
                </p>
                {svc.sourceOrganisation && (
                  <p className="text-[11px] text-slate-500">
                    Source: {svc.sourceOrganisation}
                    {svc.last_verified ? ` • Verified: ${svc.last_verified}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={svc.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn-primary text-sm"
              >
                <span>{t.gov.visitOfficial}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <SpeakButton text={`${svc.name}. ${svc.description}. ${svc.instructions}`} />
            </div>
          </article>
        ))}
      </div>

      {/* Live Authoritative Agricultural Search (ICAR, KVK, IMD, Govt Portals) */}
      <section className="ks-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-brand-700 dark:text-brand-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Authoritative Agricultural Search (ICAR, KVK, Govt Portals)
          </h2>
        </div>

        <form onSubmit={handleAuthoritativeSearch} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={webQuery}
            onChange={(e) => setWebQuery(e.target.value)}
            placeholder="Search ICAR crop advisory, KVK guidelines, or government circulars..."
            className="ks-input flex-1"
          />
          <button type="submit" disabled={webLoading} className="ks-btn-primary">
            <Search className="h-4 w-4" />
            <span>Search Official Sources</span>
          </button>
        </form>

        {webLoading && <DataLoading message="Searching authoritative agricultural sources..." />}

        {!webLoading && webResults && !webResults.available && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">Live search is not available right now.</p>
            <p className="mt-1 text-xs text-sky-800 dark:text-sky-200">The government services directory above is still available. Open an official source directly for the latest details.</p>
          </div>
        )}

        {!webLoading && webResults?.available && (
          <div className="space-y-2.5">
            <LastUpdated isoDate={webResults.retrievedAt} label="Retrieved" />
            {webResults.results.map((item) => (
              <div key={item.url} className="rounded-xl border border-stone-200 p-3.5 text-sm dark:border-emerald-950">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline dark:text-brand-400"
                >
                  <span>{item.title}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.snippet}</p>
                <p className="mt-1 text-[11px] text-slate-500">Organisation: {item.organisation}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
