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

  const body = (await req.json()) as { orderId?: string };
  if (!body.orderId) {
    return NextResponse.json({ error: 'orderId is required.' }, { status: 400 });
  }

  const { data: order } = await adminClient
    .from('orders')
    .select('id, buyer_id, total_amount')
    .eq('id', body.orderId)
    .single();

  if (!order || order.buyer_id !== authData.user.id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  const amountPaise = Math.round(Number(order.total_amount) * 100);
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
  const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
  const isLiveKey = Boolean(razorpayKeyId && razorpaySecret && razorpayKeyId.startsWith('rzp_test_'));

  let providerOrderId = `sandbox_order_${Date.now()}`;
  const provider: 'razorpay_sandbox' = 'razorpay_sandbox';

  // If Razorpay Test keys are configured, create a real Razorpay Sandbox Order via REST API
  if (isLiveKey && razorpayKeyId && razorpaySecret) {
    const authHeader = Buffer.from(`${razorpayKeyId}:${razorpaySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: order.id,
      }),
    });
    if (rzpRes.ok) {
      const rzpOrder = (await rzpRes.json()) as { id: string };
      providerOrderId = rzpOrder.id;
    }
  }

  const { data: payment, error: payErr } = await adminClient
    .from('payments')
    .insert({
      order_id: order.id,
      provider,
      provider_order_id: providerOrderId,
      amount_paise: amountPaise,
      currency: 'INR',
      status: 'pending',
      signature_verified: false,
      is_sandbox: true,
    })
    .select('id, provider_order_id, amount_paise, currency')
    .single();

  if (payErr || !payment) {
    return NextResponse.json({ error: 'Unable to initialize payment record.' }, { status: 500 });
  }

  return NextResponse.json({
    paymentId: payment.id,
    providerOrderId: payment.provider_order_id,
    amountPaise: payment.amount_paise,
    currency: 'INR',
    sandboxMode: true,
    razorpayKeyId: isLiveKey ? razorpayKeyId : null,
  });
}
