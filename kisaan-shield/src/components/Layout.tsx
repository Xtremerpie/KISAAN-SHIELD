import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Bot,
  Compass,
  HelpCircle,
  Home,
  LogIn,
  Menu,
  Mic,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  QrCode,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../locales';
import { isSupabaseConfigured } from '../lib/supabase';

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, language, setLanguage, showOnboarding, dismissOnboarding } = useLanguage();
  const { user, isDemoSession } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const bazaarUrl = import.meta.env.VITE_KISAAN_BAZAAR_URL as string | undefined;

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home },
    { to: '/mandi-connect', label: t.nav.mandi, icon: Users },
    { to: '/farm2fork', label: t.nav.farm2fork, icon: ShoppingBasket },
    { to: '/agricultural-helper', label: t.nav.helper, icon: Compass },
    { to: '/field-monitor', label: t.nav.monitor, icon: Activity },
    { to: '/kisaan-ai', label: t.nav.ai, icon: Bot },
    { to: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const handleLanguageChange = (code: SupportedLanguage) => {
    setLanguage(code);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-center text-xs font-semibold text-white sm:text-sm"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t.common.offlineBanner}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur dark:border-emerald-950 dark:bg-[#0f1813]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          {/* Brand Logo */}
          <Link to="/" className="flex min-w-0 items-center gap-2 focus:outline-none sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm sm:h-10 sm:w-10">
              <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                KISAAN SHIELD
              </span>
              <span className="hidden text-[11px] font-medium text-brand-700 dark:text-brand-400 sm:block">
                {isSupabaseConfigured ? t.common.liveConnected : t.common.demoMode}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          {!isHome ? (
            <nav aria-label="Section navigation" className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand-700 text-white dark:bg-brand-600'
                        : 'text-slate-700 hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-emerald-950'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <Link
                to="/architecture"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-emerald-950"
              >
                <span>{t.nav.architecture}</span>
              </Link>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-emerald-950"
              >
                <Settings className="h-4 w-4" />
                <span>{t.nav.settings}</span>
              </Link>
            </div>
          )}

          {/* Top-Right Controls: Voice AI Shortcut + Help + Profile/Login */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/kisaan-ai"
              title={t.home.heroVoicePrompt}
              aria-label={t.home.heroVoicePrompt}
              className="hidden items-center gap-1 rounded-xl border border-brand-200 bg-brand-50 px-2.5 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-200 sm:inline-flex"
            >
              <Mic className="h-4 w-4" />
            </Link>

            <Link
              to="/exhibition"
              title="Open Exhibition QR Hub"
              aria-label="Open Exhibition QR Hub"
              className="inline-flex items-center gap-1 rounded-xl border border-brand-200 bg-brand-50 px-2.5 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-200 sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Exhibition QR</span>
              <span className="sm:hidden">QR</span>
            </Link>

            <Link
              to="/help"
              className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-100 dark:border-emerald-900 dark:bg-[#16221b] dark:text-slate-100 dark:hover:bg-emerald-950 sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <HelpCircle className="h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
              <span>{t.nav.help}</span>
            </Link>

            {user ? (
              <Link
                to="/profile"
                className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-2.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 sm:gap-1.5 sm:px-3 sm:text-sm"
              >
                <User className="h-4 w-4 shrink-0" />
                <span className="max-w-[64px] truncate sm:max-w-[90px]">{user.full_name.split(' ')[0]}</span>
                {isDemoSession && <span className="hidden text-[10px] opacity-85 sm:inline">(Demo)</span>}
              </Link>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-2.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 sm:gap-1.5 sm:px-3.5 sm:text-sm"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span>{t.nav.login}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-800 dark:border-emerald-900 dark:bg-[#16221b] dark:text-slate-100 sm:h-10 sm:w-10 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3 dark:border-emerald-950 dark:bg-[#0f1813] lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold ${
                      isActive
                        ? 'bg-brand-700 text-white'
                        : 'bg-stone-100 text-slate-800 dark:bg-[#18261e] dark:text-slate-100'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
              <NavLink
                to="/architecture"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-3 text-sm font-semibold text-slate-800 dark:bg-[#18261e] dark:text-slate-100"
              >
                <Compass className="h-4 w-4 shrink-0" />
                <span>{t.nav.architecture}</span>
              </NavLink>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Quick Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-stone-200 bg-white/95 py-1.5 backdrop-blur dark:border-emerald-950 dark:bg-[#0f1813]/95 lg:hidden"
      >
        {[
          { to: '/', label: t.nav.home, icon: Home },
          { to: '/mandi-connect', label: t.nav.mandi, icon: Users },
          { to: '/agricultural-helper', label: t.nav.helper, icon: Compass },
          { to: '/kisaan-ai', label: t.nav.ai, icon: Bot },
        ].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-1 py-1 text-[11px] font-semibold ${
                isActive
                  ? 'text-brand-700 dark:text-brand-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            <span className="max-w-full truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Consistent Footer with Discreet Xtremerpie Credit */}
      <footer className="border-t border-stone-200 bg-white py-6 pb-24 text-xs text-slate-600 dark:border-emerald-950 dark:bg-[#0c130f] dark:text-slate-400 lg:pb-6">
        <div className="mx-auto max-w-6xl space-y-3 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>KISAAN SHIELD</span>
              <span className="font-normal text-slate-500">— {t.brand.tagline}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/about" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.nav.about}
              </Link>
              <Link to="/help" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.nav.help}
              </Link>
              <Link to="/about#privacy" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.footer.privacy}
              </Link>
              <Link to="/about#terms" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.footer.terms}
              </Link>
              {bazaarUrl ? (
                <a
                  href={bazaarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-700 hover:underline dark:text-brand-400"
                >
                  KISAAN BAZAAR ↗
                </a>
              ) : (
                <Link to="/farm2fork" className="font-semibold hover:text-brand-700 dark:hover:text-brand-400">
                  KISAAN BAZAAR
                </Link>
              )}
              <Link to="/architecture" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.nav.architecture}
              </Link>
              <Link to="/settings" className="hover:text-brand-700 dark:hover:text-brand-400">
                {t.nav.settings}
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-[11px] text-slate-500 dark:border-emerald-950/60 dark:text-slate-500">
            <span>Kisan Call Centre (Govt. of India): 1800-180-1551</span>
            <span>Developed by Xtremerpie</span>
          </div>
        </div>
      </footer>

      {/* Language Onboarding Modal */}
      {showOnboarding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-lang-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="ks-card w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 text-brand-700 dark:text-brand-400">
              <ShieldCheck className="h-7 w-7" />
              <h2 id="onboarding-lang-title" className="text-lg font-bold text-slate-900 dark:text-white">
                {t.common.chooseLanguageTitle}
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.common.chooseLanguageHint}</p>
            <div className="mt-4 grid gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                    language === lang.code
                      ? 'border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-500 dark:bg-brand-950 dark:text-brand-100'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-emerald-900 dark:hover:bg-emerald-950/50'
                  }`}
                >
                  <div>
                    <span className="block text-base font-bold">{lang.nativeName}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {lang.englishName} ({lang.scriptLabel})
                    </span>
                  </div>
                  {language === lang.code && (
                    <span className="rounded-full bg-brand-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                      Selected
                    </span>
                  )}
                </button>
              ))}
            </div>
            <button type="button" onClick={dismissOnboarding} className="ks-btn-primary mt-5 w-full">
              {t.common.continueBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
