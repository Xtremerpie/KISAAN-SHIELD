-- ============================================================================
-- KISAAN BAZAAR — Seed Default Categories
-- ============================================================================

INSERT INTO public.categories (slug, name_en, name_hi, name_pa, description, display_order)
VALUES
  ('wheat', 'Wheat', 'गेहूँ', 'ਕਣਕ', 'Sharbati, Lokwan, HD varieties & milling wheat', 1),
  ('rice', 'Rice', 'चावल / धान', 'ਚੌਲ / ਝੋਨਾ', 'Basmati, non-Basmati & parboiled rice', 2),
  ('maize', 'Maize', 'मक्का', 'ਮੱਕੀ', 'Yellow & white grain maize, sweet corn', 3),
  ('pulses', 'Pulses', 'दालें', 'ਦਾਲਾਂ', 'Moong, Chana, Tur, Masoor & Urad', 4),
  ('vegetables', 'Vegetables', 'सब्ज़ियाँ', 'ਸਬਜ਼ੀਆਂ', 'Fresh potatoes, onions, tomatoes & seasonal produce', 5),
  ('fruits', 'Fruits', 'फल', 'ਫਲ', 'Kinnow, mango, guava, pomegranate & orchard produce', 6),
  ('oilseeds', 'Oilseeds', 'तिलहन', 'ਤੇਲ-ਬੀਜ', 'Mustard, groundnut, soybean & sunflower', 7),
  ('spices', 'Spices', 'मसाले', 'ਮਸਾਲੇ', 'Turmeric, chilli, cumin, coriander & ginger', 8),
  ('seeds', 'Seeds', 'बीज', 'ਬੀਜ', 'Certified agricultural seeds & planting material', 9),
  ('other-agricultural-products', 'Other Agricultural Products', 'अन्य कृषि उत्पाद', 'ਹੋਰ ਖੇਤੀ ਉਤਪਾਦ', 'Honey, jaggery, fodder & farm-gate products', 10)
ON CONFLICT (slug) DO NOTHING;
