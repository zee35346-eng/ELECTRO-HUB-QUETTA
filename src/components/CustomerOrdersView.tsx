import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { ChevronDown, ChevronUp, PackageCheck, Printer, Search } from 'lucide-react';
import { Language, OrderItemRecord, OrderRecord, OrderStatus } from '../types/store';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  UI_COPY,
} from '../i18n/translations';
import { formatOrderDate, formatPkr } from '../lib/formatters';
import {
  cancelCustomerOrder,
  fetchOrderItems,
  subscribeCustomerOrders,
} from '../services/firestoreService';

interface CustomerOrdersViewProps {
  lang: Language;
  user: User | null;
  onSignIn: () => Promise<void>;
  onShopNow: () => void;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
];

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({
  lang,
  user,
  onSignIn,
  onShopNow,
}) => {
  const t = UI_COPY[lang];
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, OrderItemRecord[]>>({});
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setOrders([]);
      return;
    }
    setLoading(true);
    const unsub = subscribeCustomerOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [user]);

  const toggleExpand = async (orderId: string) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(orderId);
    if (!itemsByOrder[orderId]) {
      try {
        const items = await fetchOrderItems(orderId);
        setItemsByOrder((prev) => ({ ...prev, [orderId]: items }));
      } catch {
        // Error handler handles diagnostics
      }
    }
  };

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await cancelCustomerOrder(orderId);
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = orders.filter((o) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.itemSummary.toLowerCase().includes(q) ||
      o.deliveryZone.toLowerCase().includes(q)
    );
  });

  if (!user) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="border border-slate-200 rounded-2xl p-10 bg-slate-50">
          <PackageCheck className="w-10 h-10 text-[#FF7900] mx-auto mb-3" />
          <h1 className="text-2xl font-display font-bold text-[#092B55]">{t.trackTitle}</h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
            Sign in with your verified Google account to view your orders, payment status, and live Quetta courier progress.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 px-6 py-3 bg-[#092B55] hover:bg-[#061D3B] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {t.signInGoogle} with Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#092B55]">
            {t.trackTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.trackSubtitle}</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by EHQ-2026-..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center space-y-4">
          <p className="text-sm text-slate-600">{t.noOrdersYet}</p>
          <button
            type="button"
            onClick={onShopNow}
            className="px-5 py-2.5 bg-[#FF7900] hover:bg-[#E66D00] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {t.heroPrimaryCta}
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((order) => {
            const isExpanded = expandedId === order.id;
            const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);
            const items = itemsByOrder[order.id] || [];

            return (
              <div
                key={order.id}
                className="border border-slate-200 rounded-xl bg-white overflow-hidden"
              >
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-[#092B55]">
                        #{order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatOrderDate(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{order.deliveryZone}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#092B55]">{order.itemSummary}</p>
                    <p className="text-xs text-slate-600">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod][lang]} ·{' '}
                      <span className="font-medium text-[#092B55]">
                        {PAYMENT_STATUS_LABELS[order.paymentStatus][lang]}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-left md:text-right">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#FF7900]">
                        {ORDER_STATUS_LABELS[order.status][lang]}
                      </p>
                      <p className="text-base font-mono tabular-nums font-bold text-[#092B55]">
                        {formatPkr(order.totalPkr)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg text-[#092B55] hover:bg-slate-50 cursor-pointer"
                    >
                      <span>Details</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-4 border-t border-slate-200 bg-slate-50 space-y-5">
                    {/* Fulfillment Stepper */}
                    {order.status !== 'cancelled' && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {TIMELINE_STEPS.map((stepKey, idx) => {
                          const completed = idx <= currentStepIdx;
                          return (
                            <div
                              key={stepKey}
                              className={`p-2.5 rounded-lg border text-xs ${
                                completed
                                  ? 'bg-[#092B55] text-white border-[#092B55]'
                                  : 'bg-white text-slate-500 border-slate-200'
                              }`}
                            >
                              <span className="font-mono text-[11px] opacity-75">
                                0{idx + 1}
                              </span>
                              <p className="font-semibold mt-0.5">
                                {ORDER_STATUS_LABELS[stepKey][lang]}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Address & Courier */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
                      <div>
                        <p className="font-semibold text-[#092B55] mb-1">Delivery Address</p>
                        <p>{order.customerName} · {order.customerPhone}</p>
                        <p>{order.deliveryAddress}, {order.deliveryZone}, {order.deliveryCity}</p>
                        {order.assignedRider && (
                          <p className="mt-1 font-medium text-[#092B55]">
                            Assigned Quetta Rider: {order.assignedRider}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-[#092B55] mb-1">Charges Breakdown</p>
                        <p className="font-mono tabular-nums">
                          Subtotal: {formatPkr(order.subtotalPkr)} · Delivery: {formatPkr(order.deliveryFeePkr)}
                        </p>
                        <p className="font-mono tabular-nums font-bold text-[#092B55] mt-1">
                          Total: {formatPkr(order.totalPkr)}
                        </p>
                        {order.paymentReference && (
                          <p className="mt-1 font-mono">Ref: {order.paymentReference}</p>
                        )}
                      </div>
                    </div>

                    {/* Line Items */}
                    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="text-left px-3 py-2 font-semibold">Item</th>
                            <th className="text-right px-3 py-2 font-semibold">Qty</th>
                            <th className="text-right px-3 py-2 font-semibold">Unit PKR</th>
                            <th className="text-right px-3 py-2 font-semibold">Total PKR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-3 py-3 text-center text-slate-400">
                                Loading order items...
                              </td>
                            </tr>
                          ) : (
                            items.map((it) => (
                              <tr key={it.id}>
                                <td className="px-3 py-2 font-medium text-[#092B55]">
                                  {it.title} <span className="text-slate-500">({it.variant})</span>
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {it.quantity}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {formatPkr(it.unitPricePkr)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">
                                  {formatPkr(it.lineTotalPkr)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#092B55] rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print Receipt
                      </button>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order.id)}
                          className="px-3.5 py-2 text-xs font-semibold text-red-700 border border-red-200 bg-white hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          {cancellingId === order.id ? 'Cancelling...' : t.cancelOrder}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
