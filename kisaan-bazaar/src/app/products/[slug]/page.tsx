'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  MessageSquare,
  ShieldAlert,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { ProductListing } from '@/lib/types';
import { fetchProductBySlug } from '@/services/marketplace.service';

interface ProductReview {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, addToCart, favourites, toggleFavourite } = useBazaar();

  const [product, setProduct] = useState<ProductListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [contactOpen, setContactOpen] = useState(false);
  const [inquiryText, setInquiryText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!params.slug) return;
    setLoading(true);
    fetchProductBySlug(params.slug).then(async (prod) => {
      setProduct(prod);
      if (prod) {
        setQty(prod.min_order_qty || 1);
        const supabase = createClient();
        if (supabase && isSupabaseConfigured && !prod.is_demo) {
          const { data } = await supabase
            .from('reviews')
            .select('id, rating, comment, created_at')
            .eq('product_id', prod.id)
            .eq('is_hidden', false)
            .order('created_at', { ascending: false });
          if (data) setReviews(data as ProductReview[]);
        }
      }
      setLoading(false);
    });
  }, [params.slug]);

  if (loading) {
    return <div className="kb-card p-10 text-center text-sm font-semibold text-brand-700">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="kb-card p-10 text-center space-y-3">
        <p className="text-lg font-bold text-slate-900">Product not found</p>
        <Link href="/explore" className="kb-btn-primary">Back to Explore Products</Link>
      </div>
    );
  }

  const images =
    product.images.length > 0
      ? product.images
      : [{ id: 'fallback', image_url: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80', is_cover: true, display_order: 0 }];

  const maxAllowed = product.max_order_qty
    ? Math.min(product.available_qty, product.max_order_qty)
    : product.available_qty;

  const totalPrice = Number((qty * product.price_per_unit).toFixed(2));
  const isFav = favourites.includes(product.id);

  const handleAddToCart = () => {
    addToCart(product, qty);
    setFeedback(`Added ${qty} ${product.unit} of ${product.title} to your cart.`);
  };

  const handleBuyNow = () => {
    addToCart(product, qty);
    router.push('/cart');
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (product.is_demo) {
      setFeedback('Seller messaging is unavailable for illustrative catalogue entries.');
      setContactOpen(false);
      setInquiryText('');
      return;
    }
    if (!user) {
      router.push('/auth');
      return;
    }
    const supabase = createClient();
    if (supabase && isSupabaseConfigured && !product.is_demo && product.seller.user_id) {
      const { data: conv } = await supabase
        .from('conversations')
        .upsert(
          {
            product_id: product.id,
            buyer_id: user.id,
            seller_user_id: product.seller.user_id,
          },
          { onConflict: 'buyer_id,seller_user_id,product_id' }
        )
        .select('id')
        .single();
      if (conv) {
        await supabase.from('messages').insert({
          conversation_id: conv.id,
          sender_id: user.id,
          content: inquiryText.trim(),
        });
      }
    }
    setInquiryText('');
    setContactOpen(false);
    setFeedback('Inquiry sent to seller via controlled marketplace messaging.');
  };

  return (
    <div className="space-y-8">
      <Link href="/explore" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Explore Products</span>
      </Link>

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="kb-card overflow-hidden bg-stone-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[selectedImgIdx]?.image_url ?? images[0].image_url}
              alt={product.title}
              className="h-80 w-full object-cover sm:h-96"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImgIdx(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                    selectedImgIdx === idx ? 'border-brand-700' : 'border-transparent'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Purchase Controls */}
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-bold text-brand-800">
                {product.crop_type} {product.variety ? `• ${product.variety}` : ''}
              </span>
              {product.is_demo && (
                <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-900">
                  Illustrative listing
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{product.title}</h1>

            <p className="text-3xl font-extrabold text-brand-800">
              ₹{product.price_per_unit.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-slate-500">
                / {product.unit} ({product.pricing_mode === 'negotiable' ? 'Negotiable' : 'Fixed Price'})
              </span>
            </p>
          </div>

          {/* Quantity & Live Total Price Calculator */}
          <div className="kb-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label htmlFor="qty-input" className="block text-xs font-bold uppercase text-slate-500">
                  Quantity ({product.unit})
                </label>
                <p className="text-xs text-slate-500">
                  Min: {product.min_order_qty} • Available: {product.available_qty} {product.unit}
                </p>
              </div>
              <input
                id="qty-input"
                type="number"
                min={product.min_order_qty}
                max={Math.max(product.min_order_qty, maxAllowed)}
                value={qty}
                onChange={(e) => setQty(Math.max(product.min_order_qty, Number(e.target.value)))}
                className="kb-input w-28 text-center text-base font-bold"
              />
            </div>

            <div className="flex items-center justify-between border-t border-stone-200 pt-3">
              <span className="text-sm font-semibold text-slate-600">Estimated Item Total:</span>
              <span className="text-xl font-extrabold text-slate-900">
                ₹{totalPrice.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <button
                type="button"
                disabled={product.available_qty <= 0}
                onClick={handleAddToCart}
                className="kb-btn-secondary w-full"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={product.available_qty <= 0}
                onClick={handleBuyNow}
                className="kb-btn-primary w-full"
              >
                Buy Now
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => toggleFavourite(product.id)}
                className="kb-btn-secondary flex-1 py-2 text-xs"
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                <span>{isFav ? 'Saved in Favourites' : 'Save Favourite'}</span>
              </button>
              {!product.is_demo ? (
                <button
                  type="button"
                  onClick={() => setContactOpen(!contactOpen)}
                  className="kb-btn-secondary flex-1 py-2 text-xs"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Contact Seller</span>
                </button>
              ) : (
                <p className="flex-1 self-center text-center text-xs text-slate-500">
                  Seller contact is available on active farmer listings.
                </p>
              )}
            </div>
          </div>

          {contactOpen && (
            <form onSubmit={handleSendInquiry} className="kb-card space-y-3 p-4">
              <p className="text-xs font-bold text-slate-700">
                Message {product.is_demo ? 'seller' : product.seller.farmer_business_name} (private contact numbers are protected)
              </p>
              <textarea
                rows={2}
                required
                value={inquiryText}
                onChange={(e) => setInquiryText(e.target.value)}
                placeholder="Ask about grading, moisture, bulk pickup, or delivery..."
                className="kb-input"
              />
              <button type="submit" className="kb-btn-primary py-2 text-xs">Send Inquiry</button>
            </form>
          )}

          {/* Seller Card */}
          <div className="kb-card space-y-2 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900">{product.is_demo ? 'Example seller profile' : product.seller.farmer_business_name}</h2>
              {product.seller.verification_status === 'verified' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified Seller
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  <ShieldAlert className="h-3.5 w-3.5" /> Verification: {product.seller.verification_status}
                </span>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {product.village_city ? `${product.village_city}, ` : ''}
                {product.district}, {product.state}
              </span>
            </p>
            <p className="flex items-center gap-1.5 text-xs text-slate-600">
              <Truck className="h-3.5 w-3.5" />
              <span>
                {product.delivery_available
                  ? `Delivery available (${product.seller.available_delivery_regions.join(', ') || 'District'})`
                  : `Pickup only${product.pickup_location_label ? `: ${product.pickup_location_label}` : ''}`}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Product Specifications & Reviews */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="kb-card space-y-3 p-6">
          <h2 className="text-lg font-bold text-slate-900">Product Description & Quality Details</h2>
          <p className="text-sm text-slate-700">{product.description}</p>
          <dl className="grid grid-cols-2 gap-3 border-t border-stone-200 pt-3 text-xs">
            <div><dt className="text-slate-500">Quality Grade</dt><dd className="font-bold">{product.quality_grade || 'Not specified'}</dd></div>
            <div><dt className="text-slate-500">Moisture %</dt><dd className="font-bold">{product.moisture_pct ? `${product.moisture_pct}%` : 'Not specified'}</dd></div>
            <div><dt className="text-slate-500">Harvest Date</dt><dd className="font-bold">{product.harvest_date || 'Not specified'}</dd></div>
            <div><dt className="text-slate-500">Packaging</dt><dd className="font-bold">{product.packaging_type || 'Standard'}</dd></div>
            <div><dt className="text-slate-500">Organic Status</dt><dd className="font-bold">{product.organic_status === 'certified_with_evidence' ? 'Certified (Evidence Provided)' : product.organic_status === 'natural_unverified' ? 'Natural (Unverified)' : 'Conventional'}</dd></div>
            <div><dt className="text-slate-500">Storage</dt><dd className="font-bold">{product.storage_conditions || 'Standard'}</dd></div>
          </dl>
        </section>

        <section className="kb-card space-y-3 p-6">
          <h2 className="text-lg font-bold text-slate-900">Buyer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              No verified buyer reviews yet. Reviews appear here only after completed orders.
            </p>
          ) : (
            <ul className="space-y-3">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-xl bg-stone-50 p-3 text-sm">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {r.comment && <p className="mt-1 text-slate-700">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
