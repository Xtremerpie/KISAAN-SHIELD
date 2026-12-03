import { useState } from 'react';
import type { CropGuide, GrowthPhase } from '../../data/cropKnowledgeData';
import type { CropTrendItem, SensorReading } from '../../lib/database.types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PHASE_STYLES: Record<GrowthPhase, { label: string; bg: string }> = {
  idle: { label: 'Rest / Off-season', bg: 'bg-stone-200 dark:bg-emerald-950/60' },
  sowing: { label: 'Sowing', bg: 'bg-amber-400 dark:bg-amber-500' },
  vegetative: { label: 'Growing', bg: 'bg-emerald-500 dark:bg-emerald-500' },
  flowering: { label: 'Flowering / Grain Fill', bg: 'bg-sky-500 dark:bg-sky-400' },
  harvest: { label: 'Harvesting', bg: 'bg-orange-500 dark:bg-orange-400' },
};

/** Interactive 12-Month Crop Sowing & Harvest Calendar Graph */
export function CropCalendarTimeline({
  crops,
  language,
  onSelectCrop,
}: {
  crops: CropGuide[];
  language: 'en' | 'hi' | 'pa';
  onSelectCrop?: (cropId: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-xs">
        {(['sowing', 'vegetative', 'flowering', 'harvest'] as GrowthPhase[]).map((phase) => (
          <span key={phase} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span className={`inline-block h-3 w-3 rounded-sm ${PHASE_STYLES[phase].bg}`} />
            {PHASE_STYLES[phase].label}
          </span>
        ))}
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[120px_repeat(12,minmax(0,1fr))] gap-1 pb-2 text-center text-xs font-semibold text-slate-600 dark:text-slate-400">
            <div className="text-left">Crop</div>
            {MONTHS.map((m) => (
              <div key={m}>{m}</div>
            ))}
          </div>
          <div className="space-y-2">
            {crops.map((crop) => (
              <div
                key={crop.id}
                onClick={() => onSelectCrop?.(crop.id)}
                className={`grid grid-cols-[120px_repeat(12,minmax(0,1fr))] items-center gap-1 rounded-lg p-1 ${
                  onSelectCrop ? 'cursor-pointer hover:bg-stone-100 dark:hover:bg-emerald-950/40' : ''
                }`}
              >
                <div className="truncate pr-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {crop.name[language]}
                </div>
                {crop.monthlyTimeline.map((phase, idx) => (
                  <div
                    key={`${crop.id}-${idx}`}
                    title={`${crop.name[language]} — ${MONTHS[idx]}: ${PHASE_STYLES[phase].label}`}
                    className={`h-5 rounded ${PHASE_STYLES[phase].bg} transition-opacity hover:opacity-85`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Bar chart for Water Requirement Across Growth Stages */
export function WaterStageChart({ stages }: { stages: { stage: string; mm: number }[] }) {
  const maxMm = Math.max(...stages.map((s) => s.mm), 100);
  return (
    <div className="space-y-2.5">
      {stages.map((item) => {
        const pct = Math.round((item.mm / maxMm) * 100);
        return (
          <div key={item.stage} className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>{item.stage}</span>
              <span className="font-semibold text-sky-700 dark:text-sky-300">{item.mm} mm</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-emerald-950">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300 dark:bg-sky-400"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Visual NPK Fertilizer Nutrient Bars */
export function NPKNutrientChart({ npk }: { npk: { n: number; p: number; k: number } }) {
  const maxVal = Math.max(npk.n, npk.p, npk.k, 60);
  const rows = [
    { label: 'Nitrogen (N)', value: npk.n, color: 'bg-emerald-600 dark:bg-emerald-500', note: 'Leaf & vegetative growth' },
    { label: 'Phosphorus (P)', value: npk.p, color: 'bg-amber-500 dark:bg-amber-400', note: 'Root strength & flowering' },
    { label: 'Potash (K)', value: npk.k, color: 'bg-violet-500 dark:bg-violet-400', note: 'Grain weight & stress tolerance' },
  ];
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{row.label}</span>
            <span className="font-bold text-slate-900 dark:text-white">{row.value} kg/acre</span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-emerald-950">
            <div
              className={`h-full rounded-full ${row.color}`}
              style={{ width: `${Math.min(100, Math.round((row.value / maxVal) * 100))}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.note}</p>
        </div>
      ))}
    </div>
  );
}

/** MSP / Price Benchmark Trend SVG Bar Chart */
export function MSPHistoryChart({ history }: { history: { year: string; price: number }[] }) {
  const maxPrice = Math.max(...history.map((h) => h.price), 1000);
  return (
    <div className="flex items-end gap-4 pt-4">
      {history.map((item) => {
        const heightPct = Math.max(20, Math.round((item.price / maxPrice) * 100));
        return (
          <div key={item.year} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-brand-800 dark:text-brand-300">
              ₹{item.price.toLocaleString('en-IN')}
            </span>
            <div className="flex h-28 w-full items-end justify-center rounded-lg bg-stone-100 p-1.5 dark:bg-emerald-950/60">
              <div
                className="w-full max-w-[54px] rounded-md bg-brand-600 transition-all dark:bg-brand-500"
                style={{ height: `${heightPct}%` }}
              />
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{item.year}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Regional Crop Popularity Index Horizontal Stacked Chart */
export function CropPopularityChart({ trends }: { trends: CropTrendItem[] }) {
  return (
    <div className="space-y-4">
      {trends.map((item) => {
        const areaWeighted = Number((0.65 * item.area_share_pct).toFixed(1));
        const farmerWeighted = Number((0.35 * item.farmer_share_pct).toFixed(1));
        return (
          <div key={item.crop_name} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
                  #{item.current_rank}
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">{item.crop_name}</span>
              </div>
              <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
                Index: {item.popularity_index.toFixed(1)}
              </span>
            </div>
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-emerald-950">
              <div
                title={`Area contribution (0.65 × ${item.area_share_pct}%): ${areaWeighted}`}
                className="bg-brand-600 dark:bg-brand-500"
                style={{ width: `${Math.min(100, areaWeighted)}%` }}
              />
              <div
                title={`Farmer participation contribution (0.35 × ${item.farmer_share_pct}%): ${farmerWeighted}`}
                className="bg-amber-500 dark:bg-amber-400"
                style={{ width: `${Math.min(100 - areaWeighted, farmerWeighted)}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Area: {item.total_area_acres} ac ({item.area_share_pct}%)</span>
              <span>Farmers: {item.farmer_count} ({item.farmer_share_pct}%)</span>
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-4 border-t border-stone-200 pt-2 text-xs text-slate-600 dark:border-emerald-950 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-600 dark:bg-brand-500" />
          65% Weight: Crop Area Share
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400" />
          35% Weight: Farmer Participation Share
        </span>
      </div>
    </div>
  );
}

/** Interactive SVG Time-Series Chart for Field Monitor Sensors */
export function SensorTimeSeriesChart({
  readings,
  metric,
  label,
  unit,
  strokeColor,
  optimalRange,
}: {
  readings: SensorReading[];
  metric: 'soil_moisture_pct' | 'temperature_c' | 'humidity_pct' | 'light_pct';
  label: string;
  unit: string;
  strokeColor: string;
  optimalRange: [number, number];
}) {
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, readings.length - 1));
  if (readings.length === 0) return null;

  const getVal = (r: SensorReading) => Number(r[metric] ?? 0);
  const values = readings.map(getVal);
  const minVal = Math.min(...values, optimalRange[0]) - 5;
  const maxVal = Math.max(...values, optimalRange[1]) + 5;
  const span = Math.max(1, maxVal - minVal);

  const width = 560;
  const height = 190;
  const padX = 34;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toX = (idx: number) =>
    readings.length === 1 ? padX + plotW / 2 : padX + (idx / (readings.length - 1)) * plotW;
  const toY = (val: number) => padY + plotH - ((val - minVal) / span) * plotH;

  const points = readings.map((r, i) => `${toX(i)},${toY(getVal(r))}`).join(' ');
  const areaPoints = `${toX(0)},${padY + plotH} ${points} ${toX(readings.length - 1)},${padY + plotH}`;

  const optTop = toY(optimalRange[1]);
  const optHeight = Math.max(2, toY(optimalRange[0]) - optTop);

  const safeIdx = Math.min(selectedIdx, readings.length - 1);
  const activeReading = readings[safeIdx];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{label}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Optimal band: {optimalRange[0]}–{optimalRange[1]} {unit}
          </p>
        </div>
        <div className="rounded-lg bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-emerald-950 dark:text-emerald-200">
          Selected: {getVal(activeReading)} {unit} (
          {new Date(activeReading.recorded_at).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
          )
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-xl bg-stone-50 dark:bg-[#0d1510]"
        role="img"
        aria-label={`${label} sensor trend chart`}
      >
        {/* Optimal target band */}
        <rect
          x={padX}
          y={optTop}
          width={plotW}
          height={optHeight}
          fill="#22c55e"
          fillOpacity={0.12}
          rx={4}
        />

        {/* Grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + plotH * ratio;
          const val = Math.round(maxVal - span * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                className="text-stone-300 dark:text-emerald-900"
                strokeDasharray="3 3"
              />
              <text
                x={4}
                y={y + 4}
                fontSize="10"
                fill="currentColor"
                className="text-slate-500 dark:text-slate-400"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        <polygon points={areaPoints} fill={strokeColor} fillOpacity={0.14} />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />

        {/* Interactive data points */}
        {readings.map((r, i) => {
          const cx = toX(i);
          const cy = toY(getVal(r));
          const isActive = i === safeIdx;
          return (
            <g key={r.id} className="cursor-pointer" onClick={() => setSelectedIdx(i)}>
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              <circle
                cx={cx}
                cy={cy}
                r={isActive ? 6 : 4}
                fill={isActive ? '#ffffff' : strokeColor}
                stroke={strokeColor}
                strokeWidth={isActive ? 3 : 1.5}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
