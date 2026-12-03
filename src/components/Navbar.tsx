import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { Language } from '../types/store';
import { UI_COPY } from '../i18n/translations';

export type AppView = 'storefront' | 'orders' | 'admin';

interface NavbarProps {
  lang: Language;
  activeView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, scrollTarget?: string) => void;
  onOpenBag: () => void;
}

export const ElectroHubLogo: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="8" fill="#092B55" />
    <path
      d="M11 11H25V15H15V16.5H23V20.5H15V22H25V26H11V11Z"
      fill="#FFFFFF"
    />
    <path
      d="M23 9L27 13L22 18L24.5 18L20 26L21.5 19.5H18.5L23 9Z"
      fill="#FF7900"
    />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  activeView,
  cartCount,
  onNavigate,
  onOpenBag,
}) => {
  const t = UI_COPY[lang];
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (view: AppView, target?: string) => {
    setMobileOpen(false);
    onNavigate(view, target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLink('storefront', 'top');
          }}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#092B55] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7900] rounded"
        >
          <ElectroHubLogo className="w-7 h-7 shrink-0" />
          <span>{t.brandName}</span>
        </a>

        {/* Zone 2: 4 concise single-line customer nav links (Zero admin links) */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleLink('storefront', 'catalog')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#092B55] ${
              activeView === 'storefront'
                ? 'text-[#092B55] font-semibold underline decoration-[#FF7900] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => handleLink('storefront', 'categories')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#092B55]"
          >
            {t.navCategories}
          </button>
          <button
            type="button"
            onClick={() => handleLink('storefront', 'open-parcel')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#092B55]"
          >
            {t.navOpenParcel}
          </button>
          <button
            type="button"
            onClick={() => handleLink('orders')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#092B55] ${
              activeView === 'orders'
                ? 'text-[#092B55] font-semibold underline decoration-[#FF7900] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            {t.navTrack}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#092B55] hover:bg-[#061D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF7900]"
          >
            <ShoppingBag className="w-4 h-4 text-[#FF7900]" aria-hidden="true" />
            <span>{t.bag}</span>
            <span className="font-mono tabular-nums text-xs bg-[#FF7900] text-white px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-[#092B55] border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleLink('storefront', 'catalog')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#092B55] hover:bg-slate-50 rounded-lg"
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => handleLink('storefront', 'categories')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#092B55] hover:bg-slate-50 rounded-lg"
          >
            {t.navCategories}
          </button>
          <button
            type="button"
            onClick={() => handleLink('storefront', 'open-parcel')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#092B55] hover:bg-slate-50 rounded-lg"
          >
            {t.navOpenParcel}
          </button>
          <button
            type="button"
            onClick={() => handleLink('orders')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#092B55] hover:bg-slate-50 rounded-lg"
          >
            {t.navTrack}
          </button>
        </div>
      )}
    </header>
  );
};
