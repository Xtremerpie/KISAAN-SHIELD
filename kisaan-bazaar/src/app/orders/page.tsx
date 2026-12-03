'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SellerSubOrder } from '@/lib/types';

export default function OrdersPage() {
  const { user } = useBazaar();
  const [orders, setOrders] = useState<SellerSubOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      setLoading(true);
      const supabase = createClient();
      if (supabase && isSupabaseConfigured && user && !user.isDemoAccount) {
        const { data } = await supabase
          .from('seller_orders')
          .select('*, order_items(*), seller_profiles(farmer_business_name)')
          .order('created_at', { ascending: false });

        if (data) {
          setOrders(
            data.map((row: Record<string, unknown>) => ({
              ...(row as unknown as SellerSubOrder),
              seller_name:
                ((row.seller_profiles as { farmer_business_name?: string } | null)?.farmer_business_name) ??
                'Farmer Seller',
              items: (row.order_items as SellerSubOrder['items']) ?? [],
              history: [],
            }))
          );
        }
      }
      setLoading(false);
    }
    loadOrders();
  }, [user]);

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <Package className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="text-xl font-bold">Orders</h1>
        <p className="text-sm text-slate-600">Sign in to view your buyer and seller orders.</p>
        <Link href="/auth" className="kb-btn-primary">Login / Register</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">My Orders</h1>
        <p className="text-sm text-slate-600">
          Track status updates, message the farmer/buyer, request refunds, or submit verified reviews.
        </p>
      </div>

      {loading ? (
        <div className="kb-card p-8 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="kb-card p-8 text-center space-y-3 text-sm text-slate-600">
          <p>No orders found yet.</p>
          <Link href="/explore" className="kb-btn-primary">Explore Crops</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="kb-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">Order #{order.id.slice(0, 8)}</span>
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-800">
                    {order.status.replace(/_/g, ' ')}
                  </span>
                  {order.is_sandbox && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      Sandbox Test
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Seller: {order.seller_name} • {new Date(order.created_at).toLocaleString()}
                </p>
                <p className="text-sm font-bold text-brand-800">
                  Total: ₹{Number(order.total_amount).toLocaleString('en-IN')}
                </p>
              </div>
              <Link href={`/orders/${order.id}`} className="kb-btn-secondary py-2 text-xs">
                Manage / Track Order →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
