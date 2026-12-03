import { VERIFIED_GOV_SERVICES } from '../data/govServicesData';
import type { GovAgriculturalService } from '../lib/database.types';

export interface GovDirectoryItem extends GovAgriculturalService {
  eligibility?: string;
  sourceOrganisation?: string;
  verificationBadge: 'verified' | 'general' | 'requires_verification';
}

export async function fetchGovernmentServicesDirectory(query = ''): Promise<{
  source: string;
  lastUpdated: string;
  services: GovDirectoryItem[];
}> {
  try {
    const res = await fetch(
      `/api/government-services${query ? `?q=${encodeURIComponent(query)}` : ''}`,
      { signal: AbortSignal.timeout(6000) }
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        source: string;
        lastUpdated: string;
        services: Array<{
          id: string;
          name: string;
          category: string;
          description: string;
          relevantProblem: string;
          eligibility?: string;
          instructions: string;
          officialUrl: string;
          sourceOrganisation?: string;
          verificationStatus: 'verified' | 'requires_verification';
          lastVerified?: string;
        }>;
      };
      return {
        source: data.source,
        lastUpdated: data.lastUpdated,
        services: data.services.map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          description: s.description,
          main_purpose: s.relevantProblem,
          official_url: s.officialUrl,
          relevant_problem: s.relevantProblem,
          instructions: s.instructions,
          eligibility: s.eligibility,
          sourceOrganisation: s.sourceOrganisation,
          verification_status: s.verificationStatus === 'verified' ? 'verified' : 'unverified',
          verificationBadge: s.verificationStatus,
          last_verified: s.lastVerified,
        })),
      };
    }
  } catch {
    // Fall back to bundled verified local directory below
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? VERIFIED_GOV_SERVICES.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.relevant_problem.toLowerCase().includes(q)
      )
    : VERIFIED_GOV_SERVICES;

  return {
    source: 'KISAAN SHIELD Verified Local Directory',
    lastUpdated: new Date().toISOString(),
    services: filtered.map((s) => ({
      ...s,
      sourceOrganisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
      verificationBadge: s.verification_status === 'verified' ? 'verified' : 'requires_verification',
    })),
  };
}
