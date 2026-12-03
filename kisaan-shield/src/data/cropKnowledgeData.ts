export type GrowthPhase = 'idle' | 'sowing' | 'vegetative' | 'flowering' | 'harvest';

export interface CropGuide {
  id: string;
  name: { en: string; hi: string; pa: string };
  category: 'Cereal' | 'Oilseed' | 'Fibre' | 'Vegetable' | 'Pulse';
  season: 'Rabi' | 'Kharif' | 'Zaid';
  majorStates: string[];
  sowingWindow: string;
  harvestWindow: string;
  durationDays: number;
  expectedYieldQuintalPerAcre: number;
  soilType: string;
  phMin: number;
  phMax: number;
  tempMinC: number;
  tempMaxC: number;
  npkKgPerAcre: { n: number; p: number; k: number };
  waterTotalMm: number;
  waterStages: { stage: string; mm: number }[];
  // 12 months (Jan=0 .. Dec=11)
  monthlyTimeline: GrowthPhase[];
  mspLabel: string;
  mspSource: string;
  mspHistory: { year: string; price: number }[];
  irrigationGuide: string;
  fertilizerGuide: string;
  diseases: { name: string; symptom: string; safeAction: string }[];
  equipment: string[];
  summary: { en: string; hi: string; pa: string };
}

