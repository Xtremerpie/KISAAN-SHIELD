'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, LogIn, ShieldAlert, UserPlus } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { INDIAN_STATES } from '@/lib/regions';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { isDemoModeEnabled } from '@/lib/demo-data';

export default function AuthPage() {
  const { lang, refreshUser, enterDevDemoUser } = useBazaar();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState(INDIAN_STATES[0].state);
  const [district, setDistrict] = useState(INDIAN_STATES[0].districts[0]);
  const [villageCity, setVillageCity] = useState('');
  const [accountType, setAccountType] = useState<'buyer' | 'seller' | 'both'>('seller');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const stateObj = INDIAN_STATES.find((s) => s.state === state) ?? INDIAN_STATES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = createClient();
    if (!supabase) {
      setError('Supabase is not configured. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signErr) throw signErr;
        await refreshUser();
        router.push('/');
      } else if (mode === 'register') {
        const { data, error: regErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              preferred_language: lang,
              state,
              district,
            },
          },
        });
        if (regErr) throw regErr;

        if (data.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName,
            preferred_language: lang,
            state,
            district,
            village_city: villageCity || null,
            mobile_number: mobile || null,
            email,
          });

          const rolesToAdd =
            accountType === 'both' ? ['buyer', 'seller'] : [accountType];
          for (const role of rolesToAdd) {
            await supabase
              .from('user_roles')
              .upsert({ user_id: data.user.id, role }, { onConflict: 'user_id,role' });
          }

          if (accountType === 'seller' || accountType === 'both') {
            await supabase.from('seller_profiles').upsert(
              {
                user_id: data.user.id,
                farmer_business_name: fullName,
                state,
                district,
                village_city: villageCity || null,
                preferred_language: lang,
                verification_status: 'unverified',
              },
              { onConflict: 'user_id' }
            );
          }
        }
        setMessage('Account created! Verify your email if required, or sign in now.');
        setMode('login');
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (resetErr) throw resetErr;
        setMessage('Password reset email sent.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="kb-card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {mode === 'login'
            ? 'Login to KISAAN BAZAAR'
            : mode === 'register'
              ? 'Register Farmer or Buyer Account'
              : 'Password Recovery'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Shared Supabase authentication compatible with KISAAN SHIELD accounts.
        </p>

        {!isSupabaseConfigured && isDemoModeEnabled && (
          <div className="mt-4 space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="flex items-start gap-2 font-bold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Development Demo Mode (Supabase credentials not set)</span>
            </div>
            <p>Test local buyer or seller flows without a live Supabase connection:</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  enterDevDemoUser('seller');
                  router.push('/dashboard/farmer');
                }}
                className="kb-btn-primary py-2 text-xs"
              >
                Enter Demo Farmer Account
              </button>
              <button
                type="button"
                onClick={() => {
                  enterDevDemoUser('buyer');
                  router.push('/dashboard/buyer');
                }}
                className="kb-btn-secondary py-2 text-xs"
              >
                Enter Demo Buyer Account
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2 border-b border-stone-200 pb-3">
          {(['login', 'register', 'reset'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
                setMessage(null);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${
                mode === m ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700'
              }`}
            >
              {m === 'reset' ? 'Forgot Password' : m}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Harpreet Singh"
                    className="kb-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    className="kb-input"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">State *</label>
                  <select
                    value={state}
                    onChange={(e) => {
                      const next = e.target.value;
                      setState(next);
                      const found = INDIAN_STATES.find((s) => s.state === next);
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
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="kb-input"
                  >
                    {stateObj.districts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Village / City</label>
                  <input
                    type="text"
                    value={villageCity}
                    onChange={(e) => setVillageCity(e.target.value)}
                    placeholder="Optional"
                    className="kb-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Account Type *</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as 'buyer' | 'seller' | 'both')}
                  className="kb-input"
                >
                  <option value="seller">Farmer / Seller</option>
                  <option value="buyer">Agricultural Buyer</option>
                  <option value="both">Both Farmer & Buyer</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="kb-input"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="kb-input"
              />
            </div>
          )}

          <button type="submit" disabled={loading || !isSupabaseConfigured} className="kb-btn-primary w-full">
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : mode === 'register' ? <UserPlus className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            <span>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Email'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
