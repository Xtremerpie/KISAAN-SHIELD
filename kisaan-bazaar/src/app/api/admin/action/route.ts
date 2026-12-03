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

  const { data: roleRow } = await adminClient
    .from('user_roles')
    .select('id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (!roleRow) {
    return NextResponse.json({ error: 'Forbidden: Administrator role required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    action: string;
    targetId?: string;
    value?: string | boolean;
    payload?: Record<string, unknown>;
  };

  switch (body.action) {
    case 'set_seller_verification':
      await adminClient
        .from('seller_profiles')
        .update({ verification_status: body.value })
        .eq('id', body.targetId);
      break;

    case 'set_product_status':
      await adminClient
        .from('products')
        .update({ listing_status: body.value })
        .eq('id', body.targetId);
      break;

    case 'toggle_category':
      await adminClient
        .from('categories')
        .update({ is_active: Boolean(body.value) })
        .eq('id', body.targetId);
      break;

    case 'create_category': {
      const p = body.payload ?? {};
      const nameEn = String(p.name_en ?? '').trim();
      if (!nameEn) return NextResponse.json({ error: 'Category name required.' }, { status: 400 });
      const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await adminClient.from('categories').insert({
        slug,
        name_en: nameEn,
        name_hi: String(p.name_hi || nameEn),
        name_pa: String(p.name_pa || nameEn),
        display_order: Number(p.display_order ?? 20),
      });
      break;
    }

    case 'resolve_complaint':
      await adminClient
        .from('complaints')
        .update({ status: String(body.value || 'resolved') })
        .eq('id', body.targetId);
      break;

    case 'suspend_user':
      await adminClient
        .from('profiles')
        .update({ is_suspended: Boolean(body.value) })
        .eq('id', body.targetId);
      break;

    default:
      return NextResponse.json({ error: 'Unknown admin action.' }, { status: 400 });
  }

  await adminClient.from('audit_logs').insert({
    actor_id: authData.user.id,
    action: `admin_${body.action}`,
    entity_type: 'admin_action',
    entity_id: body.targetId || null,
    metadata: { value: body.value },
  });

  return NextResponse.json({ ok: true });
}
