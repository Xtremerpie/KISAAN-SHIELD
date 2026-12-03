'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';

interface AdminSnapshot {
  profiles: Array<{ id: string; full_name: string; state: string; district: string; is_suspended: boolean }>;
  sellers: Array<{ id: string; farmer_business_name: string; state: string; district: string; verification_status: string }>;
  products: Array<{ id: string; title: string; crop_type: string; listing_status: string; price_per_unit: number; unit: string }>;
  categories: Array<{ id: string; name_en: string; slug: string; is_active: boolean }>;
  orders: Array<{ id: string; status: string; total_amount: number; is_sandbox: boolean }>;
  payments: Array<{ id: string; provider: string; amount_paise: number; status: string; is_sandbox: boolean }>;
  settlements: Array<{ id: string; gross_amount: number; net_payout_amount: number; status: string; is_sandbox: boolean }>;
  complaints: Array<{ id: string; target_type: string; reason: string; status: string }>;
}

export default function AdminPage() {
  const { user } = useBazaar();
  const [data, setData] = useState<AdminSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'sellers' | 'products' | 'categories' | 'orders' | 'complaints' | 'users'>('overview');
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatHi, setNewCatHi] = useState('');
  const [newCatPa, setNewCatPa] = useState('');

  const loadAdmin = async () => {
    setError(null);
    const res = await fetch('/api/admin/overview');
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Administrator access denied.');
      return;
    }
    setData(json as AdminSnapshot);
  };

  useEffect(() => {
    if (user) loadAdmin();
  }, [user]);

  const runAction = async (action: string, targetId?: string, value?: string | boolean, payload?: Record<string, unknown>) => {
    await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, targetId, value, payload }),
    });
    loadAdmin();
  };

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <ShieldCheck className="mx-auto h-10 w-10 text-brand-700" />
        <h1 className="text-xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-slate-600">Sign in with an administrator account to continue.</p>
        <Link href="/auth" className="kb-btn-primary">Login</Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="kb-card mx-auto max-w-xl p-8 space-y-3">
        <h1 className="text-xl font-bold text-red-700">Access Restricted</h1>
        <p className="text-sm text-slate-700">{error}</p>
        <p className="text-xs text-slate-500">
          Admin access is enforced server-side via the PostgreSQL `user_roles` table (`role = &apos;admin&apos;`). See README for admin bootstrap instructions.
        </p>
      </div>
    );
  }

  if (!data) {
    return <div className="kb-card p-8 text-center text-sm">Loading administrator console...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">KISAAN BAZAAR Admin Console</h1>
        <p className="text-sm text-slate-600">Server-verified moderation, seller verification, categories, and sandbox payments.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['overview', 'sellers', 'products', 'categories', 'orders', 'complaints', 'users'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-xs font-bold capitalize ${
              tab === t ? 'bg-brand-700 text-white' : 'bg-white border border-stone-300 text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="kb-card p-4"><span className="text-xs text-slate-500">Users</span><p className="text-2xl font-extrabold">{data.profiles.length}</p></div>
          <div className="kb-card p-4"><span className="text-xs text-slate-500">Sellers</span><p className="text-2xl font-extrabold">{data.sellers.length}</p></div>
          <div className="kb-card p-4"><span className="text-xs text-slate-500">Products</span><p className="text-2xl font-extrabold">{data.products.length}</p></div>
          <div className="kb-card p-4"><span className="text-xs text-slate-500">Orders</span><p className="text-2xl font-extrabold">{data.orders.length}</p></div>
        </div>
      )}

      {tab === 'sellers' && (
        <div className="kb-card space-y-3 p-5">
          <h2 className="font-bold">Seller Verification Queue</h2>
          {data.sellers.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 text-sm">
              <div>
                <p className="font-bold">{s.farmer_business_name}</p>
                <p className="text-xs text-slate-500">{s.district}, {s.state} • Status: <strong>{s.verification_status}</strong></p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => runAction('set_seller_verification', s.id, 'verified')} className="kb-btn-primary py-1.5 text-xs">Approve</button>
                <button type="button" onClick={() => runAction('set_seller_verification', s.id, 'rejected')} className="kb-btn-secondary py-1.5 text-xs text-red-600">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'products' && (
        <div className="kb-card space-y-3 p-5">
          <h2 className="font-bold">Product Moderation</h2>
          {data.products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 text-sm">
              <div>
                <p className="font-bold">{p.title}</p>
                <p className="text-xs text-slate-500">₹{p.price_per_unit}/{p.unit} • Status: {p.listing_status}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => runAction('set_product_status', p.id, 'published')} className="kb-btn-primary py-1.5 text-xs">Approve</button>
                <button type="button" onClick={() => runAction('set_product_status', p.id, 'rejected')} className="kb-btn-secondary py-1.5 text-xs text-red-600">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'categories' && (
        <div className="kb-card space-y-4 p-5">
          <h2 className="font-bold">Manage Categories</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction('create_category', undefined, undefined, { name_en: newCatEn, name_hi: newCatHi, name_pa: newCatPa });
              setNewCatEn(''); setNewCatHi(''); setNewCatPa('');
            }}
            className="grid gap-2 sm:grid-cols-4"
          >
            <input type="text" required value={newCatEn} onChange={(e) => setNewCatEn(e.target.value)} placeholder="English Name" className="kb-input" />
            <input type="text" value={newCatHi} onChange={(e) => setNewCatHi(e.target.value)} placeholder="Hindi Name" className="kb-input" />
            <input type="text" value={newCatPa} onChange={(e) => setNewCatPa(e.target.value)} placeholder="Punjabi Name" className="kb-input" />
            <button type="submit" className="kb-btn-primary">Add Category</button>
          </form>
          {data.categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between border-b border-stone-100 pb-2 text-sm">
              <span>{c.name_en} ({c.slug})</span>
              <button type="button" onClick={() => runAction('toggle_category', c.id, !c.is_active)} className="kb-btn-secondary py-1 text-xs">
                {c.is_active ? 'Disable' : 'Enable'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'orders' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="kb-card space-y-2 p-5">
            <h2 className="font-bold">Recent Orders & Payments</h2>
            {data.payments.map((pay) => (
              <div key={pay.id} className="rounded-lg bg-stone-50 p-2.5 text-xs">
                Provider: {pay.provider} • ₹{(pay.amount_paise / 100).toLocaleString('en-IN')} • Status: <strong>{pay.status}</strong> {pay.is_sandbox ? '(Sandbox)' : ''}
              </div>
            ))}
          </div>
          <div className="kb-card space-y-2 p-5">
            <h2 className="font-bold">Seller Settlement Ledger</h2>
            {data.settlements.map((st) => (
              <div key={st.id} className="rounded-lg bg-stone-50 p-2.5 text-xs">
                Gross: ₹{st.gross_amount} • Net: ₹{st.net_payout_amount} • Status: <strong>{st.status}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="kb-card space-y-3 p-5">
          <h2 className="font-bold">Complaints & Reports</h2>
          {data.complaints.length === 0 ? (
            <p className="text-xs text-slate-500">No complaints recorded.</p>
          ) : (
            data.complaints.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b border-stone-100 pb-2 text-sm">
                <div>
                  <p className="font-bold">{c.target_type}: {c.reason}</p>
                  <p className="text-xs text-slate-500">Status: {c.status}</p>
                </div>
                <button type="button" onClick={() => runAction('resolve_complaint', c.id, 'resolved')} className="kb-btn-secondary py-1 text-xs">
                  Mark Resolved
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="kb-card space-y-3 p-5">
          <h2 className="font-bold">Registered Users</h2>
          {data.profiles.map((u) => (
            <div key={u.id} className="flex items-center justify-between border-b border-stone-100 pb-2 text-sm">
              <span>{u.full_name} ({u.district}, {u.state})</span>
              <button type="button" onClick={() => runAction('suspend_user', u.id, !u.is_suspended)} className="kb-btn-secondary py-1 text-xs">
                {u.is_suspended ? 'Unsuspend' : 'Suspend'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
