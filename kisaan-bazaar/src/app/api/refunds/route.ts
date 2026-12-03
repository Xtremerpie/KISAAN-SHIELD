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

  const body = (await req.json()) as { sellerOrderId?: string; reason?: string };
  if (!body.sellerOrderId || !body.reason?.trim()) {
    return NextResponse.json({ error: 'Order ID and refund reason are required.' }, { status: 400 });
  }

  const { data: subOrder } = await adminClient
    .from('seller_orders')
    .select('id, order_id, buyer_id, total_amount, status')
    .eq('id', body.sellerOrderId)
    .single();

  if (!subOrder || subOrder.buyer_id !== authData.user.id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  const { data: payment } = await adminClient
    .from('payments')
    .select('id')
    .eq('order_id', subOrder.order_id)
    .maybeSingle();

  const { data: refund, error: refErr } = await adminClient
    .from('refunds')
    .insert({
      seller_order_id: subOrder.id,
      payment_id: payment?.id ?? null,
      requested_by: authData.user.id,
      amount: subOrder.total_amount,
      reason: body.reason.trim(),
      status: 'requested',
      is_sandbox: true,
    })
    .select('id, status')
    .single();

  if (refErr || !refund) {
    return NextResponse.json({ error: 'Unable to submit refund request.' }, { status: 500 });
  }

  await adminClient
    .from('seller_orders')
    .update({ status: 'refund_pending', updated_at: new Date().toISOString() })
    .eq('id', subOrder.id);

  await adminClient.from('order_status_history').insert({
    seller_order_id: subOrder.id,
    status: 'refund_pending',
    changed_by: authData.user.id,
    note: `Refund requested: ${body.reason.trim()}`,
  });

  return NextResponse.json({ refundId: refund.id, status: refund.status });
}
