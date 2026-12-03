import type { CropTrendItem } from './database.types';

export type LandUnit = 'acre' | 'hectare' | 'bigha' | 'kanal' | 'marla' | 'guntha';

export interface RegionalUnitConfig {
  state: string;
  bighaInAcres: number;
  bighaNote: string;
}

// Configurable regional conversion factors (1 Bigha varies significantly across Indian states)
export const REGIONAL_UNIT_CONFIGS: RegionalUnitConfig[] = [
  { state: 'Punjab', bighaInAcres: 0.25, bighaNote: '1 Kachha Bigha ≈ 0.25 Acres (1008 sq yd)' },
  { state: 'Haryana', bighaInAcres: 0.25, bighaNote: '1 Kachha Bigha ≈ 0.25 Acres' },
  { state: 'Uttar Pradesh', bighaInAcres: 0.6198, bighaNote: '1 Pucca Bigha ≈ 0.62 Acres (3025 sq yd)' },
  { state: 'Rajasthan', bighaInAcres: 0.625, bighaNote: '1 Pucca Bigha ≈ 0.625 Acres (2529 sq m)' },
  { state: 'Madhya Pradesh', bighaInAcres: 0.25, bighaNote: '1 Bigha ≈ 0.25 Acres (12,000 sq ft)' },
  { state: 'Bihar', bighaInAcres: 0.62, bighaNote: '1 Bigha ≈ 0.62 Acres (20 Katha)' },
  { state: 'West Bengal', bighaInAcres: 0.3306, bighaNote: '1 Bigha ≈ 0.33 Acres (14,400 sq ft)' },
  { state: 'Gujarat', bighaInAcres: 0.4, bighaNote: '1 Vigha/Bigha ≈ 0.40 Acres (16 Guntha)' },
  { state: 'Maharashtra', bighaInAcres: 0.4, bighaNote: 'Default regional factor ≈ 0.40 Acres' },
];

export const DEFAULT_BIGHA_IN_ACRES = 0.4;

export function getBighaFactorForState(state: string): RegionalUnitConfig {
  return (
    REGIONAL_UNIT_CONFIGS.find((c) => c.state.toLowerCase() === state.toLowerCase()) ?? {
      state,
      bighaInAcres: DEFAULT_BIGHA_IN_ACRES,
      bighaNote: 'Standard fallback estimate: 1 Bigha ≈ 0.40 Acres',
    }
  );
}

export function convertToAcres(value: number, unit: LandUnit, state: string): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  switch (unit) {
    case 'acre':
      return value;
    case 'hectare':
      return value * 2.47105;
    case 'bigha':
      return value * getBighaFactorForState(state).bighaInAcres;
    case 'kanal':
      return value * 0.125; // 8 Kanal = 1 Acre in Punjab/Haryana
    case 'marla':
      return value * 0.00625; // 160 Marla = 1 Acre
    case 'guntha':
      return value * 0.025; // 40 Guntha = 1 Acre
    default:
      return value;
  }
}

export function convertAcresToHectares(acres: number): number {
  return acres / 2.47105;
}

export interface RawCropObservation {
  crop_name: string;
  total_area_acres: number;
  farmer_count: number;
  previous_rank?: number | null;
  is_demo?: boolean;
}

/**
 * Computes Regional Crop Popularity Index using the exact formula:
 * Crop Area Share = (Crop area / Total reported crop area) * 100
 * Farmer Participation Share = (Farmers growing crop / Total participating farmers) * 100
 * Crop Popularity Index = (0.65 * Crop Area Share) + (0.35 * Farmer Participation Share)
 */
export function computeCropPopularityTrends(
  observations: RawCropObservation[],
  totalParticipatingFarmers: number
): CropTrendItem[] {
  const totalArea = observations.reduce((sum, item) => sum + item.total_area_acres, 0);
  const safeTotalArea = totalArea > 0 ? totalArea : 1;
  const safeTotalFarmers = totalParticipatingFarmers > 0 ? totalParticipatingFarmers : 1;

  const computed = observations.map((item) => {
    const areaShare = (item.total_area_acres / safeTotalArea) * 100;
    const farmerShare = Math.min(100, (item.farmer_count / safeTotalFarmers) * 100);
    const popularityIndex = 0.65 * areaShare + 0.35 * farmerShare;

    return {
      crop_name: item.crop_name,
      total_area_acres: Number(item.total_area_acres.toFixed(2)),
      farmer_count: item.farmer_count,
      area_share_pct: Number(areaShare.toFixed(2)),
      farmer_share_pct: Number(farmerShare.toFixed(2)),
      popularity_index: Number(popularityIndex.toFixed(2)),
      current_rank: 0,
      previous_rank: item.previous_rank ?? null,
      is_demo: Boolean(item.is_demo),
    };
  });

  computed.sort((a, b) => b.popularity_index - a.popularity_index);
  return computed.map((item, idx) => ({ ...item, current_rank: idx + 1 }));
}
