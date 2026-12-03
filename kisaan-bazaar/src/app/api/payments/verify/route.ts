import crypto from 'crypto';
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
    paymentId?: string;
    providerOrderId?: string;
    providerPaymentId?: string;
    signature?: string;
    simulateOutcome?: 'success' | 'failed';
  };

  if (!body.paymentId || !body.providerOrderId) {
    return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
  }

  const { data: payment } = await adminClient
    .from('payments')
    .select('*, orders(buyer_id)')
    .eq('id', body.paymentId)
    .single();

  if (!payment || (payment.orders as { buyer_id: string } | null)?.buyer_id !== authData.user.id) {
    return NextResponse.json({ error: 'Payment record not found.' }, { status: 404 });
  }

  // Prevent duplicate payment processing
  if (payment.status === 'captured') {
    return NextResponse.json({ status: 'already_captured', verified: true });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  let verified = false;

  if (secret && body.providerPaymentId && body.signature) {
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${body.providerOrderId}|${body.providerPaymentId}`)
      .digest('hex');
    verified = expected === body.signature;
  } else if (process.env.PAYMENT_MODE !== 'live' && body.simulateOutcome === 'success') {
    // Explicit sandbox-only test simulation when provider keys are not configured
    verified = true;
  }

  if (!verified || body.simulateOutcome === 'failed') {
    await adminClient
      .from('payments')
      .update({ status: 'failed', signature_verified: false, updated_at: new Date().toISOString() })
      .eq('id', payment.id);

    return NextResponse.json({ verified: false, status: 'failed', error: 'Payment verification failed.' }, { status: 400 });
  }

  await adminClient
    .from('payments')
    .update({
      status: 'captured',
      provider_payment_id: body.providerPaymentId || `sandbox_pay_${Date.now()}`,
      signature_verified: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', payment.id);

  // Sync all seller sub-orders to payment_confirmed & record sandbox settlement ledger
  const { data: subOrders } = await adminClient
    .from('seller_orders')
    .select('id, seller_id, total_amount')
    .eq('order_id', payment.order_id);

  for (const so of subOrders ?? []) {
    await adminClient
      .from('seller_orders')
      .update({ status: 'payment_confirmed', updated_at: new Date().toISOString() })
      .eq('id', so.id);

    await adminClient.from('order_status_history').insert({
      seller_order_id: so.id,
      status: 'payment_confirmed',
      changed_by: authData.user.id,
      note: 'Sandbox payment verified server-side.',
    });

    await adminClient.from('settlements').insert({
      seller_order_id: so.id,
      seller_id: so.seller_id,
      gross_amount: so.total_amount,
      commission_amount: 0,
      net_payout_amount: so.total_amount,
      status: 'sandbox_pending',
      is_sandbox: true,
    });
  }

  return NextResponse.json({ verified: true, status: 'captured', sandboxMode: true });
}
