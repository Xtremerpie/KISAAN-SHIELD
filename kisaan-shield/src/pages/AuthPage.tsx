import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { INDIAN_REGIONS } from '../data/indianRegions';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  sendPasswordReset,
  signInWithEmail,
  signUpWithEmail,
} from '../services/auth.service';

export function AuthPage() {
  const { t, language } = useLanguage();
  const { enterDemoUser, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [state, setState] = useState(INDIAN_REGIONS[0].state);
  const [district, setDistrict] = useState(INDIAN_REGIONS[0].districts[0]);
  const [blockTehsil, setBlockTehsil] = useState('');
  const [role, setRole] = useState<'farmer' | 'buyer'>('farmer');
  const [majorCropsText, setMajorCropsText] = useState('Wheat, Paddy');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const selectedStateObj = INDIAN_REGIONS.find((r) => r.state === state) ?? INDIAN_REGIONS[0];

  const handleStateChange = (newState: string) => {
    setState(newState);
    const obj = INDIAN_REGIONS.find((r) => r.state === newState);
    if (obj && obj.districts.length > 0) {
      setDistrict(obj.districts[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        await refreshProfile();
        navigate('/profile');
      } else if (mode === 'register') {
        await signUpWithEmail({
          email,
          password,
          fullName,
          preferredLanguage: language,
          state,
          district,
          blockTehsil,
          role,
          majorCrops: majorCropsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
        setMessage('Account created! Please check your email if verification is enabled, or sign in.');
        setMode('login');
      } else {
        await sendPasswordReset(email);
        setMessage('Password reset instructions sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnterDemo = () => {
    enterDemoUser();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="ks-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {mode === 'login' ? 'Sign In to KISAAN SHIELD' : mode === 'register' ? 'Create Farmer / Buyer Account' : 'Reset Password'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Explore the platform freely, or sign in to post in communities, record crop surveys, and manage marketplace listings.
        </p>

        {!isSupabaseConfigured && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="space-y-2">
                <p className="font-semibold">
                  Supabase credentials are not configured yet (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
                </p>
                <p className="text-xs">
                  To explore the interface without a live database, you can open a preview farmer profile below.
                </p>
                <button type="button" onClick={handleEnterDemo} className="ks-btn-primary py-2 text-sm">
                  Open Preview Farmer Profile
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2 border-b border-stone-200 pb-3 dark:border-emerald-950">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); setMessage(null); }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              mode === 'login' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-200'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); setMessage(null); }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              mode === 'register' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-200'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => { setMode('reset'); setError(null); setMessage(null); }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              mode === 'reset' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-200'
            }`}
          >
            Reset Password
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-sm font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Gurpreet Singh"
                  className="ks-input"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">State</label>
                  <select
                    value={state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="ks-input"
                  >
                    {INDIAN_REGIONS.map((r) => (
                      <option key={r.state} value={r.state}>{r.state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">District</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="ks-input"
                  >
                    {selectedStateObj.districts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">Block / Tehsil (Optional)</label>
                  <input
                    type="text"
                    value={blockTehsil}
                    onChange={(e) => setBlockTehsil(e.target.value)}
                    placeholder="e.g., Jagraon"
                    className="ks-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Primary Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'farmer' | 'buyer')}
                    className="ks-input"
                  >
                    <option value="farmer">Farmer</option>
                    <option value="buyer">Agricultural Buyer</option>
                  </select>
                </div>
              </div>

              {role === 'farmer' && (
                <div>
                  <label className="mb-1 block text-sm font-semibold">Major Crops Grown (comma separated)</label>
                  <input
                    type="text"
                    value={majorCropsText}
                    onChange={(e) => setMajorCropsText(e.target.value)}
                    placeholder="Wheat, Paddy, Mustard"
                    className="ks-input"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1 block text-sm font-semibold">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="ks-input"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-sm font-semibold">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="ks-input"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isSupabaseConfigured}
            className="ks-btn-primary w-full"
          >
            {mode === 'login' ? <LogIn className="h-5 w-5" /> : mode === 'register' ? <UserPlus className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            <span>
              {loading
                ? t.common.loading
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
