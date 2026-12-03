import React, { useState } from 'react';
import { Check, Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import { Language, Product } from '../types/store';
import { CATEGORY_LABELS, UI_COPY } from '../i18n/translations';
import { calcDiscountPercent, formatPkr } from '../lib/formatters';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  lang: Language;
  onClose: () => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  lang,
  onClose,
  onAddToBag,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const t = UI_COPY[lang];
  const activeVariant =
    selectedVariant && product.variants.includes(selectedVariant)
      ? selectedVariant
      : product.variants[0] || 'Standard';
  const discount = calcDiscountPercent(product.pricePkr, product.compareAtPkr);
  const title = lang === 'ur' ? product.nameUr : product.nameEn;
  const description = lang === 'ur' ? product.descriptionUr : product.descriptionEn;
  const categoryLabel = CATEGORY_LABELS[product.category]?.[lang] || product.category;
  const outOfStock = product.stock <= 0 || !product.active;

  const handleAdd = () => {
    if (outOfStock) return;
    onAddToBag(product, activeVariant, Math.min(quantity, product.stock));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#092B55]/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#092B55]">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{t.skuLabel}: {product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-[#092B55] rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
          {/* Sticky Gallery Left */}
          <div className="bg-slate-50 p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-200">
            <ProductVisual
              imageKey={product.imageKey}
              alt={product.nameEn}
              className="w-full aspect-4/3 rounded-xl border border-slate-200"
            />
          </div>

          {/* Contiguous Purchase Module Right */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div dir={lang === 'ur' ? 'rtl' : 'ltr'}>
              <h2
                id="pdp-title"
                className="text-2xl font-display font-bold text-[#092B55] leading-tight"
              >
                {title}
              </h2>

              <div className="mt-4 flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl font-mono font-semibold tabular-nums text-[#092B55]">
                  {formatPkr(product.pricePkr)}
                </span>
                {product.compareAtPkr > product.pricePkr && (
                  <>
                    <span className="text-sm font-mono tabular-nums text-slate-400 line-through">
                      {formatPkr(product.compareAtPkr)}
                    </span>
                    <span className="text-xs font-semibold text-[#FF7900]">
                      {t.offLabel} {discount}%
                    </span>
                  </>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4 text-[#FF7900]" aria-hidden="true" />
                  {product.warranty}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[#092B55]">
                  <Truck className="w-4 h-4 text-[#FF7900]" aria-hidden="true" />
                  Same-Day Quetta COD (PKR 350)
                </span>
              </div>

              <p className="mt-4 text-sm text-slate-600 leading-relaxed">{description}</p>

              {/* Open-Parcel COD Guarantee Note */}
              <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-[#092B55] leading-relaxed">
                {t.codPolicyBanner}
              </div>

              {/* Variant Selector */}
              {product.variants.length > 0 && (
                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#092B55] mb-2">
                    {t.selectVariant}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const active = activeVariant === variant;
                      return (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#092B55] bg-[#092B55] text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-[#092B55]'
                          }`}
                        >
                          {variant}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Specs */}
              {product.specs.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <p className="text-xs font-semibold text-[#092B55] mb-2">{t.specsTitle}</p>
                  <ul className="space-y-1.5">
                    {product.specs.map((spec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                        <Check className="w-3.5 h-3.5 text-[#FF7900] mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Purchase Controls */}
            <div className="pt-4 border-t border-slate-200 flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock || quantity <= 1}
                  className="p-2.5 text-slate-600 hover:text-[#092B55] disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-mono tabular-nums font-semibold text-[#092B55]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={outOfStock || quantity >= product.stock}
                  className="p-2.5 text-slate-600 hover:text-[#092B55] disabled:opacity-40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="flex-1 py-3 px-5 bg-[#FF7900] hover:bg-[#E66D00] disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {outOfStock ? t.outOfStock : t.addToBag}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
