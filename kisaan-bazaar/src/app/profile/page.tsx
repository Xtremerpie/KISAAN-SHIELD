'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useBazaar } from '@/contexts/BazaarContext';
import { INDIAN_STATES } from '@/lib/regions';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SupportedLang } from '@/lib/types';

export default function ProfilePage() {
  const { user, refreshUser, signOut, setLang } = useBazaar();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [state, setState] = useState(user?.state ?? INDIAN_STATES[0].state);
  const [district, setDistrict] = useState(user?.district ?? INDIAN_STATES[0].districts[0]);
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLang>(user?.preferredLanguage ?? 'en');
  const [msg, setMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Profile</h1>
        <Link href="/auth" className="kb-btn-primary">Login / Register</Link>
      </div>
    );
  }

  const stateObj = INDIAN_STATES.find((s) => s.state === state) ?? INDIAN_STATES[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLang(preferredLanguage);
    const supabase = createClient();
    if (supabase && isSupabaseConfigured && !user.isDemoAccount) {
      await supabase
        .from('profiles')
        .update({ full_name: fullName, state, district, preferred_language: preferredLanguage })
        .eq('id', user.id);
      await refreshUser();
      setMsg('Profile updated.');
    } else {
      setMsg('Language preference saved locally.');
    }
  };

  return (
    <div className="mx-auto max-w-xl kb-card space-y-5 p-6 sm:p-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{user.fullName}</h1>
        <p className="text-xs text-slate-500">Roles: {user.roles.join(', ')}</p>
      </div>

      {msg && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{msg}</div>}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Full Name</label>
          <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="kb-input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">State</label>
            <select value={state} onChange={(e) => { setState(e.target.value); const f = INDIAN_STATES.find((s) => s.state === e.target.value); if (f) setDistrict(f.districts[0]); }} className="kb-input">
              {INDIAN_STATES.map((s) => <option key={s.state} value={s.state}>{s.state}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">District</label>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="kb-input">
              {stateObj.districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Language</label>
          <select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value as SupportedLang)} className="kb-input">
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button type="submit" className="kb-btn-primary">Save Changes</button>
          <button type="button" onClick={signOut} className="kb-btn-secondary">Sign Out</button>
        </div>
      </form>
    </div>
  );
}
