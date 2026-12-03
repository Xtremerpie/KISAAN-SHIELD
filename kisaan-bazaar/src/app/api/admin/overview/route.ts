import { NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

export async function GET() {
  const serverClient = createServerSupabase();
  const adminClient = createAdminSupabase();
  if (!serverClient || !adminClient) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const { data: authData } = await serverClient.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  // Strict server-side admin check
  const { data: roleRow } = await adminClient
    .from('user_roles')
    .select('id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (!roleRow) {
    return NextResponse.json({ error: 'Forbidden: Administrator role required.' }, { status: 403 });
  }

  const [
    { data: profiles },
    { data: sellers },
    { data: products },
    { data: categories },
    { data: orders },
    { data: payments },
    { data: settlements },
    { data: complaints },
  ] = await Promise.all([
    adminClient.from('profiles').select('id, full_name, state, district, is_suspended, created_at').limit(100),
    adminClient.from('seller_profiles').select('*').order('created_at', { ascending: false }).limit(100),
    adminClient.from('products').select('id, title, crop_type, listing_status, price_per_unit, unit, state, district').order('created_at', { ascending: false }).limit(100),
    adminClient.from('categories').select('*').order('display_order', { ascending: true }),
    adminClient.from('seller_orders').select('id, status, total_amount, is_sandbox, created_at').order('created_at', { ascending: false }).limit(100),
    adminClient.from('payments').select('id, provider, amount_paise, status, is_sandbox, created_at').order('created_at', { ascending: false }).limit(100),
    adminClient.from('settlements').select('*').order('created_at', { ascending: false }).limit(100),
    adminClient.from('complaints').select('*').order('created_at', { ascending: false }).limit(100),
  ]);

  return NextResponse.json({
    profiles: profiles ?? [],
    sellers: sellers ?? [],
    products: products ?? [],
    categories: categories ?? [],
    orders: orders ?? [],
    payments: payments ?? [],
    settlements: settlements ?? [],
    complaints: complaints ?? [],
  });
}
