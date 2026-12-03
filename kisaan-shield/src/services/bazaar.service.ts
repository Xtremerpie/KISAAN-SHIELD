import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface PublicBazaarListing {
  id: string;
  slug: string;
  title: string;
  cropType: string;
  unit: string;
  pricePerUnit: number;
  state: string;
  district: string;
  availableQty: number;
  coverImage: string | null;
  sellerName: string;
  sellerVerification: string;
}

export interface BazaarFeedResult {
  status: 'LIVE' | 'UNAVAILABLE';
  lastUpdated: string;
  listings: PublicBazaarListing[];
  error?: string;
}

export async function fetchPublicBazaarListings(): Promise<BazaarFeedResult> {
  try {
    const res = await fetch('/api/bazaar-listings', { signal: AbortSignal.timeout(8000) });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as BazaarFeedResult;
      return data;
    }
  } catch {
    // Fallback to direct public Supabase query during local `npm run dev`
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .select(
        'id, slug, title, crop_type, unit, price_per_unit, state, district, product_images(image_url, is_cover), product_inventory(available_qty), seller_profiles(farmer_business_name, verification_status)'
      )
      .eq('listing_status', 'published')
      .order('created_at', { ascending: false })
      .limit(6);

    if (!error && data) {
      return {
        status: 'LIVE',
        lastUpdated: new Date().toISOString(),
        listings: data.map((r: Record<string, unknown>) => {
          const imgs = (r.product_images as Array<{ image_url: string; is_cover: boolean }>) ?? [];
          const cover = imgs.find((i) => i.is_cover)?.image_url ?? imgs[0]?.image_url ?? null;
          const inv = r.product_inventory as { available_qty?: number } | Array<{ available_qty?: number }> | null;
          const qty = Array.isArray(inv) ? Number(inv[0]?.available_qty ?? 0) : Number(inv?.available_qty ?? 0);
          const seller = r.seller_profiles as { farmer_business_name?: string; verification_status?: string } | null;
          return {
            id: String(r.id),
            slug: String(r.slug),
            title: String(r.title),
            cropType: String(r.crop_type),
            unit: String(r.unit),
            pricePerUnit: Number(r.price_per_unit),
            state: String(r.state),
            district: String(r.district),
            availableQty: qty,
            coverImage: cover,
            sellerName: seller?.farmer_business_name ?? 'Farmer Seller',
            sellerVerification: seller?.verification_status ?? 'unverified',
          };
        }),
      };
    }
  }

  return {
    status: 'UNAVAILABLE',
    lastUpdated: new Date().toISOString(),
    listings: [],
    error: 'Connect shared Supabase credentials & KISAAN BAZAAR schema to preview live marketplace listings here.',
  };
}
