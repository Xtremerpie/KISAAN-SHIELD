// Vercel Serverless Function: /api/bazaar-listings
// Fetches ONLY public published listings from KISAAN BAZAAR's Supabase tables (no private user data).

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-project-id')) {
    return res.status(503).json({
      available: false,
      status: 'UNAVAILABLE',
      error: 'Supabase is not configured to load live KISAAN BAZAAR listings.',
      listings: [],
    });
  }

  try {
    const queryUrl = `${supabaseUrl}/rest/v1/products?select=id,slug,title,crop_type,variety,unit,price_per_unit,state,district,availability_status,product_images(image_url,is_cover),product_inventory(available_qty),seller_profiles(farmer_business_name,verification_status)&listing_status=eq.published&order=created_at.desc&limit=6`;

    const response = await fetch(queryUrl, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return res.status(502).json({
        available: false,
        status: 'UNAVAILABLE',
        error: 'KISAAN BAZAAR listings table is unavailable or not yet migrated.',
        listings: [],
      });
    }

    const rows = (await response.json()) as Array<Record<string, unknown>>;
    return res.status(200).json({
      available: true,
      status: 'LIVE',
      lastUpdated: new Date().toISOString(),
      listings: rows.map((r) => {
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
    });
  } catch {
    return res.status(503).json({
      available: false,
      status: 'UNAVAILABLE',
      error: 'Unable to reach KISAAN BAZAAR public product feed.',
      listings: [],
    });
  }
}
