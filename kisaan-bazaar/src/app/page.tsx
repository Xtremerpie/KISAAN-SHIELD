'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Headphones,
  PackageCheck,
  Search,
  ShieldCheck,
  Sprout,
  Truck,
} from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { useBazaar } from '@/contexts/BazaarContext';
import { getBazaarText } from '@/lib/i18n';
import type { CategoryItem, ProductListing } from '@/lib/types';
import { fetchCategories, fetchProducts } from '@/services/marketplace.service';

export default function HomePage() {
  const { lang } = useBazaar();
  const t = getBazaarText(lang);
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featured, setFeatured] = useState<ProductListing[]>([]);
  const [isDemoData, setIsDemoData] = useState(false);

  useEffect(() => {
    fetchCategories().then(setCategories);
    fetchProducts({ page: 1, pageSize: 6 }).then((res) => {
      setFeatured(res.products);
      setIsDemoData(res.isDemoData);
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/explore${searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  return (
    <div className="space-y-12">
      {/* 1. Hero Section */}
      <section className="kb-card overflow-hidden border-brand-200 bg-gradient-to-br from-brand-50 via-white to-earth-100 p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
            <Sprout className="h-3.5 w-3.5" />
            <span>KISAAN BAZAAR • {t.byShield}</span>
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {t.heroHeadline}
          </h1>

          <p className="text-base text-slate-700 sm:text-lg">{t.heroDesc}</p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/explore" className="kb-btn-primary px-6 py-3.5 text-base">
              <span>{t.exploreProducts}</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/sell" className="kb-btn-secondary px-6 py-3.5 text-base">
              <span>{t.startSelling}</span>
            </Link>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex flex-col gap-2 pt-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by crop, variety, location (e.g., Wheat, PB-1121, Ludhiana)..."
                className="kb-input py-3 pl-11 text-base"
              />
            </div>
            <button type="submit" className="kb-btn-primary py-3 sm:px-7">
              Search
            </button>
          </form>
        </div>
      </section>

      {/* 2. Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">{t.nav.categories}</h2>
          <Link href="/explore" className="text-sm font-semibold text-brand-700 hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/explore?category=${encodeURIComponent(cat.slug)}`}
              className="kb-card flex flex-col justify-between p-4 transition-colors hover:border-brand-600"
            >
              <span className="text-sm font-bold text-slate-900">
                {lang === 'hi' ? cat.name_hi : lang === 'pa' ? cat.name_pa : cat.name_en}
              </span>
              <span className="mt-1 text-xs text-slate-500">{cat.name_en}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Farm Listings</h2>
            {isDemoData && (
              <p className="text-xs font-semibold text-amber-800">
                Showing clearly labelled Development Sample listings (connect Supabase to display live farmer listings).
              </p>
            )}
          </div>
          <Link href="/explore" className="text-sm font-semibold text-brand-700 hover:underline">
            Explore All →
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="kb-card p-8 text-center text-sm text-slate-600">
            No published listings yet. Farmers can list crops from{' '}
            <Link href="/sell" className="font-bold text-brand-700 underline">
              Start Selling
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. How It Works */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">{t.nav.howItWorks}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {t.howItWorksSteps.map((step) => (
            <div key={step.title} className="kb-card space-y-2 p-6">
              <h3 className="text-lg font-bold text-brand-800">{step.title}</h3>
              <p className="text-sm text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Trust Section (Honest status disclosure) */}
      <section className="kb-card p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Trust, Transparency & Marketplace Safety</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Seller Verification',
              desc: 'Sellers show real verification status (Unverified, Pending, or Admin-Verified). Never auto-badged.',
            },
            {
              icon: CheckCircle2,
              title: 'Transparent Details',
              desc: 'Grade, moisture, harvest date, unit, and minimum order quantity shown upfront.',
            },
            {
              icon: CreditCard,
              title: 'Sandbox Payment Mode',
              desc: 'Server-verified payment architecture currently runs in Sandbox Test Mode pending business KYC approval.',
            },
            {
              icon: Truck,
              title: 'Order Tracking',
              desc: 'Timestamped order status updates from placement to farmer acceptance and pickup/delivery.',
            },
            {
              icon: Headphones,
              title: 'Dedicated Support',
              desc: 'Controlled buyer-seller messaging, complaint reporting, and clear cancellation rules.',
            },
          ].map((item) => (
            <div key={item.title} className="space-y-1.5 rounded-xl bg-stone-50 p-4">
              <item.icon className="h-5 w-5 text-brand-700" />
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <PackageCheck className="h-4 w-4 text-brand-700" />
          <span>Multi-seller orders are split automatically into independent sub-orders per farmer.</span>
        </div>
      </section>
    </div>
  );
}
