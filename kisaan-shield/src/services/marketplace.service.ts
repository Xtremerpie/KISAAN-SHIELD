import type {
  MarketplaceListing,
  MarketplaceOrder,
  OrderStatus,
} from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const DEMO_LISTINGS: MarketplaceListing[] = [
  {
    id: 'demo-listing-1',
    seller_id: 'demo-farmer-001',
    seller_name: 'Gurpreet Singh (Demo Seller)',
    crop_name: 'Wheat (Sharbati / HD-3086)',
    variety: 'HD-3086',
    category: 'Grains',
    total_quantity: 45,
    available_quantity: 38,
    price_per_unit: 2550,
    unit: 'quintal',
    state: 'Punjab',
    district: 'Ludhiana',
    harvest_date: '2025-04-12',
    description: 'Clean, sun-dried graded wheat stored in moisture-free bags. Available for farm-gate inspection.',
    is_active: true,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
  },
  {
    id: 'demo-listing-2',
    seller_id: 'demo-farmer-002',
    seller_name: 'Harjinder Kaur (Demo Seller)',
    crop_name: 'Basmati Paddy (PB-1121)',
    variety: 'Pusa Basmati 1121',
    category: 'Grains',
    total_quantity: 30,
    available_quantity: 22,
    price_per_unit: 4200,
    unit: 'quintal',
    state: 'Punjab',
    district: 'Amritsar',
    harvest_date: '2024-11-05',
    description: 'Aromatic long-grain Basmati grown with Soil Health Card balanced nutrition.',
    is_active: true,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
  },
  {
    id: 'demo-listing-3',
    seller_id: 'demo-farmer-004',
    seller_name: 'Suresh Patil (Demo Seller)',
    crop_name: 'Red Onion',
    variety: 'Bhima Shakti',
    category: 'Vegetables',
    total_quantity: 800,
    available_quantity: 650,
    price_per_unit: 28,
    unit: 'kg',
    state: 'Maharashtra',
    district: 'Nashik',
    harvest_date: '2025-02-18',
    description: 'Uniform medium-to-large red onions cured for shelf stability.',
    is_active: true,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
  },
  {
    id: 'demo-listing-4',
    seller_id: 'demo-farmer-005',
    seller_name: 'Mahendra Yadav (Demo Seller)',
    crop_name: 'Yellow Mustard (Sarson)',
    variety: 'RH-749',
    category: 'Oilseeds',
    total_quantity: 18,
    available_quantity: 15,
    price_per_unit: 6100,
    unit: 'quintal',
    state: 'Haryana',
    district: 'Karnal',
    harvest_date: '2025-03-10',
    description: 'High oil-content mustard seed suitable for cold-pressed kacchi ghani mills.',
    is_active: true,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];

export const DEMO_ORDERS: MarketplaceOrder[] = [
  {
    id: 'demo-order-101',
    buyer_id: 'demo-farmer-001',
    buyer_name: 'Demo Buyer',
    seller_id: 'demo-farmer-002',
    seller_name: 'Harjinder Kaur (Demo Seller)',
    status: 'preparing',
    total_amount: 8400,
    buyer_notes: 'Demonstration order — sample pickup inquiry at Amritsar mandi.',
    is_demo_order: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
    items: [
      {
        id: 'item-1',
        listing_id: 'demo-listing-2',
        crop_name: 'Basmati Paddy (PB-1121)',
        quantity: 2,
        unit: 'quintal',
        unit_price: 4200,
      },
    ],
  },
];

export async function fetchMarketplaceListings(): Promise<{
  listings: MarketplaceListing[];
  isDemo: boolean;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('marketplace_listings')
      .select('*, profiles:seller_id(full_name)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      const mapped: MarketplaceListing[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        seller_id: String(row.seller_id),
        seller_name: ((row.profiles as { full_name?: string } | null)?.full_name) ?? 'Farmer Seller',
        crop_name: String(row.crop_name),
        variety: (row.variety as string | null) ?? null,
        category: String(row.category),
        total_quantity: Number(row.total_quantity),
        available_quantity: Number(row.available_quantity),
        price_per_unit: Number(row.price_per_unit),
        unit: String(row.unit),
        state: String(row.state),
        district: String(row.district),
        harvest_date: (row.harvest_date as string | null) ?? null,
        description: (row.description as string | null) ?? null,
        image_url: (row.image_url as string | null) ?? null,
        is_active: Boolean(row.is_active),
        is_demo: Boolean(row.is_demo),
        created_at: String(row.created_at),
      }));
      return { listings: mapped, isDemo: false };
    }
  }
  return { listings: DEMO_LISTINGS, isDemo: true };
}

