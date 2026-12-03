import { NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

interface CheckoutItemInput {
  productId: string;
  quantity: number;
}

export async function POST(req: Request) {
  const serverClient = createServerSupabase();
  const adminClient = createAdminSupabase();

  if (!serverClient || !adminClient) {
    return NextResponse.json(
      { error: 'Supabase server configuration is required for live checkout.' },
      { status: 503 }
    );
  }

  const { data: authData } = await serverClient.auth.getUser();
  if (!authData.user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = (await req.json()) as {
    items?: CheckoutItemInput[];
    fulfillmentType?: 'pickup' | 'delivery';
    deliveryAddress?: Record<string, unknown> | null;
    buyerNotes?: string;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: 'Cart is empty.' }, { status: 400 });
  }

  const fulfillmentType = body.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';

  // Fetch authoritative product prices & stock from database (never trust frontend prices)
  const productIds = items.map((i) => i.productId);
  const { data: dbProducts, error: prodErr } = await adminClient
    .from('products')
    .select('id, seller_id, title, unit, price_per_unit, min_order_qty, listing_status, product_inventory(available_qty)')
    .in('id', productIds);

  if (prodErr || !dbProducts || dbProducts.length === 0) {
    return NextResponse.json({ error: 'Products could not be verified.' }, { status: 400 });
  }

  const productMap = new Map(dbProducts.map((p: Record<string, unknown>) => [String(p.id), p]));

  // Validate stock & group into per-seller sub-orders
  const sellerBuckets = new Map<
    string,
    Array<{ productId: string; title: string; unit: string; qty: number; unitPrice: number; lineTotal: number }>
  >();

  let totalSubtotal = 0;

  for (const item of items) {
    const dbProd = productMap.get(item.productId) as Record<string, unknown> | undefined;
    if (!dbProd || dbProd.listing_status !== 'published') {
      return NextResponse.json({ error: `Product ${item.productId} is unavailable.` }, { status: 400 });
    }
    const qty = Number(item.quantity);
    const minQty = Number(dbProd.min_order_qty ?? 1);
    const inv = dbProd.product_inventory as { available_qty?: number } | Array<{ available_qty?: number }> | null;
    const avail = Array.isArray(inv) ? Number(inv[0]?.available_qty ?? 0) : Number(inv?.available_qty ?? 0);

    if (!Number.isFinite(qty) || qty < minQty || qty > avail) {
      return NextResponse.json(
        { error: `Insufficient stock for ${String(dbProd.title)} (available: ${avail}).` },
        { status: 409 }
      );
    }

    // Transaction-safe atomic reservation
    const { data: reservedOk } = await adminClient.rpc('kb_reserve_inventory', {
      p_product_id: item.productId,
      p_qty: qty,
    });
    if (!reservedOk) {
      return NextResponse.json(
        { error: `Stock just changed for ${String(dbProd.title)}. Please retry.` },
        { status: 409 }
      );
    }

    const unitPrice = Number(dbProd.price_per_unit);
    const lineTotal = Number((qty * unitPrice).toFixed(2));
    totalSubtotal += lineTotal;

    const sellerId = String(dbProd.seller_id);
    const bucket = sellerBuckets.get(sellerId) ?? [];
    bucket.push({
      productId: item.productId,
      title: String(dbProd.title),
      unit: String(dbProd.unit),
      qty,
      unitPrice,
      lineTotal,
    });
    sellerBuckets.set(sellerId, bucket);
  }

  // Transparent breakdown — never invent taxes or hidden charges
  const deliveryFee = 0;
  const platformFee = 0;
  const taxAmount = 0;
  const finalTotal = Number((totalSubtotal + deliveryFee + platformFee + taxAmount).toFixed(2));

  const { data: parentOrder, error: orderErr } = await adminClient
    .from('orders')
    .insert({
      buyer_id: authData.user.id,
      fulfillment_type: fulfillmentType,
      delivery_address_snapshot: body.deliveryAddress ?? null,
      subtotal_amount: totalSubtotal,
      delivery_fee: deliveryFee,
      platform_fee: platformFee,
      tax_amount: taxAmount,
      total_amount: finalTotal,
      is_sandbox: true,
    })
    .select('id')
    .single();

  if (orderErr || !parentOrder) {
    return NextResponse.json({ error: 'Unable to create order.' }, { status: 500 });
  }

  const createdSellerOrderIds: string[] = [];

  for (const [sellerId, lineItems] of Array.from(sellerBuckets.entries())) {
    const subTotal = Number(lineItems.reduce((s, l) => s + l.lineTotal, 0).toFixed(2));

    const { data: subOrder, error: subErr } = await adminClient
      .from('seller_orders')
      .insert({
        order_id: parentOrder.id,
        buyer_id: authData.user.id,
        seller_id: sellerId,
        status: 'payment_pending',
        subtotal_amount: subTotal,
        delivery_fee: 0,
        platform_fee: 0,
        total_amount: subTotal,
        buyer_notes: body.buyerNotes?.trim() || null,
        is_sandbox: true,
      })
      .select('id')
      .single();

    if (subErr || !subOrder) continue;
    createdSellerOrderIds.push(subOrder.id);

    await adminClient.from('order_items').insert(
      lineItems.map((l) => ({
        seller_order_id: subOrder.id,
        product_id: l.productId,
        product_title: l.title,
        unit: l.unit,
        quantity: l.qty,
        unit_price: l.unitPrice,
        line_total: l.lineTotal,
      }))
    );

    await adminClient.from('order_status_history').insert({
      seller_order_id: subOrder.id,
      status: 'payment_pending',
      changed_by: authData.user.id,
      note: 'Order placed; awaiting sandbox payment confirmation.',
    });
  }

  await adminClient.from('audit_logs').insert({
    actor_id: authData.user.id,
    action: 'checkout_order_created',
    entity_type: 'order',
    entity_id: parentOrder.id,
    metadata: { sellerOrderCount: createdSellerOrderIds.length, totalAmount: finalTotal },
  });

  return NextResponse.json({
    orderId: parentOrder.id,
    sellerOrderIds: createdSellerOrderIds,
    totalAmount: finalTotal,
    isSandbox: true,
  });
}
