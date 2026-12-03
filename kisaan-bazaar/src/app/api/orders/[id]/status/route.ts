import { NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';
import type { SellerOrderStatus } from '@/lib/types';

const SELLER_ALLOWED_TRANSITIONS: Record<string, SellerOrderStatus[]> = {
  order_placed: ['accepted_by_farmer', 'cancelled'],
  payment_pending: ['cancelled'],
  payment_confirmed: ['accepted_by_farmer', 'cancelled'],
  accepted_by_farmer: ['preparing', 'cancelled'],
  preparing: ['ready_for_pickup', 'shipped'],
  ready_for_pickup: ['completed'],
  shipped: ['delivered'],
  delivered: ['completed'],
};

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  const serverClient = createServerSupabase();
  const adminClient = createAdminSupabase();
  if (!serverClient || !adminClient) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const { data: authData } = await serverClient.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = (await req.json()) as { status?: SellerOrderStatus; note?: string };
  const nextStatus = body.status;
  if (!nextStatus) {
    return NextResponse.json({ error: 'Target status is required.' }, { status: 400 });
  }

  const { data: subOrder } = await adminClient
    .from('seller_orders')
    .select('*, seller_profiles(user_id)')
    .eq('id', context.params.id)
    .single();

  if (!subOrder) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  const sellerUserId = (subOrder.seller_profiles as { user_id: string } | null)?.user_id;
  const isSeller = sellerUserId === authData.user.id;
  const isBuyer = subOrder.buyer_id === authData.user.id;
  const { data: adminRole } = await adminClient
    .from('user_roles')
    .select('id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin')
    .maybeSingle();
  const isAdmin = Boolean(adminRole);

  if (!isSeller && !isBuyer && !isAdmin) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  // Enforce authorized transitions
  if (isBuyer && !isSeller && !isAdmin) {
    const canBuyerCancel =
      nextStatus === 'cancelled' &&
      ['order_placed', 'payment_pending', 'payment_confirmed', 'accepted_by_farmer'].includes(subOrder.status);
    const canBuyerConfirmDelivery =
      nextStatus === 'completed' && subOrder.status === 'delivered';
    if (!canBuyerCancel && !canBuyerConfirmDelivery) {
      return NextResponse.json({ error: 'Buyers cannot perform this status transition.' }, { status: 403 });
    }
  } else if (isSeller && !isAdmin) {
    const allowed = SELLER_ALLOWED_TRANSITIONS[subOrder.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      return NextResponse.json(
        { error: `Invalid transition from ${subOrder.status} to ${nextStatus}.` },
        { status: 400 }
      );
    }
  }

  await adminClient
    .from('seller_orders')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', subOrder.id);

  await adminClient.from('order_status_history').insert({
    seller_order_id: subOrder.id,
    status: nextStatus,
    changed_by: authData.user.id,
    note: body.note?.trim() || null,
  });

  await adminClient.from('audit_logs').insert({
    actor_id: authData.user.id,
    action: 'seller_order_status_changed',
    entity_type: 'seller_order',
    entity_id: subOrder.id,
    metadata: { from: subOrder.status, to: nextStatus },
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}
