import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { DemoBadge } from '../components/DemoBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { INDIAN_REGIONS } from '../data/indianRegions';
import { isSupabaseConfigured } from '../lib/supabase';
import { updateOwnProfile } from '../services/auth.service';

export function ProfilePage() {
  const { user, isDemoSession, refreshProfile, logout } = useAuth();
  const { t, setLanguage } = useLanguage();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [state, setState] = useState(user?.state ?? 'Punjab');
  const [district, setDistrict] = useState(user?.district ?? 'Ludhiana');
  const [blockTehsil, setBlockTehsil] = useState(user?.block_tehsil ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'hi' | 'pa'>(
    user?.preferred_language ?? 'en'
  );
  const [majorCrops, setMajorCrops] = useState((user?.major_crops ?? []).join(', '));
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="ks-card mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t.nav.profile}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.common.requiresLogin}</p>
        <Link to="/auth" className="ks-btn-primary mt-5">
          {t.common.signInNow}
        </Link>
      </div>
    );
  }

  const stateObj = INDIAN_REGIONS.find((r) => r.state === state) ?? INDIAN_REGIONS[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      setLanguage(preferredLanguage);
      if (isSupabaseConfigured && !isDemoSession) {
        await updateOwnProfile(user.id, {
          full_name: fullName,
          state,
          district,
          block_tehsil: blockTehsil || null,
          preferred_language: preferredLanguage,
          major_crops: majorCrops
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
        await refreshProfile();
        setStatusMsg('Profile updated in Supabase.');
      } else {
        setStatusMsg('Language preference saved locally. Connect Supabase to persist profile edits to database.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="ks-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-200">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user.full_name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Roles: {user.roles.join(', ')} • {user.district}, {user.state}
              </p>
            </div>
          </div>
          {isDemoSession && <DemoBadge label={t.common.demoMode} />}
        </div>

        {statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="ks-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'hi' | 'pa')}
                className="ks-input"
              >
                <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-semibold">State</label>
              <select
                value={state}
                onChange={(e) => {
                  const next = e.target.value;
                  setState(next);
                  const found = INDIAN_REGIONS.find((r) => r.state === next);
                  if (found) setDistrict(found.districts[0]);
                }}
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
                {stateObj.districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Block / Tehsil</label>
              <input
                type="text"
                value={blockTehsil}
                onChange={(e) => setBlockTehsil(e.target.value)}
                className="ks-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">Major Crops Grown</label>
            <input
              type="text"
              value={majorCrops}
              onChange={(e) => setMajorCrops(e.target.value)}
              placeholder="Wheat, Paddy, Mustard"
              className="ks-input"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" disabled={saving} className="ks-btn-primary">
              {saving ? t.common.loading : t.common.save}
            </button>
            <button type="button" onClick={logout} className="ks-btn-secondary">
              {t.nav.logout}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
