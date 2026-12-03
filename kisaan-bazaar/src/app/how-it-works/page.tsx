import Link from 'next/link';
import { CheckCircle2, PlusCircle, ShoppingCart, Truck } from 'lucide-react';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">How KISAAN BAZAAR Works</h1>
        <p className="mt-2 text-base text-slate-600">
          Simple direct selling for Indian farmers and transparent crop sourcing for buyers.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            icon: PlusCircle,
            title: '1. Farmer Lists Crop',
            desc: 'Farmers enter crop type, price per kg or quintal, available quantity, and upload real photos.',
          },
          {
            icon: ShoppingCart,
            title: '2. Buyer Compares & Orders',
            desc: 'Buyers filter by state, district, grade, and price, add to cart, and place separate per-seller orders.',
          },
          {
            icon: Truck,
            title: '3. Coordinate Pickup or Delivery',
            desc: 'Farmers accept the order, prepare stock, and coordinate pickup or regional delivery via controlled chat.',
          },
        ].map((step) => (
          <div key={step.title} className="kb-card space-y-3 p-6">
            <step.icon className="h-8 w-8 text-brand-700" />
            <h2 className="text-lg font-bold text-slate-900">{step.title}</h2>
            <p className="text-sm text-slate-600">{step.desc}</p>
          </div>
        ))}
      </div>

      <div className="kb-card space-y-3 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <CheckCircle2 className="h-5 w-5 text-brand-700" />
          <span>Seller Verification & Payment Roadmap</span>
        </h2>
        <p className="text-sm text-slate-700">
          Sellers are only marked <strong>Verified</strong> after an administrator reviews their onboarding details. Payments currently run in <strong>Sandbox Test Mode</strong> until adult/registered business KYC and split-settlement approval (Razorpay Route / Cashfree Easy Split) are completed.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/explore" className="kb-btn-primary">Explore Products</Link>
          <Link href="/sell" className="kb-btn-secondary">Start Selling</Link>
        </div>
      </div>
    </div>
  );
}
