'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Filter, Search, X } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { INDIAN_STATES } from '@/lib/regions';
import type { CategoryItem, ProductListing } from '@/lib/types';
import { fetchCategories, fetchProducts } from '@/services/marketplace.service';

function ExploreInner() {
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductListing[]>([]);
  const [total, setTotal] = useState(0);
  const [isDemoData, setIsDemoData] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'All');
  const [state, setState] = useState('All');
  const [district, setDistrict] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minQty, setMinQty] = useState('');
  const [organic, setOrganic] = useState('All');
  const [pricingMode, setPricingMode] = useState('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);

  const pageSize = 9;
  const stateObj = INDIAN_STATES.find((s) => s.state === state);

  useEffect(() => {
    fetchCategories().then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchProducts({
      search,
      category,
      state,
      district,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minQty: minQty ? Number(minQty) : undefined,
      organic,
      pricingMode,
      verifiedOnly,
      deliveryOnly,
      sort,
      page,
      pageSize,
    }).then((res) => {
      setProducts(res.products);
      setTotal(res.total);
      setIsDemoData(res.isDemoData);
      setLoading(false);
    });
  }, [search, category, state, district, minPrice, maxPrice, minQty, organic, pricingMode, verifiedOnly, deliveryOnly, sort, page]);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setState('All');
    setDistrict('All');
    setMinPrice('');
    setMaxPrice('');
    setMinQty('');
    setOrganic('All');
    setPricingMode('All');
    setVerifiedOnly(false);
    setDeliveryOnly(false);
    setSort('newest');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Explore Agricultural Products</h1>
          <p className="text-sm text-slate-600">
            {total} listing(s) found {isDemoData ? '(Development Sample Mode)' : ''}
          </p>
        </div>
        <button type="button" onClick={clearFilters} className="kb-btn-secondary py-2 text-xs">
          <X className="h-3.5 w-3.5" />
          <span>Clear Filters</span>
        </button>
      </div>

      {/* Comprehensive Filter Bar */}
      <section className="kb-card space-y-3 p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Filter className="h-4 w-4 text-brand-700" />
          <span>Search & Filter Listings</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Crop, variety, product..."
              className="kb-input pl-9"
            />
          </div>

          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="kb-input"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name_en}</option>
            ))}
          </select>

          <select
            value={state}
            onChange={(e) => { setState(e.target.value); setDistrict('All'); setPage(1); }}
            className="kb-input"
          >
            <option value="All">All States</option>
            {INDIAN_STATES.map((s) => (
              <option key={s.state} value={s.state}>{s.state}</option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => { setDistrict(e.target.value); setPage(1); }}
            disabled={!stateObj}
            className="kb-input"
          >
            <option value="All">All Districts</option>
            {stateObj?.districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
            placeholder="Min Price (₹)"
            className="kb-input"
          />

          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
            placeholder="Max Price (₹)"
            className="kb-input"
          />

          <input
            type="number"
            min="0"
            value={minQty}
            onChange={(e) => { setMinQty(e.target.value); setPage(1); }}
            placeholder="Min Qty Available"
            className="kb-input"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
            className="kb-input"
          >
            <option value="newest">Newest Listings</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
          <select
            value={organic}
            onChange={(e) => { setOrganic(e.target.value); setPage(1); }}
            className="kb-input w-auto py-1.5 text-xs"
          >
            <option value="All">Any Farming Method</option>
            <option value="conventional">Conventional</option>
            <option value="natural_unverified">Natural (Unverified)</option>
            <option value="certified_with_evidence">Certified Organic</option>
          </select>

          <select
            value={pricingMode}
            onChange={(e) => { setPricingMode(e.target.value); setPage(1); }}
            className="kb-input w-auto py-1.5 text-xs"
          >
            <option value="All">Fixed & Negotiable</option>
            <option value="fixed">Fixed Price Only</option>
            <option value="negotiable">Negotiable Only</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(1); }}
            />
            <span>Verified Sellers Only</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={deliveryOnly}
              onChange={(e) => { setDeliveryOnly(e.target.checked); setPage(1); }}
            />
            <span>Delivery Available</span>
          </label>
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="kb-card p-10 text-center text-sm font-semibold text-brand-700">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="kb-card p-10 text-center text-sm text-slate-600">
          No listings matched your filters. Try clearing filters.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="kb-btn-secondary py-2 text-xs"
          >
            Previous
          </button>
          <span className="text-xs font-semibold text-slate-700">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="kb-btn-secondary py-2 text-xs"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="kb-card p-8 text-center text-sm">Loading marketplace...</div>}>
      <ExploreInner />
    </Suspense>
  );
}
