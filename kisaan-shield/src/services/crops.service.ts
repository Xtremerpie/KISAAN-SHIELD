import { CROP_KNOWLEDGE_DATA, type CropGuide } from '../data/cropKnowledgeData';
import { VERIFIED_GOV_SERVICES } from '../data/govServicesData';
import type { GovAgriculturalService } from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function getAllCropGuides(): CropGuide[] {
  return CROP_KNOWLEDGE_DATA;
}

export function getCropGuideById(id: string): CropGuide | undefined {
  return CROP_KNOWLEDGE_DATA.find((c) => c.id === id);
}

export async function fetchVerifiedGovServices(): Promise<{
  services: GovAgriculturalService[];
  isDemoFallback: boolean;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('agricultural_app_directory')
      .select('*')
      .order('name');
    if (!error && data && data.length > 0) {
      return { services: data as GovAgriculturalService[], isDemoFallback: false };
    }
  }
  return { services: VERIFIED_GOV_SERVICES, isDemoFallback: false };
}