export async function createListing(payload: {
  sellerId: string;
  cropName: string;
  variety?: string;
  category: string;
  totalQuantity: number;
  pricePerUnit: number;
  unit: string;
  state: string;
  district: string;
  harvestDate?: string;
  description?: string;
  imageUrl?: string;
}): Promise<MarketplaceListing | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('marketplace_listings')
    .insert({
      seller_id: payload.sellerId,
      crop_name: payload.cropName,
      variety: payload.variety || null,
      category: payload.category,
      total_quantity: payload.totalQuantity,
      available_quantity: payload.totalQuantity,
      price_per_unit: payload.pricePerUnit,
      unit: payload.unit,
      state: payload.state,
      district: payload.district,
      harvest_date: payload.harvestDate || null,
      description: payload.description || null,
      image_url: payload.imageUrl || null,
      is_active: true,
      is_demo: false,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    ...data,
    seller_name: 'You',
  } as MarketplaceListing;
}

export async function deleteListing(listingId: string, sellerId: string) {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase
    .from('marketplace_listings')
    .delete()
    .eq('id', listingId)
    .eq('seller_id', sellerId);
  if (error) throw error;
}

export async function uploadProduceImage(userId: string, file: File): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const ext = file.name.split('.').pop() || 'jpg';
  const filePath = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('produce-images').upload(filePath, file);
  if (error) return null;
  const { data } = supabase.storage.from('produce-images').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function placeDemoOrderInSupabase(payload: {
  buyerId: string;
  sellerId: string;
  notes?: string;
  items: Array<{ listingId: string; cropName: string; quantity: number; unit: string; unitPrice: number }>;
}): Promise<MarketplaceOrder | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const totalAmount = payload.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const { data: order, error } = await supabase
    .from('marketplace_orders')
    .insert({
      buyer_id: payload.buyerId,
      seller_id: payload.sellerId,
      status: 'pending',
      total_amount: totalAmount,
      buyer_notes: payload.notes || null,
      is_demo_order: true,
    })
    .select('*')
    .single();

  if (error || !order) throw error;

  const orderItems = payload.items.map((item) => ({
    order_id: order.id,
    listing_id: item.listingId,
    crop_name: item.cropName,
    quantity: item.quantity,
    unit: item.unit,
    unit_price: item.unitPrice,
  }));

  await supabase.from('marketplace_order_items').insert(orderItems);
  return {
    ...(order as MarketplaceOrder),
    items: orderItems.map((it, idx) => ({ id: `${order.id}-${idx}`, ...it })),
  };
}

export async function fetchUserOrders(userId: string): Promise<{
  orders: MarketplaceOrder[];
  isDemo: boolean;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('marketplace_orders')
      .select('*, marketplace_order_items(*)')
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const mapped: MarketplaceOrder[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        buyer_id: String(row.buyer_id),
        seller_id: String(row.seller_id),
        status: row.status as OrderStatus,
        total_amount: Number(row.total_amount),
        buyer_notes: (row.buyer_notes as string | null) ?? null,
        is_demo_order: Boolean(row.is_demo_order),
        created_at: String(row.created_at),
        items: (row.marketplace_order_items as MarketplaceOrder['items']) ?? [],
      }));
      return { orders: mapped, isDemo: false };
    }
  }
  return { orders: DEMO_ORDERS, isDemo: true };
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase
    .from('marketplace_orders')
    .update({ status })
    .eq('id', orderId);
  if (error) throw error;
}
