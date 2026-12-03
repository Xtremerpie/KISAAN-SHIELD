// Vercel Serverless Function: /api/government-services
// Serves verified official Indian Government Agricultural Services directory.

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const VERIFIED_DIRECTORY = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    category: 'Income Support',
    description:
      'Direct income support of ₹6,000 per year in three equal installments to eligible landholding farmer families.',
    relevantProblem: 'Seasonal input liquidity for seeds, fertilizers, and tools.',
    eligibility: 'Landholding farmer families subject to scheme exclusion criteria verified on official portal.',
    instructions: 'Visit pmkisan.gov.in -> Click "Know Your Status" or "e-KYC" -> Verify via Aadhaar OTP.',
    officialUrl: 'https://pmkisan.gov.in/',
    sourceOrganisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    category: 'Market & Prices',
    description: 'Electronic trading portal linking APMC mandis for transparent crop bidding and price discovery.',
    relevantProblem: 'Lack of transparent buyer bidding across local mandis.',
    eligibility: 'Farmers & FPOs registering via local e-NAM integrated APMC mandi with Aadhaar & bank details.',
    instructions: 'Visit enam.gov.in -> Check "Live Price" or register through nearest e-NAM mandi.',
    officialUrl: 'https://www.enam.gov.in/web/',
    sourceOrganisation: 'SFAC / Ministry of Agriculture, Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'pmfby',
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    category: 'Crop Insurance',
    description: 'Crop insurance protecting farmers against natural calamities, unseasonal rain, pests, and post-harvest losses.',
    relevantProblem: 'Financial loss caused by weather disasters or pest outbreaks.',
    eligibility: 'Loanee and non-loanee farmers cultivating notified crops in notified areas before seasonal cut-off dates.',
    instructions: 'Visit pmfby.gov.in -> Check Premium Calculator -> Enroll via bank, CSC, or portal.',
    officialUrl: 'https://pmfby.gov.in/',
    sourceOrganisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'soil-health-card',
    name: 'Soil Health Card (SHC) Portal',
    category: 'Soil & Nutrients',
    description: 'Provides laboratory soil testing reports and crop-wise balanced fertilizer dosage recommendations.',
    relevantProblem: 'Overuse or imbalance of Urea, DAP, and micronutrients.',
    eligibility: 'All farmers submitting soil samples through State Agriculture Departments or Krishi Vigyan Kendras (KVK).',
    instructions: 'Submit soil sample at nearest KVK/soil lab -> Download card at soilhealth.dac.gov.in.',
    officialUrl: 'https://soilhealth.dac.gov.in/',
    sourceOrganisation: 'Department of Agriculture & Farmers Welfare, Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'mkisan',
    name: 'Kisan Call Centre & mKisan Advisories',
    category: 'Expert Advisory',
    description: 'Toll-free helpline (1800-180-1551) connecting farmers directly to agricultural experts in local languages.',
    relevantProblem: 'Urgent crop disease, pest control, and safe spray guidance.',
    eligibility: 'Open to all Indian farmers free of charge (6 AM – 10 PM daily).',
    instructions: 'Dial 1800-180-1551 from any mobile/landline or check advisories on mkisan.gov.in.',
    officialUrl: 'https://mkisan.gov.in/',
    sourceOrganisation: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'agmarknet',
    name: 'AGMARKNET (Mandi Prices)',
    category: 'Market & Prices',
    description: 'Official Ministry of Agriculture portal publishing daily wholesale mandi arrivals and modal prices.',
    relevantProblem: 'Checking verified mandi price ranges across districts.',
    eligibility: 'Publicly accessible for all farmers, buyers, and researchers.',
    instructions: 'Open agmarknet.gov.in -> Select Commodity, State, District, and Date.',
    officialUrl: 'https://agmarknet.gov.in/',
    sourceOrganisation: 'Directorate of Marketing & Inspection (DMI), Govt. of India',
    verificationStatus: 'verified',
    lastVerified: '2025-01-15',
  },
  {
    id: 'smam-machinery',
    name: 'Farm Mechanization (SMAM / Custom Hiring)',
    category: 'Equipment Support',
    description: 'Portal for Sub-Mission on Agricultural Mechanization subsidies and nearby Custom Hiring Centres (CHCs).',
    relevantProblem: 'Affordability of tractors, seed drills, Happy Seeders, and sprayers.',
    eligibility: 'Eligibility and subsidy percentages vary by state notification and farmer category—verify on portal.',
    instructions: 'Visit agrimachinery.nic.in -> Check State guidelines & CHC availability before applying.',
    officialUrl: 'https://agrimachinery.nic.in/',
    sourceOrganisation: 'Department of Agriculture & Farmers Welfare, Govt. of India',
    verificationStatus: 'requires_verification',
    lastVerified: '2025-01-15',
  },
];

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const qRaw = req.query?.q;
  const q = (Array.isArray(qRaw) ? qRaw[0] : qRaw)?.trim().toLowerCase() ?? '';

  const results = q
    ? VERIFIED_DIRECTORY.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.relevantProblem.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
    : VERIFIED_DIRECTORY;

  return res.status(200).json({
    source: 'KISAAN SHIELD Verified Government Directory',
    lastUpdated: new Date().toISOString(),
    services: results,
  });
}
