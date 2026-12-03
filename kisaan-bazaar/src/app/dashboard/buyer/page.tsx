'use client';

import Link from 'next/link';
import { Heart, MapPin, Package, ShoppingCart, User } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';

export default function BuyerDashboardPage() {
  const { user, cart, favourites, signOut } = useBazaar();

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Buyer Dashboard</h1>
        <p className="text-sm text-slate-600">Sign in to manage orders, saved favourites, and delivery addresses.</p>
        <Link href="/auth" className="kb-btn-primary">Login / Register</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Buyer Dashboard</h1>
          <p className="text-sm text-slate-600">Welcome, {user.fullName} ({user.district}, {user.state})</p>
        </div>
        <button type="button" onClick={signOut} className="kb-btn-secondary text-xs">Sign Out</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/orders" className="kb-card space-y-2 p-5 hover:border-brand-600">
          <Package className="h-6 w-6 text-brand-700" />
          <h2 className="font-bold">My Orders</h2>
          <p className="text-xs text-slate-500">Track status, chat with farmers & leave reviews</p>
        </Link>
        <Link href="/cart" className="kb-card space-y-2 p-5 hover:border-brand-600">
          <ShoppingCart className="h-6 w-6 text-brand-700" />
          <h2 className="font-bold">Cart ({cart.length})</h2>
          <p className="text-xs text-slate-500">Review items & proceed to checkout</p>
        </Link>
        <Link href="/explore" className="kb-card space-y-2 p-5 hover:border-brand-600">
          <Heart className="h-6 w-6 text-red-500" />
          <h2 className="font-bold">Saved Favourites ({favourites.length})</h2>
          <p className="text-xs text-slate-500">Browse and compare saved farm listings</p>
        </Link>
        <Link href="/profile" className="kb-card space-y-2 p-5 hover:border-brand-600">
          <User className="h-6 w-6 text-brand-700" />
          <h2 className="font-bold">Profile & Addresses</h2>
          <p className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" /> {user.district}</p>
        </Link>
      </div>
    </div>
  );
}
