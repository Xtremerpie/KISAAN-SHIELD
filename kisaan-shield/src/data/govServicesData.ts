import type { GovAgriculturalService } from '../lib/database.types';

export const VERIFIED_GOV_SERVICES: GovAgriculturalService[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    category: 'Income Support',
    description:
      'Direct income support of ₹6,000 per year in three equal ₹2,000 installments to eligible landholding farmer families.',
    main_purpose: 'Check beneficiary status, complete Aadhaar e-KYC, and verify installment credits.',
    official_url: 'https://pmkisan.gov.in/',
    relevant_problem: 'Seasonal cash needs for certified seeds, fertilizers, and farm operations.',
    instructions:
      'Open pmkisan.gov.in → Click "Know Your Status" or "e-KYC" → Enter Aadhaar or Registration Number → Verify with OTP.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
  {
    id: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    category: 'Market & Prices',
    description:
      'Pan-India electronic trading portal connecting APMC mandis for transparent price discovery and online bidding.',
    main_purpose: 'Inspect live mandi prices, register produce lots, and reach buyers beyond local mandis.',
    official_url: 'https://www.enam.gov.in/web/',
    relevant_problem: 'Unclear local pricing and limited access to competitive buyers.',
    instructions:
      'Open enam.gov.in → Check "Live Price" by State/Mandi → Register with Aadhaar & bank account at your local e-NAM mandi.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
  {
    id: 'pmfby',
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    category: 'Crop Insurance',
    description:
      'Government-subsidized crop insurance protecting farmers against yield losses from drought, hail, flood, and pests.',
    main_purpose: 'Calculate seasonal crop premium, enroll before cut-off dates, and report crop damage.',
    official_url: 'https://pmfby.gov.in/',
    relevant_problem: 'Financial shock from unseasonal rain, hailstorms, or natural disasters.',
    instructions:
      'Visit pmfby.gov.in → Use "Insurance Premium Calculator" → Apply online or through CSC / bank before seasonal deadline.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
  {
    id: 'soil-health-card',
    name: 'Soil Health Card (SHC) Portal',
    category: 'Soil & Nutrients',
    description:
      'Provides laboratory-tested soil nutrient status (N, P, K, pH, micronutrients) with crop-wise fertilizer dosage.',
    main_purpose: 'Download your Soil Health Card and find nearby soil testing labs.',
    official_url: 'https://soilhealth.dac.gov.in/',
    relevant_problem: 'Unbalanced Urea/DAP usage and declining soil fertility.',
    instructions:
      'Submit a soil sample at your nearest Krishi Vigyan Kendra (KVK) or state lab → Track & download recommendations online.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
  {
    id: 'mkisan',
    name: 'Kisan Call Centre & mKisan Advisories',
    category: 'Expert Advisory',
    description:
      'Free toll-free helpline (1800-180-1551) and advisory portal connecting farmers with agricultural scientists in local languages.',
    main_purpose: 'Get verified pest control, seed selection, and weather advisories directly from experts.',
    official_url: 'https://mkisan.gov.in/',
    relevant_problem: 'Urgent crop disease identification and safe pesticide guidance.',
    instructions:
      'Dial toll-free 1800-180-1551 (6 AM – 10 PM) in your local language or browse advisories on mkisan.gov.in.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
  {
    id: 'agmarknet',
    name: 'AGMARKNET (Mandi Price Portal)',
    category: 'Market & Prices',
    description:
      'Official Ministry of Agriculture portal publishing daily wholesale mandi arrivals and modal prices across India.',
    main_purpose: 'Check mandi price history and arrivals before deciding when and where to sell produce.',
    official_url: 'https://agmarknet.gov.in/',
    relevant_problem: 'Lack of verified mandi price benchmarks across districts.',
    instructions:
      'Open agmarknet.gov.in → Select Commodity, State, District, and Date range to view daily mandi modal prices.',
    verification_status: 'verified',
    last_verified: '2025-01-15',
  },
];
