'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CreditCard,
  HelpCircle,
  Package,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  Trash2,
  User,
} from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { DEV_SAMPLE_PRODUCTS, isDemoModeEnabled } from '@/lib/demo-data';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { ProductListing, SellerSubOrder } from '@/lib/types';

export default function FarmerDashboardPage() {
  const { user } = useBazaar();
  const [products, setProducts] = useState<ProductListing[]>([]);
  const [orders, setOrders] = useState<SellerSubOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const supabase = createClient();
      if (supabase && isSupabaseConfigured && user?.sellerProfileId) {
        const [{ data: prodRows }, { data: orderRows }] = await Promise.all([
          supabase
            .from('products')
            .select('*, product_images(*), product_inventory(available_qty), seller_profiles(*)')
            .eq('seller_id', user.sellerProfileId)
            .neq('listing_status', 'archived')
            .order('created_at', { ascending: false }),
          supabase
            .from('seller_orders')
            .select('*, order_items(*)')
            .eq('seller_id', user.sellerProfileId)
            .order('created_at', { ascending: false }),
        ]);

        if (prodRows) {
          setProducts(
            prodRows.map((r: Record<string, unknown>) => ({
              ...(r as unknown as ProductListing),
              available_qty: Number(
                (r.product_inventory as { available_qty?: number } | null)?.available_qty ?? 0
              ),
              images: (r.product_images as ProductListing['images']) ?? [],
              seller: r.seller_profiles as ProductListing['seller'],
            }))
          );
        }
        if (orderRows) setOrders(orderRows as unknown as SellerSubOrder[]);
      } else if (!isSupabaseConfigured && isDemoModeEnabled && user?.isDemoAccount) {
        setProducts(DEV_SAMPLE_PRODUCTS.slice(0, 1));
      }
      setLoading(false);
    }
    load();
  }, [user]);

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Farmer Dashboard</h1>
        <p className="text-sm text-slate-600">Sign in to manage your farm products and buyer orders.</p>
        <Link href="/auth" className="kb-btn-primary">Login / Register</Link>
      </div>
    );
  }

  const togglePause = async (p: ProductListing) => {
    const nextStatus = p.listing_status === 'paused' ? 'published' : 'paused';
    const supabase = createClient();
    if (supabase && isSupabaseConfigured && !p.is_demo) {
      await supabase.from('products').update({ listing_status: nextStatus }).eq('id', p.id);
    }
    setProducts((prev) => prev.map((item) => (item.id === p.id ? { ...item, listing_status: nextStatus } : item)));
  };

  const archiveProduct = async (p: ProductListing) => {
    const supabase = createClient();
    if (supabase && isSupabaseConfigured && !p.is_demo) {
      await supabase.from('products').update({ listing_status: 'archived' }).eq('id', p.id);
    }
    setProducts((prev) => prev.filter((item) => item.id !== p.id));
  };

  const activeCount = products.filter((p) => p.listing_status === 'published').length;
  const totalStock = products.reduce((s, p) => s + p.available_qty, 0);
  const pendingOrders = orders.filter((o) =>
    ['order_placed', 'payment_pending', 'payment_confirmed', 'accepted_by_farmer', 'preparing'].includes(o.status)
  ).length;
  const completedOrders = orders.filter((o) => o.status === 'completed').length;
  const totalSales = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    .reduce((s, o) => s + Number(o.total_amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Farmer Dashboard</h1>
          <p className="text-sm text-slate-600">Welcome, {user.fullName}</p>
        </div>
        <Link href="/dashboard/farmer/products/new" className="kb-btn-primary">
          <PlusCircle className="h-5 w-5" />
          <span>Add New Product</span>
        </Link>
      </div>

      {/* Simple Clear KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Active Listings', value: activeCount },
          { label: 'Total Orders', value: orders.length },
          { label: 'Pending Orders', value: pendingOrders },
          { label: 'Completed', value: completedOrders },
          { label: 'Available Stock', value: totalStock },
          { label: 'Sales Summary', value: `₹${totalSales.toLocaleString('en-IN')}` },
        ].map((stat) => (
          <div key={stat.label} className="kb-card p-4">
            <span className="block text-xs font-semibold text-slate-500">{stat.label}</span>
            <span className="mt-1 block text-xl font-extrabold text-slate-900">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Main Simple Action Buttons */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Link href="/dashboard/farmer/products/new" className="kb-btn-primary justify-start">
          <PlusCircle className="h-4 w-4" /> Add New Product
        </Link>
        <Link href="/orders" className="kb-btn-secondary justify-start">
          <Package className="h-4 w-4 text-brand-700" /> Manage Orders
        </Link>
        <Link href="/profile" className="kb-btn-secondary justify-start">
          <User className="h-4 w-4 text-brand-700" /> Edit Profile
        </Link>
        <Link href="/support#refunds" className="kb-btn-secondary justify-start">
          <CreditCard className="h-4 w-4 text-brand-700" /> Settlement Status (Sandbox)
        </Link>
        <Link href="/support" className="kb-btn-secondary justify-start">
          <HelpCircle className="h-4 w-4 text-brand-700" /> Help
        </Link>
      </div>

      {/* Notifications Summary */}
      <div className="kb-card flex items-center gap-3 p-4 text-sm text-slate-700">
        <Bell className="h-5 w-5 shrink-0 text-brand-700" />
        <span>
          {pendingOrders > 0
            ? `You have ${pendingOrders} pending order(s) awaiting action in Manage Orders.`
            : 'No urgent pending order notifications right now.'}
        </span>
      </div>

      {/* My Products */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">My Products</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading your listings...</p>
        ) : products.length === 0 ? (
          <p className="text-sm text-slate-500">
            You have not added any crop listings yet. Click <strong>Add New Product</strong> above to publish your first crop.
          </p>
        ) : (
          <div className="space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">{p.title}</p>
                  <p className="text-xs text-slate-500">
                    ₹{p.price_per_unit} / {p.unit} • Stock: {p.available_qty} {p.unit} • Status:{' '}
                    <span className="font-semibold uppercase text-brand-700">{p.listing_status}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => togglePause(p)}
                    className="kb-btn-secondary py-1.5 text-xs"
                  >
                    {p.listing_status === 'paused' ? (
                      <><PlayCircle className="h-3.5 w-3.5" /> Unpause</>
                    ) : (
                      <><PauseCircle className="h-3.5 w-3.5" /> Pause</>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => archiveProduct(p)}
                    className="kb-btn-secondary py-1.5 text-xs text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Archive
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
