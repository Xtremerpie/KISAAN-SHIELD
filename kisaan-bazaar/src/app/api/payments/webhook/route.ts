import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const adminClient = createAdminSupabase();
  if (!adminClient) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const rawBody = await req.text();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers.get('x-razorpay-signature');

  if (!webhookSecret || !signature) {
    return NextResponse.json({ error: 'Webhook signature missing or secret unconfigured.' }, { status: 400 });
  }

  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  if (expected !== signature) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    id?: string;
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };

  const eventId = event.id || `${event.event}-${Date.now()}`;

  // Idempotency guard against duplicate webhook delivery
  const { data: existingEvent } = await adminClient
    .from('payment_events')
    .select('id')
    .eq('provider_event_id', eventId)
    .maybeSingle();

  if (existingEvent) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const providerOrderId = event.payload?.payment?.entity?.order_id;
  const providerPaymentId = event.payload?.payment?.entity?.id;

  const { data: payment } = providerOrderId
    ? await adminClient
        .from('payments')
        .select('id, order_id, status')
        .eq('provider_order_id', providerOrderId)
        .maybeSingle()
    : { data: null };

  await adminClient.from('payment_events').insert({
    provider_event_id: eventId,
    payment_id: payment?.id ?? null,
    event_type: event.event || 'unknown',
    payload: event,
  });

  if (payment && event.event === 'payment.captured' && payment.status !== 'captured') {
    await adminClient
      .from('payments')
      .update({
        status: 'captured',
        provider_payment_id: providerPaymentId || null,
        signature_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payment.id);

    await adminClient
      .from('seller_orders')
      .update({ status: 'payment_confirmed', updated_at: new Date().toISOString() })
      .eq('order_id', payment.order_id);
  } else if (payment && event.event === 'payment.failed') {
    await adminClient
      .from('payments')
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', payment.id);
  }

  return NextResponse.json({ received: true });
}
