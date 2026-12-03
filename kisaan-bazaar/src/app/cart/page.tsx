'use client';

import Link from 'next/link';
import { ArrowRight, ShoppingCart, Trash2 } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import type { CartItemEntry } from '@/lib/types';

export default function CartPage() {
  const { cart, updateCartQty, removeFromCart } = useBazaar();

  // Group items by seller so each seller receives an independent sub-order at checkout
  const sellerGroups = cart.reduce<Map<string, CartItemEntry[]>>((map, entry) => {
    const key = entry.product.seller_id;
    const list = map.get(key) ?? [];
    list.push(entry);
    map.set(key, list);
    return map;
  }, new Map());

  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.product.price_per_unit, 0);

  if (cart.length === 0) {
    return (
      <div className="kb-card mx-auto max-w-lg p-10 text-center space-y-4">
        <ShoppingCart className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="text-2xl font-bold text-slate-900">Your Cart is Empty</h1>
        <p className="text-sm text-slate-600">Browse fresh crops directly from Indian farmers.</p>
        <Link href="/explore" className="kb-btn-primary">Explore Products</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Shopping Cart</h1>
        <p className="text-sm text-slate-600">
          Multi-seller orders are automatically split into separate sub-orders per farmer at checkout.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          {Array.from(sellerGroups.entries()).map(([sellerId, entries]) => (
            <div key={sellerId} className="kb-card space-y-3 p-5">
              <div className="border-b border-stone-200 pb-2 text-xs font-bold uppercase tracking-wide text-brand-800">
                Seller Sub-Order: {entries[0].product.seller.farmer_business_name} ({entries[0].product.district})
              </div>
              {entries.map((entry) => (
                <div key={entry.product.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <div>
                    <Link href={`/products/${entry.product.slug}`} className="font-bold text-slate-900 hover:underline">
                      {entry.product.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      ₹{entry.product.price_per_unit} / {entry.product.unit} • Available: {entry.product.available_qty}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={entry.product.min_order_qty}
                      max={entry.product.available_qty}
                      value={entry.quantity}
                      onChange={(e) => updateCartQty(entry.product.id, Number(e.target.value))}
                      className="kb-input w-24 py-1.5 text-center font-bold"
                    />
                    <span className="w-24 text-right font-bold text-slate-900">
                      ₹{(entry.quantity * entry.product.price_per_unit).toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(entry.product.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <aside className="kb-card h-fit space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Seller Sub-Orders</span>
              <span className="font-semibold">{sellerGroups.size}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Products Subtotal</span>
              <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Platform Fee</span>
              <span className="font-semibold">₹0 (Sandbox)</span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold">
              <span>Estimated Total</span>
              <span className="text-brand-800">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <Link href="/checkout" className="kb-btn-primary w-full">
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
