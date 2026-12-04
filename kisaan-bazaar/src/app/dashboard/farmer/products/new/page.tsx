'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Eye, ImagePlus, Save, Send, Trash2 } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { validateAndCompressImage } from '@/lib/image-compress';
import { INDIAN_STATES } from '@/lib/regions';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  AvailabilityStatus,
  CategoryItem,
  OrganicStatus,
  PricingMode,
  ProductUnit,
} from '@/lib/types';
import { fetchCategories } from '@/services/marketplace.service';

interface StagedImage {
  id: string;
  file?: File;
  previewUrl: string;
  isCover: boolean;
}

export default function NewProductPage() {
  const { user } = useBazaar();
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  // Basic Info
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cropType, setCropType] = useState('');
  const [variety, setVariety] = useState('');
  const [description, setDescription] = useState('');

  // Product Details
  const [qualityGrade, setQualityGrade] = useState('');
  const [moisturePct, setMoisturePct] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [productionYear, setProductionYear] = useState(String(new Date().getFullYear()));
  const [organicStatus, setOrganicStatus] = useState<OrganicStatus>('conventional');
  const [organicEvidenceUrl, setOrganicEvidenceUrl] = useState('');
  const [farmingMethod, setFarmingMethod] = useState('');
  const [packagingType, setPackagingType] = useState('');
  const [storageConditions, setStorageConditions] = useState('');

  // Quantity & Pricing
  const [availableQty, setAvailableQty] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('quintal');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [minOrderQty, setMinOrderQty] = useState('1');
  const [maxOrderQty, setMaxOrderQty] = useState('');
  const [pricingMode, setPricingMode] = useState<PricingMode>('fixed');
  const [bulkAvailable, setBulkAvailable] = useState(false);

  // Location (Private address never requested/exposed)
  const [state, setState] = useState(user?.state ?? INDIAN_STATES[0].state);
  const [district, setDistrict] = useState(user?.district ?? INDIAN_STATES[0].districts[0]);
  const [villageCity, setVillageCity] = useState('');
  const [pickupLocationLabel, setPickupLocationLabel] = useState('');
  const [deliveryAvailable, setDeliveryAvailable] = useState(false);

  // Availability
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('in_stock');
  const [expectedDate, setExpectedDate] = useState('');

  // Images
  const [images, setImages] = useState<StagedImage[]>([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories().then((cats) => {
      setCategories(cats);
      if (cats.length > 0) setCategoryId(cats[0].id);
    });
  }, []);

  const stateObj = INDIAN_STATES.find((s) => s.state === state) ?? INDIAN_STATES[0];

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files ?? []);
    for (const rawFile of files) {
      try {
        const compressed = await validateAndCompressImage(rawFile);
        const previewUrl = URL.createObjectURL(compressed);
        setImages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file: compressed,
            previewUrl,
            isCover: prev.length === 0,
          },
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid image file.');
      }
    }
  };

  const setCoverImage = (id: string) => {
    setImages((prev) => prev.map((img) => ({ ...img, isCover: img.id === id })));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setImages(copy);
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const filtered = prev.filter((img) => img.id !== id);
      if (filtered.length > 0 && !filtered.some((i) => i.isCover)) {
        filtered[0].isCover = true;
      }
      return filtered;
    });
  };

  const handleSaveProduct = async (publishStatus: 'draft' | 'published') => {
    setError(null);
    if (!user) {
      setError('Please login as a farmer first.');
      return;
    }
    if (!title.trim() || !cropType.trim() || !description.trim()) {
      setError('Product Name, Crop Type, and Description are required.');
      return;
    }
    if (!Number.isFinite(Number(availableQty)) || Number(availableQty) <= 0 || !Number.isFinite(Number(pricePerUnit)) || Number(pricePerUnit) <= 0) {
      setError('Enter a valid quantity and a price greater than zero.');
      return;
    }
    if (maxOrderQty && Number(maxOrderQty) < Number(minOrderQty)) {
      setError('Maximum order quantity cannot be lower than minimum order quantity.');
      return;
    }
    if (organicStatus === 'certified_with_evidence' && !organicEvidenceUrl.trim()) {
      setError('Organic certification cannot be claimed without providing a certificate / evidence URL.');
      return;
    }

    const supabase = createClient();
    if (!supabase || !isSupabaseConfigured || !user.sellerProfileId) {
      setError('Connect Supabase and complete Farmer Onboarding (/sell) to save listings to the database.');
      return;
    }

    setSaving(true);
    let createdProductId: string | null = null;
    try {
      const slugBase = `${title}-${district}-${Date.now()}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const { data: prod, error: prodErr } = await supabase
        .from('products')
        .insert({
          slug: slugBase,
          seller_id: user.sellerProfileId,
          category_id: categoryId || null,
          title: title.trim(),
          crop_type: cropType.trim(),
          variety: variety.trim() || null,
          description: description.trim(),
          quality_grade: qualityGrade.trim() || null,
          moisture_pct: moisturePct ? Number(moisturePct) : null,
          harvest_date: harvestDate || null,
          production_year: productionYear ? Number(productionYear) : null,
          organic_status: organicStatus,
          organic_evidence_url: organicEvidenceUrl.trim() || null,
          farming_method: farmingMethod.trim() || null,
          packaging_type: packagingType.trim() || null,
          storage_conditions: storageConditions.trim() || null,
          unit,
          price_per_unit: Number(pricePerUnit),
          min_order_qty: Number(minOrderQty) || 1,
          max_order_qty: maxOrderQty ? Number(maxOrderQty) : null,
          pricing_mode: pricingMode,
          bulk_available: bulkAvailable,
          state,
          district,
          village_city: villageCity.trim() || null,
          pickup_location_label: pickupLocationLabel.trim() || null,
          delivery_available: deliveryAvailable,
          availability_status: availabilityStatus,
          expected_available_date: expectedDate || null,
          listing_status: publishStatus,
          is_demo: false,
        })
        .select('id, slug')
        .single();

      if (prodErr || !prod) throw prodErr ?? new Error('Failed to create product');
      createdProductId = prod.id;

      const { error: inventoryError } = await supabase.from('product_inventory').upsert({
        product_id: prod.id,
        available_qty: Number(availableQty),
        reserved_qty: 0,
      }, { onConflict: 'product_id' });
      if (inventoryError) throw new Error(`Product was created, but stock could not be saved: ${inventoryError.message}`);

      // Upload compressed images to Supabase Storage bucket `product-images`
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (!img.file) continue;
        const path = `${user.id}/${prod.id}/${i}-${img.file.name}`;
        const { error: upErr } = await supabase.storage.from('product-images').upload(path, img.file);
        if (upErr) throw new Error(`Photo upload failed: ${upErr.message}. Check the product-images storage bucket and its policies.`);
        const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
        const { error: imageRowError } = await supabase.from('product_images').insert({
          product_id: prod.id,
          image_url: urlData.publicUrl,
          display_order: i,
          is_cover: img.isCover,
        });
        if (imageRowError) throw new Error(`Photo details could not be saved: ${imageRowError.message}`);
      }

      router.push('/dashboard/farmer');
    } catch (err) {
      if (createdProductId) {
        await supabase.from('products').delete().eq('id', createdProductId);
      }
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  if (previewMode) {
    const cover = images.find((i) => i.isCover)?.previewUrl ?? images[0]?.previewUrl;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Buyer Listing Preview</h1>
          <button type="button" onClick={() => setPreviewMode(false)} className="kb-btn-secondary py-2 text-xs">
            Back to Edit
          </button>
        </div>
        <div className="kb-card overflow-hidden p-6 space-y-4">
          {cover && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={cover} alt={title} className="h-64 w-full rounded-xl object-cover" />
          )}
          <h2 className="text-2xl font-extrabold text-slate-900">{title || 'Untitled Product'}</h2>
          <p className="text-2xl font-extrabold text-brand-800">
            ₹{Number(pricePerUnit || 0).toLocaleString('en-IN')} / {unit} ({pricingMode})
          </p>
          <p className="text-sm text-slate-700">{description}</p>
          <p className="text-xs text-slate-500">
            Location: {villageCity ? `${villageCity}, ` : ''}{district}, {state} • Stock: {availableQty} {unit}
          </p>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => handleSaveProduct('draft')} disabled={saving} className="kb-btn-secondary flex-1">
              Save Draft
            </button>
            <button type="button" onClick={() => handleSaveProduct('published')} disabled={saving} className="kb-btn-primary flex-1">
              Publish Product
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Create New Crop Listing</h1>
        <p className="text-sm text-slate-600">
          Fill in your crop details clearly so buyers understand quality, quantity, and price.
        </p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>}

      {/* 1. Basic Information */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">1. Basic Information</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Product Name *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., HD-3086 Milling Wheat" className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Category *</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="kb-input">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Crop Type *</label>
            <input type="text" value={cropType} onChange={(e) => setCropType(e.target.value)} placeholder="e.g., Wheat, Paddy, Onion" className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Variety</label>
            <input type="text" value={variety} onChange={(e) => setVariety(e.target.value)} placeholder="e.g., PB-1121" className="kb-input" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Description *</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe cleaning, drying, grading, or harvest condition..." className="kb-input" />
        </div>
      </section>

      {/* 2. Product Details */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">2. Quality & Harvest Details</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Quality Grade</label>
            <input type="text" value={qualityGrade} onChange={(e) => setQualityGrade(e.target.value)} placeholder="e.g., Grade A / FAQ" className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Moisture % (Optional)</label>
            <input type="number" step="0.1" value={moisturePct} onChange={(e) => setMoisturePct(e.target.value)} placeholder="e.g., 11.5" className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Harvest Date</label>
            <input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Production Year</label>
            <input type="number" value={productionYear} onChange={(e) => setProductionYear(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Packaging Type</label>
            <input type="text" value={packagingType} onChange={(e) => setPackagingType(e.target.value)} placeholder="50 kg Bag / Crate" className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Storage Conditions</label>
            <input type="text" value={storageConditions} onChange={(e) => setStorageConditions(e.target.value)} placeholder="Dry godown / Cold store" className="kb-input" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Organic Status</label>
            <select value={organicStatus} onChange={(e) => setOrganicStatus(e.target.value as OrganicStatus)} className="kb-input">
              <option value="conventional">Conventional</option>
              <option value="natural_unverified">Natural Farming (Unverified)</option>
              <option value="certified_with_evidence">Certified Organic (Requires Evidence URL)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Farming Method</label>
            <input type="text" value={farmingMethod} onChange={(e) => setFarmingMethod(e.target.value)} placeholder="e.g., DSR / Drip / Zero-Till" className="kb-input" />
          </div>
        </div>
        {organicStatus === 'certified_with_evidence' && (
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Certification Evidence URL *</label>
            <input type="url" value={organicEvidenceUrl} onChange={(e) => setOrganicEvidenceUrl(e.target.value)} placeholder="https://..." className="kb-input" />
          </div>
        )}
      </section>

      {/* 3. Quantity & Pricing */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">3. Quantity & Pricing</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Available Quantity *</label>
            <input type="number" step="0.1" min="0.1" value={availableQty} onChange={(e) => setAvailableQty(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Unit *</label>
            <select value={unit} onChange={(e) => setUnit(e.target.value as ProductUnit)} className="kb-input">
              <option value="kg">kg</option>
              <option value="quintal">quintal</option>
              <option value="tonne">tonne</option>
              <option value="bag">bag</option>
              <option value="piece">piece</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Price per {unit} (₹) *</label>
            <input type="number" min="1" value={pricePerUnit} onChange={(e) => setPricePerUnit(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Min Order Qty</label>
            <input type="number" min="1" value={minOrderQty} onChange={(e) => setMinOrderQty(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Max Order Qty (Optional)</label>
            <input type="number" min="1" value={maxOrderQty} onChange={(e) => setMaxOrderQty(e.target.value)} className="kb-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Pricing Mode</label>
            <select value={pricingMode} onChange={(e) => setPricingMode(e.target.value as PricingMode)} className="kb-input">
              <option value="fixed">Fixed Price</option>
              <option value="negotiable">Negotiable</option>
            </select>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={bulkAvailable} onChange={(e) => setBulkAvailable(e.target.checked)} />
          <span>Bulk orders supported</span>
        </label>
      </section>

      {/* 4. Location & Availability */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">4. Pickup Location & Availability</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select value={state} onChange={(e) => { setState(e.target.value); const f = INDIAN_STATES.find((s) => s.state === e.target.value); if (f) setDistrict(f.districts[0]); }} className="kb-input">
            {INDIAN_STATES.map((s) => <option key={s.state} value={s.state}>{s.state}</option>)}
          </select>
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className="kb-input">
            {stateObj.districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input type="text" value={villageCity} onChange={(e) => setVillageCity(e.target.value)} placeholder="Village / City" className="kb-input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input type="text" value={pickupLocationLabel} onChange={(e) => setPickupLocationLabel(e.target.value)} placeholder="General pickup area (never private home address)" className="kb-input" />
          <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)} className="kb-input">
            <option value="in_stock">In Stock</option>
            <option value="limited_stock">Limited Stock</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="seasonal">Seasonal Availability</option>
          </select>
        </div>
        {availabilityStatus === 'seasonal' && (
          <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="kb-input" />
        )}
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={deliveryAvailable} onChange={(e) => setDeliveryAvailable(e.target.checked)} />
          <span>Regional delivery available</span>
        </label>
      </section>

      {/* 5. Images */}
      <section className="kb-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-slate-900">5. Crop Photographs (Compressed automatically)</h2>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-500 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800 hover:bg-brand-100">
          <ImagePlus className="h-5 w-5" />
          <span>Select JPEG / PNG / WebP Photos</span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleImagePick} className="hidden" />
        </label>

        {images.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {images.map((img, idx) => (
              <div key={img.id} className="rounded-xl border border-stone-200 p-2 space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.previewUrl} alt="" className="h-32 w-full rounded-lg object-cover" />
                <div className="flex items-center justify-between text-xs">
                  <button type="button" onClick={() => setCoverImage(img.id)} className={`font-bold ${img.isCover ? 'text-brand-700' : 'text-slate-500'}`}>
                    {img.isCover ? '★ Cover' : 'Set Cover'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveImage(idx, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => moveImage(idx, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => removeImage(img.id)} aria-label="Remove" className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Actions: Save Draft, Preview, Publish Product */}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => handleSaveProduct('draft')} disabled={saving} className="kb-btn-secondary flex-1">
          <Save className="h-4 w-4" /> Save Draft
        </button>
        <button type="button" onClick={() => setPreviewMode(true)} className="kb-btn-secondary flex-1">
          <Eye className="h-4 w-4" /> Preview
        </button>
        <button type="button" onClick={() => handleSaveProduct('published')} disabled={saving} className="kb-btn-primary flex-1">
          <Send className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Product'}
        </button>
      </div>
    </div>
  );
}
