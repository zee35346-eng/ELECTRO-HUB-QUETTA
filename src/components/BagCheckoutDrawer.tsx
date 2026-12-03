import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Minus, PackageCheck, Plus, Trash2, Truck, X } from 'lucide-react';
import { CartItem, Language, StoreSettings } from '../types/store';
import { UI_COPY } from '../i18n/translations';
import { formatPkr } from '../lib/formatters';
import { fetchUserPrivateProfile, placeOrderAtomic } from '../services/firestoreService';
import { ProductVisual } from './ProductVisual';

interface BagCheckoutDrawerProps {
  open: boolean;
  lang: Language;
  cart: CartItem[];
  user: User | null;
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, qty: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClearCart: () => void;
  onSignIn: () => Promise<void>;
  onOrderPlaced: (orderNumber: string) => void;
}

export const BagCheckoutDrawer: React.FC<BagCheckoutDrawerProps> = ({
  open,
  lang,
  cart,
  user,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSignIn,
  onOrderPlaced,
}) => {
  const t = UI_COPY[lang];
  const [step, setStep] = useState<'bag' | 'checkout' | 'success'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState(
    settings.deliveryZones[0] || 'Jinnah Road & Liaquat Bazaar'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrderNo, setConfirmedOrderNo] = useState('');

  useEffect(() => {
    if (!open) return;
    if (cart.length === 0 && step === 'checkout') {
      setStep('bag');
    }
  }, [open, cart.length, step]);

  useEffect(() => {
    if (!user) return;
    if (!customerName && user.displayName) {
      setCustomerName(user.displayName);
    }
    fetchUserPrivateProfile(user.uid)
      .then((profile) => {
        if (!profile) return;
        if (profile.phone && !customerPhone) setCustomerPhone(profile.phone);
        if (profile.defaultZone) setDeliveryZone(profile.defaultZone);
        if (profile.defaultAddress && !deliveryAddress) setDeliveryAddress(profile.defaultAddress);
      })
      .catch(() => {
        // Silent prefill fallback
      });
  }, [user]);

  if (!open) return null;

  const subtotalPkr = cart.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0);
  const hasThreshold = settings.freeDeliveryThresholdPkr > 0;
  const deliveryFeePkr =
    cart.length === 0
      ? 0
      : hasThreshold && subtotalPkr >= settings.freeDeliveryThresholdPkr
      ? 0
      : settings.quettaDeliveryFeePkr;
  const totalPkr = subtotalPkr + deliveryFeePkr;

  const handleClose = () => {
    if (step === 'success') setStep('bag');
    setErrorMsg('');
    onClose();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google as a Customer to confirm your COD order.');
      return;
    }
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setErrorMsg('Please enter a valid mobile / WhatsApp number (e.g. 0300-8381234).');
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setErrorMsg('Please enter your street address and a nearby Quetta landmark.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await placeOrderAtomic({
        user,
        cart,
        customerName,
        customerPhone,
        deliveryCity: 'Quetta',
        deliveryZone,
        deliveryAddress,
        notes,
        paymentMethod: 'cod',
        paymentReference: '',
        settings,
      });
      setConfirmedOrderNo(result.orderNumber);
      onClearCart();
      setStep('success');
      onOrderPlaced(result.orderNumber);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#092B55]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.bagTitle}
    >
      <div
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-bold text-[#092B55]">
              {step === 'bag'
                ? t.bagTitle
                : step === 'checkout'
                ? t.checkoutTitle
                : t.orderSuccessTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.flatDeliveryHint}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-slate-500 hover:text-[#092B55] rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'success' && (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#FF7900] font-semibold">
                Order #{confirmedOrderNo}
              </p>
              <h3 className="text-2xl font-display font-bold text-[#092B55]">
                {t.orderSuccessTitle}
              </h3>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">{t.orderSuccessBody}</p>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-3 bg-[#092B55] hover:bg-[#061D3B] text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Track My Order
                </button>
              </div>
            </div>
          )}

          {step === 'bag' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <Truck className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-500 max-w-xs mx-auto">{t.bagEmpty}</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {cart.map((item) => (
                    <div
                      key={`${item.productId}-${item.variant}`}
                      className="py-4 flex gap-4 items-start"
                    >
                      <ProductVisual
                        imageKey={item.imageKey}
                        alt={item.nameEn}
                        className="w-20 h-16 rounded-lg border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-[#092B55] truncate">
                          {lang === 'ur' ? item.nameUr : item.nameEn}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.variant} · <span className="font-mono">{item.sku}</span>
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-slate-200 rounded-md">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(item.productId, item.variant, item.quantity - 1)
                              }
                              className="p-1.5 text-slate-600 hover:text-[#092B55] cursor-pointer"
                              aria-label="Decrease item quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(item.productId, item.variant, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.maxStock}
                              className="p-1.5 text-slate-600 hover:text-[#092B55] disabled:opacity-40 cursor-pointer"
                              aria-label="Increase item quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-mono tabular-nums font-semibold text-[#092B55]">
                              {formatPkr(item.unitPricePkr * item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.variant)}
                              className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {!user && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <p className="text-xs font-medium text-[#092B55]">
                    Sign in once with Google as a Customer to book your Same-Day Cash on Delivery order.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2.5 px-4 bg-[#092B55] hover:bg-[#061D3B] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {t.signInToOrder}
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    {t.customerName}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tariq Khan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    {t.customerPhone}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-8381234"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    {t.deliveryCity}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="Quetta (Same-Day)"
                    className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-[#092B55] font-semibold rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    {t.deliveryZone}
                  </label>
                  <select
                    value={deliveryZone}
                    onChange={(e) => setDeliveryZone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#092B55]"
                  >
                    {settings.deliveryZones.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#092B55] mb-1">
                  {t.deliveryAddress}
                </label>
                <textarea
                  rows={2}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House / Flat #, Street, Nearby Landmark (e.g. Satellite Town Block 2)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#092B55] mb-1">
                  {t.deliveryNotes}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call before arriving / Evening delivery preferred"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                />
              </div>

              {/* Open-Parcel COD Assurance Box */}
              <div className="p-4 rounded-xl bg-[#092B55] text-white space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FF7900]">
                  <PackageCheck className="w-4 h-4 shrink-0" />
                  <span>100% Cash on Delivery · Open & Check Parcel First</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{t.codPolicyBanner}</p>
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals */}
        {step !== 'success' && cart.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t.subtotalLabel}</span>
                <span className="font-mono tabular-nums">{formatPkr(subtotalPkr)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.deliveryLabel}</span>
                <span className="font-mono tabular-nums font-semibold text-[#092B55]">
                  {formatPkr(deliveryFeePkr)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#092B55] pt-1.5 border-t border-slate-200">
                <span>{t.totalPayable}</span>
                <span className="font-mono tabular-nums text-[#FF7900]">
                  {formatPkr(totalPkr)}
                </span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 bg-[#FF7900] hover:bg-[#E66D00] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {t.proceedCheckout}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 border border-slate-300 bg-white text-sm font-semibold text-[#092B55] rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !user}
                  className="flex-1 py-3 px-4 bg-[#FF7900] hover:bg-[#E66D00] disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? 'Booking Order...' : t.placeOrder}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
