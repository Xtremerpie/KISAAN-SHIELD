import Link from 'next/link';
import { Store } from 'lucide-react';

const SHIELD_URL = process.env.NEXT_PUBLIC_KISAAN_SHIELD_URL || 'https://kisaanshield.in';

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white py-10 pb-24 text-sm text-slate-600 lg:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Store className="h-5 w-5 text-brand-700" />
            <span>KISAAN BAZAAR</span>
          </div>
          <p className="text-xs">
            By KISAAN SHIELD — Direct farmer-to-buyer agricultural marketplace for India.
          </p>
          <a href={SHIELD_URL} className="inline-block text-xs font-semibold text-brand-700 hover:underline">
            ← Return to KISAAN SHIELD Ecosystem
          </a>
        </div>

        <div>
          <h3 className="font-bold text-slate-900">Marketplace</h3>
          <ul className="mt-2 space-y-1.5 text-xs">
            <li><Link href="/explore" className="hover:text-brand-700">Explore Products</Link></li>
            <li><Link href="/sell" className="hover:text-brand-700">Sell Your Crop</Link></li>
            <li><Link href="/how-it-works" className="hover:text-brand-700">How It Works</Link></li>
            <li><Link href="/orders" className="hover:text-brand-700">Track Orders</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-slate-900">Policies & Rules</h3>
          <ul className="mt-2 space-y-1.5 text-xs">
            <li><Link href="/support#privacy" className="hover:text-brand-700">Privacy Policy</Link></li>
            <li><Link href="/support#terms" className="hover:text-brand-700">Terms of Use</Link></li>
            <li><Link href="/support#refunds" className="hover:text-brand-700">Refund & Cancellation Policy</Link></li>
            <li><Link href="/support#seller-rules" className="hover:text-brand-700">Seller Verification Rules</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-slate-900">Support & Admin</h3>
          <ul className="mt-2 space-y-1.5 text-xs">
            <li><Link href="/support" className="hover:text-brand-700">Help & Support</Link></li>
            <li><Link href="/dashboard/farmer" className="hover:text-brand-700">Farmer Dashboard</Link></li>
            <li><Link href="/dashboard/buyer" className="hover:text-brand-700">Buyer Dashboard</Link></li>
            <li><Link href="/admin" className="hover:text-brand-700">Admin Panel</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
