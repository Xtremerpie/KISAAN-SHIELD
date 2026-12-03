import { NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const serverClient = createServerSupabase();
  const adminClient = createAdminSupabase();
  if (!serverClient || !adminClient) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const { data: authData } = await serverClient.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = (await req.json()) as {
    sellerOrderId?: string;
    productId?: string;
    rating?: number;
    comment?: string;
  };

  const rating = Number(body.rating);
  if (!body.sellerOrderId || !body.productId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Valid sellerOrderId, productId, and rating (1–5) required.' }, { status: 400 });
  }

  const { data: subOrder } = await adminClient
    .from('seller_orders')
    .select('id, buyer_id, seller_id, status')
    .eq('id', body.sellerOrderId)
    .single();

  if (!subOrder || subOrder.buyer_id !== authData.user.id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (subOrder.status !== 'completed') {
    return NextResponse.json(
      { error: 'Reviews can only be submitted after the order is Completed.' },
      { status: 400 }
    );
  }

  const { error: revErr } = await adminClient.from('reviews').insert({
    seller_order_id: subOrder.id,
    product_id: body.productId,
    seller_id: subOrder.seller_id,
    buyer_id: authData.user.id,
    rating,
    comment: body.comment?.trim() || null,
  });

  if (revErr) {
    return NextResponse.json(
      { error: 'A review has already been submitted for this order.' },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true });
}
