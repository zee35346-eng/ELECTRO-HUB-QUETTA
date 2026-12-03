import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  Clock,
  Globe,
  LogIn,
  LogOut,
  PackageOpen,
  RotateCcw,
  Search,
  Settings,
  Truck,
} from 'lucide-react';
import { Language, Product, ProductCategory, StoreSettings } from '../types/store';
import { CATEGORY_LABELS, UI_COPY } from '../i18n/translations';
import { SHOWCASE_PRODUCTS } from '../data/seedCatalog';
import { calcDiscountPercent, formatPkr } from '../lib/formatters';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  lang: Language;
  products: Product[];
  productsLoading: boolean;
  user: User | null;
  isAdmin: boolean;
  settings: StoreSettings;
  onToggleLang: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSelectProduct: (product: Product) => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
  onOpenAdmin: () => void;
}

const CATEGORIES: Array<ProductCategory | 'all'> = [
  'all',
  'juicers_blenders',
  'kitchen_cooking',
  'hot_beverages',
  'food_prep',
  'home_care',
];

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  lang,
  products,
  productsLoading,
  user,
  isAdmin,
  settings,
  onToggleLang,
  onSignIn,
  onSignOut,
  onSelectProduct,
  onAddToBag,
  onOpenAdmin,
}) => {
  const t = UI_COPY[lang];
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  // Immediately show curated kitchen catalog if live Firestore catalog hasn't been initialized yet
  const activeCatalog = products.length > 0 ? products : SHOWCASE_PRODUCTS;

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activeCatalog.filter((p) => {
      if (!p.active && !isAdmin) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameUr.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [activeCatalog, isAdmin, selectedCategory, inStockOnly, search, sortBy]);

  return (
    <div id="top" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      {/* Section 1: Catchy Kitchen & Home Appliances Hero */}
      <section className="bg-[#092B55] text-white border-b border-[#061D3B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#FF7900]">
                {t.heroEyebrow}
              </p>
              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold leading-[1.12] tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {t.heroHeadline}
              </h1>
              <p className="text-base text-slate-200 leading-relaxed max-w-xl">
                {t.heroSubheadline}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#FF7900] hover:bg-[#E66D00] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{t.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="#open-parcel"
                  className="inline-flex items-center gap-2 px-5 py-3.5 border border-white/25 hover:border-white text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {t.heroSecondaryCta}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-white/15 bg-[#061D3B]">
                <img
                  src="/src/assets/images/hero_kitchen_appliances_1796329849364.jpg"
                  alt="ElectroHub Quetta digital air fryer, glass countertop blender juicer, and stainless steel electric kettle"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column Quetta Promise Strip below Hero */}
          <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">{t.statSameDay}</p>
                <p className="text-xs text-slate-300 mt-0.5">{t.statSameDaySub}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">{t.statFlatFee}</p>
                <p className="text-xs text-slate-300 mt-0.5">{t.statFlatFeeSub}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <PackageOpen className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">{t.statOpenParcel}</p>
                <p className="text-xs text-slate-300 mt-0.5">{t.statOpenParcelSub}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">{t.statReturnPolicy}</p>
                <p className="text-xs text-slate-300 mt-0.5">{t.statReturnPolicySub}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Utility Toolbar: Search, Bilingual Toggle, Customer Auth */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#092B55] placeholder:text-slate-400 focus:outline-none focus:border-[#092B55]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[#092B55] hover:border-[#092B55] cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-[#FF7900]" aria-hidden="true" />
              <span>{lang === 'en' ? 'اردو / EN' : 'EN / اردو'}</span>
            </button>

            {user ? (
              <div className="inline-flex items-center gap-3 px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs">
                <span className="font-semibold text-[#092B55] truncate max-w-[160px]">
                  {user.displayName || user.email}
                </span>
                {/* Admin button is ONLY rendered when verified admin is signed in; invisible to all customers */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FF7900] hover:bg-[#E66D00] text-white font-semibold rounded cursor-pointer whitespace-nowrap"
                  >
                    <Settings className="w-3 h-3" aria-hidden="true" />
                    <span>Admin Console</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-[#FF7900] font-semibold cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#092B55] hover:bg-[#061D3B] text-white rounded-lg cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[#FF7900]" aria-hidden="true" />
                <span>{t.signInGoogle}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Kitchen & Home Appliances Collection */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div
          id="categories"
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200"
        >
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#092B55]">
              {t.collectionTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t.collectionSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#092B55] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-slate-300 text-[#FF7900] focus:ring-[#FF7900]"
              />
              <span>{t.inStockOnly}</span>
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
              aria-label="Sort products"
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[#092B55] focus:outline-none focus:border-[#092B55]"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price_asc">{t.sortPriceAsc}</option>
              <option value="price_desc">{t.sortPriceDesc}</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#092B55] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_LABELS[cat][lang]}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {productsLoading && products.length === 0 ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="border border-slate-200 rounded-xl overflow-hidden bg-white p-4 space-y-4"
              >
                <div className="aspect-4/3 rounded-lg bg-slate-100 animate-pulse" />
                <div className="h-4 bg-slate-100 rounded w-1/3 animate-pulse" />
                <div className="h-5 bg-slate-100 rounded w-4/5 animate-pulse" />
                <div className="h-9 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="mt-10 py-14 text-center border border-slate-200 rounded-xl bg-slate-50 space-y-3">
            <p className="text-sm text-slate-600">{t.emptyCatalog}</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('all');
                setInStockOnly(false);
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#092B55] text-white rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((product) => {
              const discount = calcDiscountPercent(product.pricePkr, product.compareAtPkr);
              const outOfStock = product.stock <= 0 || !product.active;
              const lowStock = !outOfStock && product.stock <= product.lowStockThreshold;
              const title = lang === 'ur' ? product.nameUr : product.nameEn;

              return (
                <article
                  key={product.id}
                  className="group border border-slate-200 rounded-xl bg-white overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF7900]"
                    >
                      <ProductVisual
                        imageKey={product.imageKey}
                        alt={product.nameEn}
                        className="aspect-4/3 w-full border-b border-slate-100"
                      />
                    </button>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">
                          {product.brand} <span aria-hidden="true">·</span>{' '}
                          {CATEGORY_LABELS[product.category]?.[lang]}
                        </span>
                        {discount > 0 && (
                          <span className="font-semibold text-[#FF7900] shrink-0">
                            {t.offLabel} {discount}%
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="mt-2 text-left block w-full cursor-pointer"
                      >
                        <h3 className="text-base font-display font-semibold text-[#092B55] group-hover:text-[#FF7900] transition-colors line-clamp-2 min-h-[2.75rem]">
                          {title}
                        </h3>
                      </button>

                      <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                        <span className="text-lg font-mono font-bold tabular-nums text-[#092B55]">
                          {formatPkr(product.pricePkr)}
                        </span>
                        {product.compareAtPkr > product.pricePkr && (
                          <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                            {formatPkr(product.compareAtPkr)}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        <span
                          className={
                            outOfStock
                              ? 'text-red-600 font-semibold'
                              : lowStock
                              ? 'text-[#FF7900] font-semibold'
                              : 'text-emerald-700 font-semibold'
                          }
                        >
                          {outOfStock
                            ? t.outOfStock
                            : lowStock
                            ? `${t.lowStockLabel} · ${product.stock} left`
                            : t.inStockLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>COD {formatPkr(settings.quettaDeliveryFeePkr)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() =>
                        onAddToBag(product, product.variants[0] || 'Standard', 1)
                      }
                      className="flex-1 py-2.5 px-4 bg-[#FF7900] hover:bg-[#E66D00] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {outOfStock ? t.outOfStock : t.addToBag}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="px-3.5 py-2.5 border border-slate-200 hover:border-[#092B55] text-xs font-semibold text-[#092B55] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Specs
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Open-Parcel COD & Same-Day Quetta Guarantee */}
      <section id="open-parcel" className="bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#092B55]">
              {t.openParcelTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-2">{t.openParcelSubtitle}</p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <p className="text-xs font-mono text-[#FF7900] font-semibold">
                {lang === 'ur' ? '01. سیم ڈے آرڈر بک کریں' : '01. Same-Day Quetta Booking'}
              </p>
              <h3 className="text-base font-display font-bold text-[#092B55]">
                {lang === 'ur'
                  ? 'صرف 350 روپے فکس ڈیلیوری چارجز'
                  : `Flat ${formatPkr(settings.quettaDeliveryFeePkr)} Across All Quetta`}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ur'
                  ? 'جناح روڈ، زرغون روڈ، سیٹلائٹ ٹاؤن، کینٹ، سریاب، بروری اور سمنگلی روڈ پر ایک ہی دن میں ترسیل۔'
                  : 'Order any juicer, blender, air fryer, kettle, or chopper with zero advance payment anywhere in Quetta city.'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <p className="text-xs font-mono text-[#FF7900] font-semibold">
                {lang === 'ur' ? '02. پارسل کھول کر چیک کریں' : '02. Open & Inspect at Doorstep'}
              </p>
              <h3 className="text-base font-display font-bold text-[#092B55]">
                {lang === 'ur'
                  ? 'ادائیگی سے پہلے مکمل تسلی'
                  : 'Verify Before Paying Cash'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ur'
                  ? 'ہمارے رائیڈر کے سامنے باکس کھولیں، مشین کی کوالٹی اور تمام پرزے چیک کریں۔'
                  : 'Open the box in front of our Quetta rider to verify build quality, glass jars, blades, and accessories before paying.'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <p className="text-xs font-mono text-[#FF7900] font-semibold">
                {lang === 'ur' ? '03. پسند آئے تو رکھیں' : '03. Keep or Return Instantly'}
              </p>
              <h3 className="text-base font-display font-bold text-[#092B55]">
                {lang === 'ur'
                  ? 'پسند نہ آنے پر صرف 350 روپے کرایہ'
                  : 'Zero Risk Return Option'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ur'
                  ? 'پسند آئے تو کیش ادا کریں۔ اگر پسند نہ آئے تو صرف 350 روپے ڈیلیوری چارجز دے کر پارسل فوراً واپس کر دیں۔'
                  : 'Love it? Pay the COD total. Not satisfied? Return the parcel on the spot by paying only the PKR 350 delivery fee.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Clean Customer-Focused Navy Footer */}
      <footer className="bg-[#092B55] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <p className="text-lg font-display font-bold">{t.brandName}</p>
            <p className="text-xs text-[#FF7900] font-medium">{t.tagline}</p>
            <p className="text-xs text-slate-300 pt-2 leading-relaxed">{t.footerAddress}</p>
            <p className="text-xs text-slate-300">{t.footerHours}</p>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <p className="text-sm font-semibold text-white">Quetta Delivery & COD Terms</p>
            <p>Flat Delivery Rate: {formatPkr(settings.quettaDeliveryFeePkr)} (All Quetta Zones)</p>
            <p>Same-Day Doorstep Dispatch</p>
            <p>Open & Check Parcel Before Payment</p>
            <p>Doorstep Return: Pay Delivery Fee Only</p>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <p className="text-sm font-semibold text-white">Quetta Service Areas</p>
            <p>
              Jinnah Road, Zarghoon Road, Satellite Town, Cantt, Shahbaz Town, Brewery Road, Samungli Road, Sariab Road & Airport Road.
            </p>
            <p className="pt-3 text-slate-400">
              © {new Date().getFullYear()} ElectroHub Quetta. All prices in PKR.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
