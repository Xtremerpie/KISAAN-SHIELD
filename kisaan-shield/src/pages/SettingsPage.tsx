import { Link } from 'react-router-dom';
import { Globe, Monitor, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme, type ThemePreference } from '../contexts/ThemeContext';
import { SUPPORTED_LANGUAGES } from '../locales';
import { isSupabaseConfigured } from '../lib/supabase';

export function SettingsPage() {
  const { t, language, setLanguage } = useLanguage();
  const { preference, setPreference } = useTheme();
  const { user, isDemoSession, enterDemoUser, logout } = useAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {t.nav.settings}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t.settings.subtitle}
        </p>
      </div>

      {/* Language Selection */}
      <section className="ks-card space-y-3 p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-brand-700 dark:text-brand-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.common.selectLanguage}
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                language === lang.code
                  ? 'border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-500 dark:bg-brand-950 dark:text-brand-100'
                  : 'border-stone-200 hover:bg-stone-50 dark:border-emerald-900 dark:hover:bg-emerald-950/50'
              }`}
            >
              <span className="block text-base font-bold">{lang.nativeName}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{lang.englishName}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Light / Dark Mode */}
      <section className="ks-card space-y-3 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.settings.themeHeading}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { id: 'light', label: t.common.themeLight, icon: Sun },
              { id: 'dark', label: t.common.themeDark, icon: Moon },
              { id: 'system', label: t.common.themeSystem, icon: Monitor },
            ] as Array<{ id: ThemePreference; label: string; icon: typeof Sun }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPreference(opt.id)}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                preference === opt.id
                  ? 'border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-500 dark:bg-brand-950 dark:text-brand-100'
                  : 'border-stone-200 text-slate-700 hover:bg-stone-50 dark:border-emerald-900 dark:text-slate-200 dark:hover:bg-emerald-950/50'
              }`}
            >
              <opt.icon className="h-4 w-4" />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Account & Exhibition Demo Controls */}
      <section className="ks-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-brand-700 dark:text-brand-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.settings.accountHeading}
          </h2>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          Database Status:{' '}
          <strong>
            {isSupabaseConfigured
              ? 'Live Supabase Connected'
              : 'Demonstration Mode (Supabase not configured)'}
          </strong>
        </p>

        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-50 p-4 dark:bg-[#0e1611]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">{user.full_name}</p>
              <p className="text-xs text-slate-500">
                {user.district}, {user.state} {isDemoSession ? '• Demo Farmer Session' : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/profile" className="ks-btn-secondary text-xs">
                {t.nav.profile}
              </Link>
              <button type="button" onClick={logout} className="ks-btn-secondary text-xs text-red-700 dark:text-red-300">
                {t.nav.logout}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Link to="/auth" className="ks-btn-primary text-sm">
              {t.common.signInNow}
            </Link>
            <button type="button" onClick={enterDemoUser} className="ks-btn-secondary text-sm">
              <ShieldCheck className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>Try Exhibition Demo Farmer Account</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
