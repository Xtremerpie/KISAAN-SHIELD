import Link from 'next/link';
import { CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
import type { ProductListing } from '@/lib/types';

export function ProductCard({ product }: { product: ProductListing }) {
  const coverImage =
    product.images.find((i) => i.is_cover)?.image_url ??
    product.images[0]?.image_url ??
    'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80';

  const availabilityLabel =
    product.availability_status === 'in_stock'
      ? 'In Stock'
      : product.availability_status === 'limited_stock'
        ? 'Limited Stock'
        : product.availability_status === 'out_of_stock'
          ? 'Out of Stock'
          : 'Seasonal';

  return (
    <article className="kb-card flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative h-48 w-full bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImage}
          alt={product.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_demo && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 shadow-sm">
              Illustrative listing
            </span>
          )}
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-800 shadow-sm">
            {availabilityLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-brand-700">{product.crop_type}</span>
            {product.quality_grade && (
              <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-slate-700">
                {product.quality_grade}
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-base font-bold text-slate-900">{product.title}</h3>

          <p className="text-xl font-extrabold text-brand-800">
            ₹{product.price_per_unit.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-medium text-slate-500">/ {product.unit}</span>
          </p>

          <div className="space-y-1 text-xs text-slate-600">
            <p className="flex items-center gap-1 font-medium text-slate-800">
              <span>{product.is_demo ? 'Example seller profile' : product.seller.farmer_business_name}</span>
              {product.seller.verification_status === 'verified' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-700" aria-label="Verified seller" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-slate-400" aria-label="Unverified seller" />
              )}
            </p>
            <p className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>
                {product.district}, {product.state}
              </span>
            </p>
            <p>
              {product.is_demo ? 'Example quantity:' : 'Available:'} <strong>{product.available_qty} {product.unit}</strong>
            </p>
          </div>
        </div>

        <Link href={`/products/${product.slug}`} className="kb-btn-primary w-full py-2.5 text-sm">
          View Product
        </Link>
      </div>
    </article>
  );
}
