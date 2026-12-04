'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, PlusCircle, ShieldCheck, Store } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { INDIAN_STATES } from '@/lib/regions';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function SellPage() {
  const { user, refreshUser } = useBazaar();
  const router = useRouter();

  const [businessName, setBusinessName] = useState(user?.fullName ?? '');
  const [state, setState] = useState(user?.state ?? INDIAN_STATES[0].state);
  const [district, setDistrict] = useState(user?.district ?? INDIAN_STATES[0].districts[0]);
  const [villageCity, setVillageCity] = useState(user?.villageCity ?? '');
  const [shortDesc, setShortDesc] = useState('');
  const [deliveryRegions, setDeliveryRegions] = useState('');
  const [requestVerify, setRequestVerify] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stateObj = INDIAN_STATES.find((s) => s.state === state) ?? INDIAN_STATES[0];

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-xl p-8 text-center space-y-4">
        <Store className="mx-auto h-10 w-10 text-brand-700" />
        <h1 className="text-2xl font-extrabold text-slate-900">Start Selling on KISAAN BAZAAR</h1>
        <p className="text-sm text-slate-600">
          Sign in or register a Farmer account to list your crops, set prices, and receive buyer orders.
        </p>
        <Link href="/auth" className="kb-btn-primary">Login / Register as Farmer</Link>
      </div>
    );
  }

  // A seller role without its seller_profiles row is an incomplete onboarding
  // state; keep the form available so the user can repair it.
  if (user.sellerProfileId) {
    return (
      <div className="kb-card mx-auto max-w-xl p-8 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-10 w-10 text-brand-700" />
        <h1 className="text-2xl font-extrabold text-slate-900">Your Seller Account is Ready</h1>
        <p className="text-sm text-slate-600">
          Add a new crop listing with photos and pricing, or manage your existing stock and orders.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/dashboard/farmer/products/new" className="kb-btn-primary">
            <PlusCircle className="h-4 w-4" />
            <span>Add New Product</span>
          </Link>
          <Link href="/dashboard/farmer" className="kb-btn-secondary">
            Open Farmer Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in the KISAAN BAZAAR Vercel project.');
      return;
    }
    if (!businessName.trim()) {
      setError('Please enter your farmer or farm business name.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const { error: profileError } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          full_name: user.fullName || businessName.trim(),
          email: user.email ?? null,
          state,
          district,
          village_city: villageCity.trim() || null,
          preferred_language: user.preferredLanguage,
        },
        { onConflict: 'id' }
      );
      if (profileError) throw new Error(`Profile setup failed: ${profileError.message}`);

      const { data: existingSellerRole, error: roleReadError } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', user.id)
        .eq('role', 'seller')
        .maybeSingle();
      if (roleReadError) throw new Error(`Could not check seller role: ${roleReadError.message}`);
      if (!existingSellerRole) {
        const { error: roleInsertError } = await supabase
          .from('user_roles')
          .insert({ user_id: user.id, role: 'seller' });
        if (roleInsertError) throw new Error(`Seller role setup failed: ${roleInsertError.message}`);
      }

      const { error: spErr } = await supabase.from('seller_profiles').upsert(
        {
          user_id: user.id,
          farmer_business_name: businessName.trim(),
          state,
          district,
          village_city: villageCity || null,
          short_description: shortDesc || null,
          preferred_language: user.preferredLanguage,
          available_delivery_regions: deliveryRegions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          verification_status: requestVerify ? 'pending' : 'unverified',
        },
        { onConflict: 'user_id' }
      );
      if (spErr) throw new Error(`Seller profile save failed: ${spErr.message}`);
      await refreshUser();
      router.push('/dashboard/farmer/products/new');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save seller profile. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="kb-card p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Farmer Seller Onboarding</h1>
          <p className="mt-1 text-sm text-slate-600">
            Set up your farm profile so buyers see your district and crop details. Private addresses are never shown publicly.
          </p>
        </div>

        {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</div>}

        <form onSubmit={handleOnboard} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Farmer / Farm Business Name *</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="kb-input"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">State *</label>
              <select
                value={state}
                onChange={(e) => {
                  setState(e.target.value);
                  const found = INDIAN_STATES.find((s) => s.state === e.target.value);
                  if (found) setDistrict(found.districts[0]);
                }}
                className="kb-input"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.state} value={s.state}>{s.state}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">District *</label>
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="kb-input">
                {stateObj.districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Village / City</label>
              <input type="text" value={villageCity} onChange={(e) => setVillageCity(e.target.value)} className="kb-input" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Delivery Regions (comma separated)</label>
            <input
              type="text"
              value={deliveryRegions}
              onChange={(e) => setDeliveryRegions(e.target.value)}
              placeholder="e.g., Ludhiana, Moga, Jagraon"
              className="kb-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Short Farm Description</label>
            <textarea rows={3} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="kb-input" />
          </div>

          <label className="flex items-start gap-2 rounded-xl bg-stone-50 p-3 text-xs text-slate-700">
            <input type="checkbox" checked={requestVerify} onChange={(e) => setRequestVerify(e.target.checked)} className="mt-0.5" />
            <span>
              <strong className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-brand-700" /> Request Admin Verification Review:</strong>{' '}
              Your profile will be marked &ldquo;Pending&rdquo; until an administrator verifies your details.
            </span>
          </label>

          <button type="submit" disabled={saving} className="kb-btn-primary w-full">
            {saving ? 'Saving...' : 'Complete Onboarding & Add First Crop'}
          </button>
        </form>
      </div>
    </div>
  );
}
