-- ============================================================================
-- KISAAN SHIELD — Verified Reference Data & Clearly Labelled Demonstration Seed
-- ============================================================================

-- 1. Verified Regional Communities
INSERT INTO public.regional_communities (state, district, block_tehsil, display_name, description, is_demo)
VALUES
  ('Punjab', 'Ludhiana', '', 'Ludhiana District Farmers', 'Regional farming community for Ludhiana, Punjab (Wheat, Paddy, Maize, Vegetables).', TRUE),
  ('Punjab', 'Amritsar', '', 'Amritsar District Farmers', 'Regional farming community for Amritsar, Punjab (Basmati, Wheat, Potato).', TRUE),
  ('Haryana', 'Karnal', '', 'Karnal District Farmers', 'Regional farming community for Karnal, Haryana (Wheat, Basmati, Mustard).', TRUE),
  ('Uttar Pradesh', 'Meerut', '', 'Meerut District Farmers', 'Regional farming community for Meerut, Uttar Pradesh (Sugarcane, Wheat, Potato).', TRUE),
  ('Maharashtra', 'Nashik', '', 'Nashik District Farmers', 'Regional farming community for Nashik, Maharashtra (Onion, Grapes, Tomato).', TRUE)
ON CONFLICT (state, district, block_tehsil) DO NOTHING;

-- 2. Verified Indian Government Agricultural App & Service Directory
INSERT INTO public.agricultural_app_directory (
  id, name, category, description, main_purpose, official_url, relevant_problem, instructions, verification_status, last_verified
) VALUES
  (
    'pm-kisan',
    'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    'Income Support',
    'Central sector scheme providing direct income support of Rs. 6,000 per year in three equal installments to eligible landholding farmer families.',
    'Check beneficiary status, complete e-KYC, and view installment history.',
    'https://pmkisan.gov.in/',
    'Financial liquidity for seasonal seeds, fertilizers, and farm inputs.',
    'Visit pmkisan.gov.in -> Click "Know Your Status" or "e-KYC" -> Enter Aadhaar/Registration number and verify via OTP.',
    'verified',
    '2025-01-15'
  ),
  (
    'enam',
    'e-NAM (National Agriculture Market)',
    'Market & Prices',
    'Pan-India electronic trading portal networking existing APMC mandis to create a unified national market for agricultural commodities.',
    'Compare live mandi prices, register as a farmer seller, and discover transparent bidding rates.',
    'https://www.enam.gov.in/web/',
    'Price opacity and limited buyer access in local mandis.',
    'Open enam.gov.in -> Select "Mandis" or "Live Price" -> Register with Aadhaar & bank details through your nearest e-NAM mandi.',
    'verified',
    '2025-01-15'
  ),
  (
    'pmfby',
    'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    'Crop Insurance',
    'Government-backed crop insurance scheme protecting farmers against crop loss due to natural calamities, pests, and diseases.',
    'Calculate premium, apply for seasonal crop insurance, and report crop loss.',
    'https://pmfby.gov.in/',
    'Financial risk from unseasonal rain, hailstorms, drought, or pest outbreaks.',
    'Visit pmfby.gov.in -> Use "Insurance Premium Calculator" or apply before seasonal cut-off dates via CSC or bank.',
    'verified',
    '2025-01-15'
  ),
  (
    'soil-health-card',
    'Soil Health Card Portal',
    'Soil & Nutrients',
    'Provides farmers with soil nutrient status and crop-wise fertilizer recommendations based on laboratory soil testing.',
    'Download soil health cards and locate nearby soil testing laboratories.',
    'https://soilhealth.dac.gov.in/',
    'Overuse or imbalance of urea, DAP, and micronutrients.',
    'Visit soilhealth.dac.gov.in -> Submit soil sample at your nearest Krishi Vigyan Kendra (KVK) -> Track card online.',
    'verified',
    '2025-01-15'
  ),
  (
    'mkisan',
    'Kisan Call Centre & mKisan Advisories',
    'Expert Advisory',
    'Free agricultural advisory service (Toll-Free 1800-180-1551) connecting farmers directly with agricultural graduates and scientists.',
    'Get immediate expert guidance on pest control, seed varieties, and weather alerts in local languages.',
    'https://mkisan.gov.in/',
    'Urgent crop disease questions and verified pesticide dosage guidance.',
    'Dial 1800-180-1551 from any phone (6 AM to 10 PM) or browse advisories on mkisan.gov.in.',
    'verified',
    '2025-01-15'
  ),
  (
    'agmarknet',
    'AGMARKNET (Agricultural Marketing Information)',
    'Market & Prices',
    'Ministry of Agriculture portal publishing daily wholesale mandi arrivals and modal prices across Indian states.',
    'Check historical and current wholesale prices across mandis.',
    'https://agmarknet.gov.in/',
    'Checking mandi price trends before harvesting or transporting produce.',
    'Visit agmarknet.gov.in -> Select Commodity, State, District, and Date range to inspect mandi arrivals and prices.',
    'verified',
    '2025-01-15'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Demonstration Crop Trend Snapshots (Clearly marked is_demo = TRUE)
INSERT INTO public.crop_trend_snapshots (
  state, district, reporting_period, crop_name, total_area_acres, farmer_count, area_share_pct, farmer_share_pct, popularity_index, current_rank, previous_rank, is_demo
) VALUES
  ('Punjab', 'Ludhiana', '2025-Rabi', 'Wheat', 1420.00, 185, 58.20, 74.00, 63.73, 1, 1, TRUE),
  ('Punjab', 'Ludhiana', '2025-Rabi', 'Mustard', 410.00, 72, 16.80, 28.80, 21.00, 2, 3, TRUE),
  ('Punjab', 'Ludhiana', '2025-Rabi', 'Potato', 365.00, 48, 14.96, 19.20, 16.44, 3, 2, TRUE),
  ('Punjab', 'Ludhiana', '2025-Rabi', 'Berseem Fodder', 245.00, 62, 10.04, 24.80, 15.21, 4, 4, TRUE);

-- 4. Demonstration Field Monitor Data (Clearly marked is_demo = TRUE)
INSERT INTO public.fields (id, name, crop_name, location_label, area_acres, is_demo)
VALUES
  ('00000000-0000-0000-0000-000000000101', 'Demo North Wheat Plot', 'Wheat (HD-3086)', 'Ludhiana Demo Field', 4.5, TRUE),
  ('00000000-0000-0000-0000-000000000102', 'Demo Vegetable Polyhouse', 'Tomato & Capsicum', 'Karnal Demo Plot', 1.2, TRUE)
ON CONFLICT (id) DO NOTHING;