export const CROP_KNOWLEDGE_DATA: CropGuide[] = [
  {
    id: 'wheat',
    name: { en: 'Wheat', hi: 'गेहूँ', pa: 'ਕਣਕ' },
    category: 'Cereal',
    season: 'Rabi',
    majorStates: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan'],
    sowingWindow: 'Late October – November',
    harvestWindow: 'April',
    durationDays: 145,
    expectedYieldQuintalPerAcre: 20,
    soilType: 'Well-drained clay loam or sandy loam',
    phMin: 6.0,
    phMax: 7.5,
    tempMinC: 12,
    tempMaxC: 25,
    npkKgPerAcre: { n: 50, p: 25, k: 12 },
    waterTotalMm: 450,
    waterStages: [
      { stage: 'CRI (21d)', mm: 85 },
      { stage: 'Tillering', mm: 95 },
      { stage: 'Jointing', mm: 110 },
      { stage: 'Flowering/Grain', mm: 160 },
    ],
    monthlyTimeline: [
      'vegetative', 'vegetative', 'flowering', 'harvest',
      'idle', 'idle', 'idle', 'idle',
      'idle', 'sowing', 'sowing', 'vegetative',
    ],
    mspLabel: 'MSP 2025-26 RMS: ₹2,425 / quintal',
    mspSource: 'CACP / Govt. of India Official Rabi MSP Notification',
    mspHistory: [
      { year: '2022-23', price: 2125 },
      { year: '2023-24', price: 2275 },
      { year: '2024-25', price: 2425 },
    ],
    irrigationGuide:
      '4–6 irrigations; Crown Root Initiation (20–25 days after sowing) and flowering/milking are the most critical stages.',
    fertilizerGuide:
      'Apply full Phosphorus (DAP) and Potash at sowing; split Nitrogen (Urea) at sowing, first irrigation, and second irrigation based on Soil Health Card.',
    diseases: [
      {
        name: 'Yellow Rust (Stripe Rust)',
        symptom: 'Yellow powdery stripes appearing in rows on leaves during cool humid weather.',
        safeAction: 'Grow resistant varieties (e.g., PBW/HD series) and consult local KVK before any fungicide spray.',
      },
      {
        name: 'Aphids (Chepa)',
        symptom: 'Small green insects clustering on earheads sucking plant sap.',
        safeAction: 'Monitor threshold (>10 aphids/earhead) and seek KVK guidance before chemical control.',
      },
    ],
    equipment: ['Happy Seeder / Super Seeder', 'Zero-Till Seed Drill', 'Combine Harvester'],
    summary: {
      en: 'Primary Rabi food grain across North & Central India thriving in cool winters and bright ripening springs.',
      hi: 'उत्तर और मध्य भारत की प्रमुख रबी फसल, जो ठंडी सर्दियों और साफ वसंत में अच्छी पैदावार देती है।',
      pa: 'ਉੱਤਰੀ ਅਤੇ ਮੱਧ ਭਾਰਤ ਦੀ ਮੁੱਖ ਹਾੜ੍ਹੀ ਫ਼ਸਲ ਜੋ ਠੰਢੀ ਸਰਦੀ ਵਿੱਚ ਵਧੀਆ ਝਾੜ ਦਿੰਦੀ ਹੈ।',
    },
  },
  {
    id: 'paddy',
    name: { en: 'Paddy (Rice)', hi: 'धान', pa: 'ਝੋਨਾ' },
    category: 'Cereal',
    season: 'Kharif',
    majorStates: ['Punjab', 'Haryana', 'Uttar Pradesh', 'West Bengal', 'Bihar'],
    sowingWindow: 'June – July',
    harvestWindow: 'October – November',
    durationDays: 135,
    expectedYieldQuintalPerAcre: 26,
    soilType: 'Clay loam with good water-holding capacity',
    phMin: 5.5,
    phMax: 7.5,
    tempMinC: 21,
    tempMaxC: 35,
    npkKgPerAcre: { n: 52, p: 12, k: 12 },
    waterTotalMm: 1200,
    waterStages: [
      { stage: 'Nursery/Transplant', mm: 220 },
      { stage: 'Active Tillering', mm: 340 },
      { stage: 'Panicle Initiation', mm: 380 },
      { stage: 'Grain Filling', mm: 260 },
    ],
    monthlyTimeline: [
      'idle', 'idle', 'idle', 'idle',
      'sowing', 'sowing', 'vegetative', 'vegetative',
      'flowering', 'harvest', 'harvest', 'idle',
    ],
    mspLabel: 'MSP 2024-25 KMS (Common): ₹2,300 / quintal',
    mspSource: 'Govt. of India Kharif MSP Notification',
    mspHistory: [
      { year: '2022-23', price: 2040 },
      { year: '2023-24', price: 2183 },
      { year: '2024-25', price: 2300 },
    ],
    irrigationGuide:
      'Use Alternate Wetting and Drying (AWD) and Leaf Colour Chart / tensiometer to save 20–30% groundwater after initial 2 weeks.',
    fertilizerGuide:
      'Use Leaf Colour Chart (LCC) for split Urea application; apply Zinc Sulphate if Khaira deficiency appears.',
    diseases: [
      {
        name: 'Rice Blast',
        symptom: 'Spindle-shaped spots with grey centres and brown margins on leaves and neck.',
        safeAction: 'Avoid excess nitrogen; use certified treated seed and consult agricultural officer.',
      },
      {
        name: 'Brown Plant Hopper (BPH)',
        symptom: 'Circular patches of yellowing and drying plants ("hopper burn") near water line.',
        safeAction: 'Drain standing water periodically and consult KVK for recommended integrated pest management.',
      },
    ],
    equipment: ['Laser Land Leveller', 'Direct Seeded Rice (DSR) Drill', 'Paddy Transplanter'],
    summary: {
      en: 'Major Kharif staple crop; Direct Seeded Rice (DSR) and Laser Land Levelling reduce groundwater usage significantly.',
      hi: 'प्रमुख खरीफ फसल; सीधी बुवाई (DSR) और लेज़र लेवलिंग से भूजल की बड़ी बचत होती है।',
      pa: 'ਮੁੱਖ ਸਾਉਣੀ ਫ਼ਸਲ; ਸਿੱਧੀ ਬਿਜਾਈ (DSR) ਅਤੇ ਲੇਜ਼ਰ ਕਰਾਹੇ ਨਾਲ ਜ਼ਮੀਨੀ ਪਾਣੀ ਦੀ ਵੱਡੀ ਬਚਤ ਹੁੰਦੀ ਹੈ।',
    },
  },
  {
    id: 'mustard',
    name: { en: 'Mustard (Sarson)', hi: 'सरसों', pa: 'ਸਰ੍ਹੋਂ' },
    category: 'Oilseed',
    season: 'Rabi',
    majorStates: ['Rajasthan', 'Haryana', 'Madhya Pradesh', 'Uttar Pradesh', 'Punjab'],
    sowingWindow: 'October',
    harvestWindow: 'February – March',
    durationDays: 125,
    expectedYieldQuintalPerAcre: 8.5,
    soilType: 'Light to medium loam, well-drained',
    phMin: 6.0,
    phMax: 8.0,
    tempMinC: 10,
    tempMaxC: 26,
    npkKgPerAcre: { n: 32, p: 16, k: 10 },
    waterTotalMm: 260,
    waterStages: [
      { stage: 'Pre-Sowing', mm: 60 },
      { stage: 'Vegetative (30d)', mm: 75 },
      { stage: 'Flowering', mm: 75 },
      { stage: 'Pod Filling', mm: 50 },
    ],
    monthlyTimeline: [
      'flowering', 'harvest', 'harvest', 'idle',
      'idle', 'idle', 'idle', 'idle',
      'sowing', 'sowing', 'vegetative', 'vegetative',
    ],
    mspLabel: 'MSP 2025-26 RMS: ₹5,950 / quintal',
    mspSource: 'CACP / Govt. of India Official Rabi MSP Notification',
    mspHistory: [
      { year: '2022-23', price: 5450 },
      { year: '2023-24', price: 5650 },
      { year: '2024-25', price: 5950 },
    ],
    irrigationGuide:
      'Low-water crop requiring only 2–3 irrigations; flowering and pod-formation stages are critical.',
    fertilizerGuide:
      'Sulphur (e.g., Gypsum or SSP) improves oil content alongside balanced N and P.',
    diseases: [
      {
        name: 'Mustard Aphid (Chepa)',
        symptom: 'Dense colonies of green-yellow aphids on flower stalks causing curled pods.',
        safeAction: 'Timely October sowing helps escape peak aphid attack; use yellow sticky traps and seek KVK guidance.',
      },
      {
        name: 'Alternaria Blight',
        symptom: 'Dark concentric ring spots on lower leaves and siliquae.',
        safeAction: 'Ensure proper plant spacing and crop rotation; verify treatments with extension services.',
      },
    ],
    equipment: ['Seed-cum-Fertilizer Drill', 'Knapsack Sprayer', 'Multicrop Thresher'],
    summary: {
      en: 'High-value water-saving Rabi oilseed crop well suited for crop diversification in semi-arid and irrigated belts.',
      hi: 'कम पानी वाली लाभकारी रबी तिलहन फसल, जो फसल विविधीकरण के लिए उपयुक्त है।',
      pa: 'ਘੱਟ ਪਾਣੀ ਵਾਲੀ ਲਾਹੇਵੰਦ ਹਾੜ੍ਹੀ ਤੇਲ-ਬੀਜ ਫ਼ਸਲ ਜੋ ਫ਼ਸਲੀ ਵੰਨ-ਸੁਵੰਨਤਾ ਲਈ ਵਧੀਆ ਹੈ।',
    },
  },
  {
    id: 'cotton',
    name: { en: 'Cotton (Narma)', hi: 'कपास (नरमा)', pa: 'ਨਰਮਾ (ਕਪਾਹ)' },
    category: 'Fibre',
    season: 'Kharif',
    majorStates: ['Gujarat', 'Maharashtra', 'Punjab', 'Haryana', 'Rajasthan'],
    sowingWindow: 'April – May',
    harvestWindow: 'October – December',
    durationDays: 175,
    expectedYieldQuintalPerAcre: 10,
    soilType: 'Deep black cotton soil or sandy loam',
    phMin: 6.5,
    phMax: 8.2,
    tempMinC: 21,
    tempMaxC: 38,
    npkKgPerAcre: { n: 45, p: 20, k: 20 },
    waterTotalMm: 650,
    waterStages: [
      { stage: 'Establishment', mm: 110 },
      { stage: 'Squaring', mm: 170 },
      { stage: 'Flowering', mm: 220 },
      { stage: 'Boll Opening', mm: 150 },
    ],
    monthlyTimeline: [
      'idle', 'idle', 'idle', 'sowing',
      'sowing', 'vegetative', 'vegetative', 'flowering',
      'flowering', 'harvest', 'harvest', 'harvest',
    ],
    mspLabel: 'MSP 2024-25 KMS (Medium Staple): ₹7,121 / quintal',
    mspSource: 'Govt. of India Kharif MSP Notification',
    mspHistory: [
      { year: '2022-23', price: 6080 },
      { year: '2023-24', price: 6620 },
      { year: '2024-25', price: 7121 },
    ],
    irrigationGuide:
      'Avoid waterlogging! First irrigation 4–6 weeks after sowing; drip irrigation boosts boll retention and saves water.',
    fertilizerGuide:
      'Apply Nitrogen in 2–3 splits up to flowering; avoid late nitrogen which attracts sucking pests.',
    diseases: [
      {
        name: 'Whitefly & Pink Bollworm',
        symptom: 'Honeydew/sooty mould on leaves (whitefly) or rosetted flowers & damaged bolls (pink bollworm).',
        safeAction: 'Install pheromone traps (2/acre), clear old cotton sticks promptly, and follow state agricultural university IPM schedule.',
      },
    ],
    equipment: ['Cotton Planter', 'Drip Irrigation Kit', 'Pheromone Traps'],
    summary: {
      en: 'Important commercial Kharif fibre crop; integrated pest monitoring with pheromone traps protects boll quality.',
      hi: 'प्रमुख नकदी खरीफ रेशा फसल; फेरोमोन ट्रैप से गुलाबी सुंडी की निगरानी बेहद जरूरी है।',
      pa: 'ਮੁੱਖ ਨਕਦੀ ਸਾਉਣੀ ਫ਼ਸਲ; ਫੈਰੋਮੋਨ ਟਰੈਪਾਂ ਨਾਲ ਗੁਲਾਬੀ ਸੁੰਡੀ ਦੀ ਨਿਗਰਾਨੀ ਬਹੁਤ ਜ਼ਰੂਰੀ ਹੈ।',
    },
  },
  {
    id: 'maize',
    name: { en: 'Maize (Makka)', hi: 'मक्का', pa: 'ਮੱਕੀ' },
    category: 'Cereal',
    season: 'Kharif',
    majorStates: ['Madhya Pradesh', 'Maharashtra', 'Bihar', 'Punjab', 'Uttar Pradesh'],
    sowingWindow: 'June – July',
    harvestWindow: 'September – October',
    durationDays: 105,
    expectedYieldQuintalPerAcre: 22,
    soilType: 'Well-drained fertile sandy loam to clay loam',
    phMin: 5.8,
    phMax: 7.5,
    tempMinC: 18,
    tempMaxC: 34,
    npkKgPerAcre: { n: 50, p: 24, k: 16 },
    waterTotalMm: 500,
    waterStages: [
      { stage: 'Knee-High', mm: 110 },
      { stage: 'Tasseling', mm: 160 },
      { stage: 'Silking', mm: 150 },
      { stage: 'Grain Fill', mm: 80 },
    ],
    monthlyTimeline: [
      'idle', 'idle', 'idle', 'idle',
      'idle', 'sowing', 'vegetative', 'flowering',
      'harvest', 'harvest', 'idle', 'idle',
    ],
    mspLabel: 'MSP 2024-25 KMS: ₹2,225 / quintal',
    mspSource: 'Govt. of India Kharif MSP Notification',
    mspHistory: [
      { year: '2022-23', price: 1962 },
      { year: '2023-24', price: 2090 },
      { year: '2024-25', price: 2225 },
    ],
    irrigationGuide:
      'Requires good drainage—standing water harms maize. Tasseling and silking are most moisture-sensitive.',
    fertilizerGuide:
      'Split Nitrogen into basal, knee-high, and pre-tasseling doses.',
    diseases: [
      {
        name: 'Fall Armyworm',
        symptom: 'Ragged shot-holes in whorl leaves and sawdust-like frass.',
        safeAction: 'Inspect whorls early; use recommended bio-pesticides or consult KVK before spraying.',
      },
    ],
    equipment: ['Ridge Planter', 'Maize Sheller', 'Silage Chopper'],
    summary: {
      en: 'Fast-maturing Kharif cereal requiring less than half the water of paddy, ideal for sustainable diversification.',
      hi: 'कम समय और धान से आधे से कम पानी में पकने वाली खरीफ फसल, फसल बदलाव के लिए उत्तम।',
      pa: 'ਝੋਨੇ ਨਾਲੋਂ ਅੱਧੇ ਤੋਂ ਵੀ ਘੱਟ ਪਾਣੀ ਵਿੱਚ ਪੱਕਣ ਵਾਲੀ ਸਾਉਣੀ ਫ਼ਸਲ, ਫ਼ਸਲੀ ਬਦਲਾਅ ਲਈ ਉੱਤਮ।',
    },
  },
  {
    id: 'potato',
    name: { en: 'Potato', hi: 'आलू', pa: 'ਆਲੂ' },
    category: 'Vegetable',
    season: 'Rabi',
    majorStates: ['Uttar Pradesh', 'West Bengal', 'Bihar', 'Punjab', 'Gujarat'],
    sowingWindow: 'October – November',
    harvestWindow: 'January – March',
    durationDays: 95,
    expectedYieldQuintalPerAcre: 105,
    soilType: 'Loose friable sandy loam rich in organic matter',
    phMin: 5.5,
    phMax: 7.0,
    tempMinC: 14,
    tempMaxC: 24,
    npkKgPerAcre: { n: 65, p: 32, k: 45 },
    waterTotalMm: 420,
    waterStages: [
      { stage: 'Sprouting', mm: 80 },
      { stage: 'Stolonization', mm: 110 },
      { stage: 'Tuber Bulking', mm: 160 },
      { stage: 'Maturation', mm: 70 },
    ],
    monthlyTimeline: [
      'flowering', 'harvest', 'harvest', 'idle',
      'idle', 'idle', 'idle', 'idle',
      'idle', 'sowing', 'vegetative', 'flowering',
    ],
    mspLabel: 'Market-driven crop (No Central MSP; demo benchmark ₹1,100–1,400/q)',
    mspSource: 'Sample Exhibition Market Benchmark (check AGMARKNET for live mandi rates)',
    mspHistory: [
      { year: '2022-23', price: 1050 },
      { year: '2023-24', price: 1200 },
      { year: '2024-25', price: 1350 },
    ],
    irrigationGuide:
      'Light, frequent ridge irrigation keeps soil moist without waterlogging tubers.',
    fertilizerGuide:
      'High Potash requirement improves tuber size, skin finish, and cold-storage life.',
    diseases: [
      {
        name: 'Late Blight',
        symptom: 'Water-soaked dark patches on leaves with white cottony growth underneath in foggy weather.',
        safeAction: 'Monitor weather alerts during winter fog; use disease-free seed tubers and consult KVK.',
      },
    ],
    equipment: ['Potato Planter', 'Ridger / Earthing-up Tool', 'Potato Digger'],
    summary: {
      en: 'High-yield winter vegetable crop sensitive to frost and winter fog blight; thrives on potassium-rich loose loam.',
      hi: 'सर्दियों की उच्च उपज वाली सब्ज़ी फसल, जो पाला और झुलसा रोग के प्रति संवेदनशील है।',
      pa: 'ਸਰਦੀਆਂ ਦੀ ਵੱਧ ਝਾੜ ਵਾਲੀ ਸਬਜ਼ੀ ਫ਼ਸਲ; ਪੋਟਾਸ਼ ਅਤੇ ਢਿੱਲੀ ਮਿੱਟੀ ਵਿੱਚ ਵਧੀਆ ਹੁੰਦੀ ਹੈ।',
    },
  },
];
