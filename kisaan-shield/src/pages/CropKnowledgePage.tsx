import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronUp,
  Droplets,
  Landmark,
  Search,
  Sprout,
} from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceInputButton } from '../components/VoiceInputButton';
import {
  CropCalendarTimeline,
  MSPHistoryChart,
  NPKNutrientChart,
  WaterStageChart,
} from '../components/charts/AgriCharts';
import { useLanguage } from '../contexts/LanguageContext';
import { CROP_KNOWLEDGE_DATA, type CropGuide } from '../data/cropKnowledgeData';
import { INDIAN_REGIONS } from '../data/indianRegions';

export function CropKnowledgePage() {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramCrop = searchParams.get('crop');
  const [selectedCropId, setSelectedCropId] = useState<string | null>(paramCrop);
  const [search, setSearch] = useState('');
  const [seasonFilter, setSeasonFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');

  // Expandable detailed charts & comparator (hidden by default for simplicity)
  const [showCharts, setShowCharts] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareCropBId, setCompareCropBId] = useState(CROP_KNOWLEDGE_DATA[1].id);

  const filteredCrops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CROP_KNOWLEDGE_DATA.filter((crop) => {
      const matchesQuery =
        !q ||
        crop.name.en.toLowerCase().includes(q) ||
        crop.name.hi.toLowerCase().includes(q) ||
        crop.name.pa.toLowerCase().includes(q);
      const matchesSeason = seasonFilter === 'All' || crop.season === seasonFilter;
      const matchesState =
        stateFilter === 'All' ||
        crop.majorStates.some((s) => s.toLowerCase() === stateFilter.toLowerCase());
      return matchesQuery && matchesSeason && matchesState;
    });
  }, [search, seasonFilter, stateFilter]);

  const activeCrop: CropGuide | null = selectedCropId
    ? CROP_KNOWLEDGE_DATA.find((c) => c.id === selectedCropId) ?? null
    : null;

  const compareCropB: CropGuide =
    CROP_KNOWLEDGE_DATA.find((c) => c.id === compareCropBId) ?? CROP_KNOWLEDGE_DATA[1];

  const openCrop = (id: string) => {
    setSelectedCropId(id);
    setSearchParams({ crop: id });
    setShowCharts(false);
    setCompareOpen(false);
  };

  const closeCrop = () => {
    setSelectedCropId(null);
    setSearchParams({});
  };

  // DETAIL VIEW WHEN A CROP IS SELECTED (5 Simple Sections + Expandable Charts)
  if (activeCrop) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={closeCrop} className="ks-btn-secondary py-2 text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span>All Crops</span>
          </button>
          <SpeakButton
            text={`${activeCrop.name[language]}. ${activeCrop.summary[language]}. Sowing: ${activeCrop.sowingWindow}. Harvest: ${activeCrop.harvestWindow}. ${activeCrop.irrigationGuide}`}
          />
        </div>

        {/* 1. Basic Crop Information */}
        <section className="ks-card space-y-2 p-6">
          <span className="inline-block rounded-full bg-brand-100 px-3 py-0.5 text-xs font-bold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
            {activeCrop.season} • {activeCrop.category}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {activeCrop.name[language]} ({activeCrop.name.en})
          </h1>
          <p className="text-base text-slate-700 dark:text-slate-300">
            {activeCrop.summary[language]}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Major States: {activeCrop.majorStates.join(', ')} • Expected Yield: ~
            {activeCrop.expectedYieldQuintalPerAcre} quintals/acre
          </p>
        </section>

        {/* 2. Sowing and Harvesting */}
        <section className="ks-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Calendar className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <span>2. Sowing & Harvesting</span>
          </h2>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-stone-50 p-3 dark:bg-[#0e1611]">
              <span className="block text-xs text-slate-500">Sowing Time</span>
              <span className="font-bold text-slate-900 dark:text-white">{activeCrop.sowingWindow}</span>
            </div>
            <div className="rounded-xl bg-stone-50 p-3 dark:bg-[#0e1611]">
              <span className="block text-xs text-slate-500">Harvest Time</span>
              <span className="font-bold text-slate-900 dark:text-white">{activeCrop.harvestWindow}</span>
            </div>
            <div className="rounded-xl bg-stone-50 p-3 dark:bg-[#0e1611]">
              <span className="block text-xs text-slate-500">Crop Duration</span>
              <span className="font-bold text-slate-900 dark:text-white">{activeCrop.durationDays} days</span>
            </div>
          </div>
        </section>

        {/* 3. Soil and Irrigation */}
        <section className="ks-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Droplets className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <span>3. Soil & Irrigation</span>
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            <strong>Suitable Soil:</strong> {activeCrop.soilType} (pH {activeCrop.phMin}–{activeCrop.phMax}, Temp {activeCrop.tempMinC}°C–{activeCrop.tempMaxC}°C)
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            <strong>Irrigation:</strong> {activeCrop.irrigationGuide}
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            <strong>Fertilizer Guidance:</strong> {activeCrop.fertilizerGuide}
          </p>
        </section>

        {/* 4. Common Problems */}
        <section className="ks-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <span>4. Common Problems & Safe Action</span>
          </h2>
          <div className="space-y-2.5">
            {activeCrop.diseases.map((d) => (
              <div key={d.name} className="rounded-xl border border-stone-200 p-3.5 text-sm dark:border-emerald-950">
                <p className="font-bold text-slate-900 dark:text-white">{d.name}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  <strong>Signs:</strong> {d.symptom}
                </p>
                <p className="mt-1 text-xs text-brand-800 dark:text-brand-300">
                  <strong>Safe Action:</strong> {d.safeAction}
                </p>
              </div>
            ))}
          </div>
          <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            {t.crops.safetyNotice}
          </p>
        </section>

        {/* 5. Relevant Government & Agricultural Sources */}
        <section className="ks-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Landmark className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <span>5. Official MSP & Agricultural Sources</span>
          </h2>
          <p className="text-sm font-semibold text-brand-800 dark:text-brand-300">
            {activeCrop.mspLabel}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Source: {activeCrop.mspSource}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to="/gov-services" className="ks-btn-secondary py-2 text-xs">
              View Government Services
            </Link>
            <a
              href="https://soilhealth.dac.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="ks-btn-secondary py-2 text-xs"
            >
              Soil Health Card Portal ↗
            </a>
            <a
              href="https://agmarknet.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="ks-btn-secondary py-2 text-xs"
            >
              AGMARKNET Mandi Prices ↗
            </a>
          </div>
        </section>

        {/* Expandable Technical Charts & Comparator */}
        <section className="space-y-4">
          <button
            type="button"
            onClick={() => setShowCharts(!showCharts)}
            className="ks-btn-primary w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              <span>View Charts & Technical Details (Water, NPK, MSP & Crop Comparison)</span>
            </span>
            {showCharts ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>

          {showCharts && (
            <div className="space-y-5">
              <div className="grid gap-5 md:grid-cols-3">
                <div className="ks-card p-5">
                  <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                    {t.crops.waterCurve}
                  </h3>
                  <WaterStageChart stages={activeCrop.waterStages} />
                </div>
                <div className="ks-card p-5">
                  <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                    {t.crops.npkChart}
                  </h3>
                  <NPKNutrientChart npk={activeCrop.npkKgPerAcre} />
                </div>
                <div className="ks-card p-5">
                  <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">
                    {t.crops.mspChart}
                  </h3>
                  <MSPHistoryChart history={activeCrop.mspHistory} />
                </div>
              </div>

              {/* Optional 2-Crop Comparator */}
              <div className="ks-card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareOpen(!compareOpen)}
                    className="ks-btn-secondary text-xs"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>{t.crops.compareMode}</span>
                  </button>
                  {compareOpen && (
                    <select
                      value={compareCropB.id}
                      onChange={(e) => setCompareCropBId(e.target.value)}
                      className="ks-input w-auto text-xs"
                    >
                      {CROP_KNOWLEDGE_DATA.map((c) => (
                        <option key={c.id} value={c.id}>
                          Compare with: {c.name[language]}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {compareOpen && (
                  <div className="grid gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Water (mm)', a: activeCrop.waterTotalMm, b: compareCropB.waterTotalMm },
                      { label: 'Duration (days)', a: activeCrop.durationDays, b: compareCropB.durationDays },
                      { label: 'Nitrogen (kg/ac)', a: activeCrop.npkKgPerAcre.n, b: compareCropB.npkKgPerAcre.n },
                      {
                        label: 'Yield (q/ac)',
                        a: activeCrop.expectedYieldQuintalPerAcre,
                        b: compareCropB.expectedYieldQuintalPerAcre,
                      },
                    ].map((m) => (
                      <div key={m.label} className="rounded-xl bg-stone-50 p-3 text-xs dark:bg-[#0e1611]">
                        <p className="font-bold">{m.label}</p>
                        <p className="mt-1 text-brand-700 dark:text-brand-300">
                          {activeCrop.name[language]}: <strong>{m.a}</strong>
                        </p>
                        <p className="text-amber-700 dark:text-amber-300">
                          {compareCropB.name[language]}: <strong>{m.b}</strong>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  // INITIAL SIMPLE SCREEN: Search + Season + State + Popular Crops + Gov Info
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {t.nav.crops}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Search or choose a crop to read sowing, irrigation, and safe care steps.
          </p>
        </div>
        <Link to="/gov-services" className="ks-btn-secondary text-sm">
          <Landmark className="h-4 w-4 text-brand-700 dark:text-brand-400" />
          <span>{t.nav.govServices}</span>
        </Link>
      </div>

      {/* Search + Season + State Filters */}
      <section className="ks-card grid gap-3 p-4 sm:grid-cols-[1.5fr_auto_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.crops.searchPlaceholder}
            className="ks-input pl-9"
          />
        </div>
        <VoiceInputButton compact onTranscript={(txt) => setSearch(txt)} />
        <select
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
          className="ks-input"
        >
          <option value="All">{t.crops.allSeasons}</option>
          <option value="Rabi">Rabi (Winter)</option>
          <option value="Kharif">Kharif (Monsoon)</option>
        </select>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="ks-input"
        >
          <option value="All">All States</option>
          {INDIAN_REGIONS.map((r) => (
            <option key={r.state} value={r.state}>
              {r.state}
            </option>
          ))}
        </select>
      </section>

      {/* Popular Crops Grid (Simple Large Cards) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredCrops.map((crop) => (
          <button
            key={crop.id}
            type="button"
            onClick={() => openCrop(crop.id)}
            className="ks-card flex flex-col justify-between p-5 text-left transition-colors hover:border-brand-600"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
                  {crop.season}
                </span>
                <Sprout className="h-5 w-5 text-brand-700 dark:text-brand-400" />
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                {crop.name[language]}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {crop.summary[language]}
              </p>
            </div>
            <p className="mt-4 text-xs font-semibold text-brand-700 dark:text-brand-400">
              Sowing: {crop.sowingWindow} →
            </p>
          </button>
        ))}
      </section>

      {/* Expandable Full Season Calendar */}
      <div>
        <button
          type="button"
          onClick={() => setShowCharts(!showCharts)}
          className="ks-btn-secondary w-full justify-between"
        >
          <span>View Full 12-Month Crop Sowing Calendar</span>
          {showCharts ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showCharts && (
          <div className="ks-card mt-3 p-5">
            <CropCalendarTimeline
              crops={filteredCrops.length > 0 ? filteredCrops : CROP_KNOWLEDGE_DATA}
              language={language}
              onSelectCrop={openCrop}
            />
          </div>
        )}
      </div>
    </div>
  );
}
