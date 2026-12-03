'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Globe,
  HelpCircle,
  Home,
  Package,
  PlusCircle,
  Search,
  ShoppingCart,
  Store,
  User,
} from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { getBazaarText } from '@/lib/i18n';
import type { SupportedLang } from '@/lib/types';

const SHIELD_URL = process.env.NEXT_PUBLIC_KISAAN_SHIELD_URL || 'https://kisaanshield.in';

export function Navbar() {
  const { lang, setLang, user, cart } = useBazaar();
  const t = getBazaarText(lang);
  const pathname = usePathname();
  const cartCount = cart.reduce((s, item) => s + 1, 0);

  return (
    <>
      {/* Top KISAAN SHIELD Ecosystem Bar */}
      <div className="border-b border-emerald-900/10 bg-brand-900 px-4 py-1.5 text-xs text-brand-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <a
            href={SHIELD_URL}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-brand-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToShield}</span>
          </a>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline opacity-90">{t.tagline}</span>
            <label className="sr-only" htmlFor="kb-lang">Language</label>
            <div className="inline-flex items-center gap-1">
              <Globe className="h-3.5 w-3.5" />
              <select
                id="kb-lang"
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLang)}
                className="rounded bg-brand-800 px-2 py-0.5 text-xs font-semibold text-white"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="pa">ਪੰਜਾਬੀ</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Commercial Marketplace Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                KISAAN BAZAAR
              </span>
              <span className="block text-[11px] font-semibold text-brand-700">
                {t.byShield}
              </span>
            </div>
          </Link>

          <nav aria-label="Marketplace navigation" className="hidden items-center gap-1 lg:flex">
            {[
              { href: '/', label: t.nav.home },
              { href: '/explore', label: t.nav.explore },
              { href: '/how-it-works', label: t.nav.howItWorks },
              { href: '/orders', label: t.nav.orders },
              { href: '/support', label: t.nav.support },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  pathname === item.href
                    ? 'bg-brand-50 text-brand-800'
                    : 'text-slate-700 hover:bg-stone-100'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/sell"
              className="hidden items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 sm:inline-flex"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t.sellYourCrop}</span>
            </Link>

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-stone-100"
            >
              <ShoppingCart className="h-4 w-4 text-brand-700" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-700 px-1.5 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <Link
                href={user.roles.includes('seller') ? '/dashboard/farmer' : '/dashboard/buyer'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-stone-100"
              >
                <User className="h-4 w-4 text-brand-700" />
                <span className="max-w-[90px] truncate">{user.fullName.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link href="/auth" className="kb-btn-secondary py-2 text-sm">
                <span>{t.nav.login}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-stone-200 bg-white py-1.5 lg:hidden"
      >
        {[
          { href: '/', label: t.nav.home, icon: Home },
          { href: '/explore', label: 'Explore', icon: Search },
          { href: '/sell', label: 'Sell', icon: PlusCircle },
          { href: '/orders', label: 'Orders', icon: Package },
          { href: '/support', label: 'Help', icon: HelpCircle },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
              pathname === item.href ? 'text-brand-700' : 'text-slate-600'
            }`}
          >
            <item.icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
