import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  BarChart3,
  Box,
  CheckCircle2,
  Download,
  Edit3,
  LogIn,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  AdminRoleRecord,
  Language,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductFormInput,
  StoreSettings,
} from '../types/store';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../i18n/translations';
import { downloadCsv, formatOrderDate, formatPkr } from '../lib/formatters';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  adminAddRole,
  adminAdjustStock,
  adminCreateProduct,
  adminDeleteProduct,
  adminRemoveRole,
  adminSaveStoreSettings,
  adminSeedCatalogAndSettings,
  adminUpdateOrder,
  adminUpdateProduct,
  fetchOrderItems,
  subscribeAdmins,
  subscribeAllOrdersAdmin,
} from '../services/firestoreService';
import { ProductVisual } from './ProductVisual';

type AdminTab = 'analytics' | 'inventory' | 'orders' | 'payments' | 'customers';

interface AdminDashboardProps {
  lang: Language;
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  settings: StoreSettings;
  onSignIn: () => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'Studio Juicer & Blender Photo', value: '/src/assets/images/product_juicer_blender_1796329849829.jpg' },
  { label: 'Studio Digital Air Fryer Photo', value: '/src/assets/images/product_air_fryer_1796329849483.jpg' },
  { label: 'Studio Electric Kettle Photo', value: '/src/assets/images/product_electric_kettle_1796329850761.jpg' },
  { label: 'Studio Food Chopper Photo', value: '/src/assets/images/product_food_chopper_1796329849825.jpg' },
  { label: 'Studio Steam Iron Photo', value: '/src/assets/images/product_steam_iron_1796329851161.jpg' },
  { label: 'Vector: Stand Mixer', value: 'svg:mixer' },
  { label: 'Vector: Sandwich Grill', value: 'svg:toaster' },
  { label: 'Vector: Hand Blender', value: 'svg:handblender' },
];

const EMPTY_PRODUCT_FORM: ProductFormInput = {
  sku: '',
  nameEn: '',
  nameUr: '',
  brand: '',
  category: 'juicers_blenders',
  pricePkr: 12000,
  compareAtPkr: 0,
  stock: 15,
  lowStockThreshold: 4,
  warranty: '12 Months Motor Warranty',
  descriptionEn: '',
  descriptionUr: '',
  specs: ['Open-Parcel COD Check Allowed'],
  variants: ['Standard'],
  imageKey: IMAGE_PRESETS[0].value,
  featured: false,
  active: true,
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  user,
  isAdmin,
  products,
  settings,
  onSignIn,
}) => {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [admins, setAdmins] = useState<AdminRoleRecord[]>([]);
  const [notice, setNotice] = useState<string>('');

  // Inventory filters & modal
  const [invSearch, setInvSearch] = useState('');
  const [invCat, setInvCat] = useState<ProductCategory | 'all'>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [formState, setFormState] = useState<ProductFormInput>(EMPTY_PRODUCT_FORM);
  const [specsText, setSpecsText] = useState('');
  const [variantsText, setVariantsText] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Order filters & inspector
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [inspectOrder, setInspectOrder] = useState<OrderRecord | null>(null);
  const [inspectItems, setInspectItems] = useState<OrderItemRecord[]>([]);
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editPayStatus, setEditPayStatus] = useState<PaymentStatus>('unpaid');
  const [editRider, setEditRider] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Store Settings form
  const [settingsDraft, setSettingsDraft] = useState<Omit<StoreSettings, 'updatedAt'>>(settings);
  const [zonesText, setZonesText] = useState(settings.deliveryZones.join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);

  // Add Admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  useEffect(() => {
    setSettingsDraft(settings);
    setZonesText(settings.deliveryZones.join('\n'));
  }, [settings]);

  useEffect(() => {
    if (!user || !isAdmin) {
      setOrders([]);
      setAdmins([]);
      return;
    }
    setOrdersLoading(true);
    const unsubOrders = subscribeAllOrdersAdmin(
      (list) => {
        setOrders(list);
        setOrdersLoading(false);
      },
      () => setOrdersLoading(false)
    );
    const unsubAdmins = subscribeAdmins((list) => setAdmins(list));
    return () => {
      unsubOrders();
      unsubAdmins();
    };
  }, [user, isAdmin]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  // Analytics Computations
  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenuePkr = activeOrders.reduce((s, o) => s + o.totalPkr, 0);
    const collectedRevenuePkr = activeOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((s, o) => s + o.totalPkr, 0);
    const pendingCodPkr = activeOrders
      .filter((o) => o.paymentMethod === 'cod' && o.paymentStatus === 'unpaid')
      .reduce((s, o) => s + o.totalPkr, 0);
    const pendingDigitalCount = activeOrders.filter(
      (o) => o.paymentStatus === 'pending_verification'
    ).length;
    const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

    const statusCounts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      packed: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });

    const categoryInventoryValue: Record<ProductCategory, number> = {
      juicers_blenders: 0,
      kitchen_cooking: 0,
      hot_beverages: 0,
      food_prep: 0,
      home_care: 0,
    };
    products.forEach((p) => {
      categoryInventoryValue[p.category] =
        (categoryInventoryValue[p.category] || 0) + p.pricePkr * p.stock;
    });

    const topZonesMap = new Map<string, { count: number; total: number }>();
    activeOrders.forEach((o) => {
      const prev = topZonesMap.get(o.deliveryZone) || { count: 0, total: 0 };
      topZonesMap.set(o.deliveryZone, {
        count: prev.count + 1,
        total: prev.total + o.totalPkr,
      });
    });
    const topZones = Array.from(topZonesMap.entries())
      .map(([zone, stats]) => ({ zone, ...stats }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      totalRevenuePkr,
      collectedRevenuePkr,
      pendingCodPkr,
      pendingDigitalCount,
      activeOrderCount: activeOrders.length,
      lowStockProducts,
      statusCounts,
      categoryInventoryValue,
      topZones,
    };
  }, [orders, products]);

  // Customer CRM aggregation
  const customerDirectory = useMemo(() => {
    const map = new Map<
      string,
      {
        userId: string;
        name: string;
        email: string;
        phone: string;
        zone: string;
        orderCount: number;
        totalSpendPkr: number;
      }
    >();
    orders.forEach((o) => {
      const prev = map.get(o.userId);
      const spend = o.status === 'cancelled' ? 0 : o.totalPkr;
      if (!prev) {
        map.set(o.userId, {
          userId: o.userId,
          name: o.customerName,
          email: o.customerEmail,
          phone: o.customerPhone,
          zone: o.deliveryZone,
          orderCount: 1,
          totalSpendPkr: spend,
        });
      } else {
        prev.orderCount += 1;
        prev.totalSpendPkr += spend;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.totalSpendPkr - a.totalSpendPkr);
  }, [orders]);

  // Filtered Inventory
  const filteredProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (invCat !== 'all' && p.category !== invCat) return false;
      if (lowStockOnly && p.stock > p.lowStockThreshold) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, invCat, lowStockOnly, invSearch]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.deliveryZone.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="border border-slate-200 rounded-2xl p-10 bg-slate-50 space-y-4">
          <Shield className="w-10 h-10 text-[#FF7900] mx-auto" />
          <h1 className="text-2xl font-display font-bold text-[#092B55]">
            ElectroHub Quetta Admin Console
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sign in with an authorized Store Admin Google account to manage inventory, Quetta orders, payments, and analytics.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#092B55] hover:bg-[#061D3B] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#FF7900]" />
            <span>Sign In with Google</span>
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="border border-slate-200 rounded-2xl p-10 bg-slate-50 space-y-3">
          <AlertTriangle className="w-10 h-10 text-[#FF7900] mx-auto" />
          <h1 className="text-2xl font-display font-bold text-[#092B55]">
            Admin Authorization Required
          </h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-mono font-semibold">{user.email}</span>. This account does not currently have admin access.
          </p>
          <p className="text-xs text-slate-500">
            Store owner (<span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>) can grant access using your UID:{' '}
            <span className="font-mono select-all text-[#092B55]">{user.uid}</span>
          </p>
        </div>
      </section>
    );
  }

  const openNewProductModal = () => {
    setEditingProduct(null);
    setFormState(EMPTY_PRODUCT_FORM);
    setSpecsText(EMPTY_PRODUCT_FORM.specs.join('\n'));
    setVariantsText(EMPTY_PRODUCT_FORM.variants.join(', '));
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setFormState({
      sku: p.sku,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      brand: p.brand,
      category: p.category,
      pricePkr: p.pricePkr,
      compareAtPkr: p.compareAtPkr,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      warranty: p.warranty,
      descriptionEn: p.descriptionEn,
      descriptionUr: p.descriptionUr,
      specs: p.specs,
      variants: p.variants,
      imageKey: p.imageKey,
      featured: p.featured,
      active: p.active,
    });
    setSpecsText(p.specs.join('\n'));
    setVariantsText(p.variants.join(', '));
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload: ProductFormInput = {
        ...formState,
        specs: specsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        variants: variantsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
      };
      if (editingProduct) {
        await adminUpdateProduct(editingProduct.id, payload);
        showNotice(`Updated ${payload.nameEn}`);
      } else {
        await adminCreateProduct(payload);
        showNotice(`Added ${payload.nameEn} to inventory`);
      }
      setProductModalOpen(false);
    } finally {
      setSavingProduct(false);
    }
  };

  const openOrderInspector = async (order: OrderRecord) => {
    setInspectOrder(order);
    setEditStatus(order.status);
    setEditPayStatus(order.paymentStatus);
    setEditRider(order.assignedRider);
    setEditNotes(order.notes);
    setInspectItems([]);
    try {
      const items = await fetchOrderItems(order.id);
      setInspectItems(items);
    } catch {
      // handled cleanly
    }
  };

  const handleSaveOrderInspector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectOrder) return;
    setSavingOrder(true);
    try {
      await adminUpdateOrder(inspectOrder.id, {
        status: editStatus,
        paymentStatus: editPayStatus,
        assignedRider: editRider,
        notes: editNotes,
      });
      showNotice(`Order #${inspectOrder.orderNumber} updated.`);
      setInspectOrder(null);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const added = await adminSeedCatalogAndSettings();
      showNotice(
        added > 0
          ? `Added ${added} Quetta electronics products to Firestore.`
          : 'All initial catalog products are already in Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const zones = zonesText
        .split('\n')
        .map((z) => z.trim())
        .filter(Boolean)
        .slice(0, 25);
      await adminSaveStoreSettings({
        ...settingsDraft,
        deliveryZones: zones.length > 0 ? zones : settings.deliveryZones,
      });
      showNotice('Quetta delivery & payment settings saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportOrdersCsv = () => {
    downloadCsv(
      'electrohub-quetta-orders.csv',
      ['Order #', 'Date', 'Customer', 'Phone', 'Zone', 'Items', 'Total PKR', 'Payment Method', 'Payment Status', 'Order Status', 'Rider'],
      orders.map((o) => [
        o.orderNumber,
        formatOrderDate(o.createdAt),
        o.customerName,
        o.customerPhone,
        o.deliveryZone,
        o.itemSummary,
        o.totalPkr,
        o.paymentMethod,
        o.paymentStatus,
        o.status,
        o.assignedRider,
      ])
    );
  };

  const handleExportInventoryCsv = () => {
    downloadCsv(
      'electrohub-quetta-inventory.csv',
      ['SKU', 'Name', 'Brand', 'Category', 'Price PKR', 'Stock', 'Low Threshold', 'Active'],
      products.map((p) => [
        p.sku,
        p.nameEn,
        p.brand,
        p.category,
        p.pricePkr,
        p.stock,
        p.lowStockThreshold,
        p.active ? 'Yes' : 'No',
      ])
    );
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'analytics', label: 'Analytics & Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'inventory', label: 'Products & Inventory', icon: <Box className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders & Dispatch', icon: <Package className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments & Delivery', icon: <Truck className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers & Access', icon: <Users className="w-4 h-4" /> },
  ];

  const maxCatVal = Math.max(1, ...Object.values(analytics.categoryInventoryValue));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col lg:flex-row">
      {/* Admin Sidebar (260px) */}
      <aside className="w-full lg:w-64 bg-[#092B55] text-white shrink-0 border-b lg:border-b-0 lg:border-r border-[#061D3B]">
        <div className="p-5 border-b border-white/10">
          <p className="text-xs font-mono text-[#FF7900] font-semibold">Admin Operations</p>
          <p className="text-sm font-semibold truncate mt-1">{user.email}</p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FF7900] text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Workspace Viewport */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Contextual Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              ElectroHub Quetta / Admin / {navItems.find((n) => n.id === tab)?.label}
            </p>
            <h1 className="text-2xl font-display font-bold text-[#092B55] mt-0.5">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {notice}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-[#092B55] rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#FF7900]" />
              Export Orders CSV
            </button>
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#FF7900] hover:bg-[#E66D00] text-white rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </div>
        </div>

        {/* TAB 1: ANALYTICS & REPORTS */}
        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">Gross Order Revenue</p>
                <p className="text-2xl font-mono tabular-nums font-bold text-[#092B55] mt-2">
                  {formatPkr(analytics.totalRevenuePkr)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Collected: <span className="font-mono">{formatPkr(analytics.collectedRevenuePkr)}</span>
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">Active Orders</p>
                <p className="text-2xl font-mono tabular-nums font-bold text-[#092B55] mt-2">
                  {analytics.activeOrderCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Pending confirm: <span className="font-mono font-semibold text-[#FF7900]">{analytics.statusCounts.pending}</span>
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">COD Uncollected</p>
                <p className="text-2xl font-mono tabular-nums font-bold text-[#FF7900] mt-2">
                  {formatPkr(analytics.pendingCodPkr)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Digital verify queue: <span className="font-mono">{analytics.pendingDigitalCount}</span>
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">Low Stock Alerts</p>
                <p className="text-2xl font-mono tabular-nums font-bold text-[#092B55] mt-2">
                  {analytics.lowStockProducts.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Out of {products.length} total SKUs
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Inventory Valuation by Category */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-display font-bold text-[#092B55]">
                    Warehouse Valuation by Category
                  </h2>
                  <button
                    type="button"
                    onClick={handleExportInventoryCsv}
                    className="text-xs font-semibold text-[#FF7900] hover:underline cursor-pointer"
                  >
                    Download Inventory CSV
                  </button>
                </div>

                <div className="space-y-3">
                  {(Object.keys(analytics.categoryInventoryValue) as ProductCategory[]).map(
                    (cat) => {
                      const val = analytics.categoryInventoryValue[cat];
                      const pct = Math.round((val / maxCatVal) * 100);
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-[#092B55]">
                              {CATEGORY_LABELS[cat][lang]}
                            </span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {formatPkr(val)}
                            </span>
                          </div>
                          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#092B55] rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Order Status & Quetta Zone Performance */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="text-base font-display font-bold text-[#092B55]">
                  Fulfillment Pipeline & Quetta Demand Zones
                </h2>

                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(analytics.statusCounts) as OrderStatus[]).map((st) => (
                    <div
                      key={st}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                    >
                      <p className="text-[11px] text-slate-500 truncate">
                        {ORDER_STATUS_LABELS[st].en}
                      </p>
                      <p className="text-lg font-mono tabular-nums font-bold text-[#092B55]">
                        {analytics.statusCounts[st]}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <p className="text-xs font-semibold text-[#092B55] mb-2">
                    Top Quetta Delivery Zones
                  </p>
                  {analytics.topZones.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Zone analytics populate automatically as customer orders arrive.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {analytics.topZones.map((z) => (
                        <div
                          key={z.zone}
                          className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                        >
                          <span className="text-slate-700 font-medium truncate pr-2">
                            {z.zone} ({z.count})
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-[#092B55]">
                            {formatPkr(z.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY MANAGEMENT */}
        {tab === 'inventory' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Search SKU, product, brand..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                  />
                </div>
                <select
                  value={invCat}
                  onChange={(e) => setInvCat(e.target.value as ProductCategory | 'all')}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="all">All Categories</option>
                  {(['juicers_blenders', 'kitchen_cooking', 'hot_beverages', 'food_prep', 'home_care'] as ProductCategory[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c].en}
                      </option>
                    )
                  )}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#092B55] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Low Stock Only</span>
                </label>
              </div>

              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedCatalog}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-[#092B55] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${seeding ? 'animate-spin' : ''}`} />
                {seeding ? 'Syncing...' : 'Seed Sample Quetta Catalog'}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Product</th>
                    <th className="text-left px-4 py-3 font-semibold">SKU</th>
                    <th className="text-left px-4 py-3 font-semibold">Category</th>
                    <th className="text-right px-4 py-3 font-semibold">Price PKR</th>
                    <th className="text-center px-4 py-3 font-semibold">Stock</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No products match this filter. Add a product or seed the sample Quetta catalog.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const isLow = p.stock <= p.lowStockThreshold;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <ProductVisual
                                imageKey={p.imageKey}
                                alt={p.nameEn}
                                className="w-11 h-9 rounded border border-slate-200 shrink-0"
                              />
                              <div>
                                <p className="font-semibold text-[#092B55] line-clamp-1">
                                  {p.nameEn}
                                </p>
                                <p className="text-[11px] text-slate-500">{p.brand}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">{p.sku}</td>
                          <td className="px-4 py-3 text-slate-600">
                            {CATEGORY_LABELS[p.category]?.en}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#092B55]">
                            {formatPkr(p.pricePkr)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adminAdjustStock(p.id, Math.max(0, p.stock - 1))}
                                className="w-6 h-6 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono cursor-pointer"
                              >
                                -
                              </button>
                              <span
                                className={`w-8 text-center font-mono tabular-nums font-bold ${
                                  p.stock === 0
                                    ? 'text-red-600'
                                    : isLow
                                    ? 'text-[#FF7900]'
                                    : 'text-[#092B55]'
                                }`}
                              >
                                {p.stock}
                              </span>
                              <button
                                type="button"
                                onClick={() => adminAdjustStock(p.id, p.stock + 1)}
                                className="w-6 h-6 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-semibold ${
                                !p.active
                                  ? 'text-slate-400'
                                  : p.stock === 0
                                  ? 'text-red-600'
                                  : isLow
                                  ? 'text-[#FF7900]'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {!p.active
                                ? 'Hidden'
                                : p.stock === 0
                                ? 'Out of Stock'
                                : isLow
                                ? 'Low Stock'
                                : 'Active'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditProductModal(p)}
                                className="p-1.5 text-slate-600 hover:text-[#092B55] rounded hover:bg-slate-100 cursor-pointer"
                                aria-label={`Edit ${p.nameEn}`}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  adminDeleteProduct(p.id);
                                  showNotice(`Deleted ${p.nameEn}`);
                                }}
                                className="p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                                aria-label={`Delete ${p.nameEn}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ORDERS & DISPATCH */}
        {tab === 'orders' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, phone, zone..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#092B55]"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="all">All Order Statuses</option>
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_LABELS[st].en}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Order #</th>
                    <th className="text-left px-4 py-3 font-semibold">Customer</th>
                    <th className="text-left px-4 py-3 font-semibold">Quetta Zone</th>
                    <th className="text-left px-4 py-3 font-semibold">Payment</th>
                    <th className="text-left px-4 py-3 font-semibold">Fulfillment</th>
                    <th className="text-right px-4 py-3 font-semibold">Total PKR</th>
                    <th className="text-right px-4 py-3 font-semibold">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ordersLoading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        Loading live orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No orders found for the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-mono font-bold text-[#092B55]">#{o.orderNumber}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatOrderDate(o.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#092B55]">{o.customerName}</p>
                          <p className="font-mono text-[11px] text-slate-500">{o.customerPhone}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[180px] truncate">
                          {o.deliveryZone}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#092B55]">
                            {PAYMENT_METHOD_LABELS[o.paymentMethod].en}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {PAYMENT_STATUS_LABELS[o.paymentStatus].en}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-semibold ${
                              o.status === 'delivered'
                                ? 'text-emerald-700'
                                : o.status === 'cancelled'
                                ? 'text-red-600'
                                : o.status === 'pending'
                                ? 'text-[#FF7900]'
                                : 'text-[#092B55]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[o.status].en}
                          </span>
                          {o.assignedRider && (
                            <p className="text-[11px] text-slate-500 truncate max-w-[140px]">
                              Rider: {o.assignedRider}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#092B55]">
                          {formatPkr(o.totalPkr)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openOrderInspector(o)}
                            className="px-3 py-1.5 bg-[#092B55] hover:bg-[#FF7900] text-white font-semibold rounded-md transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PAYMENTS & DELIVERY SETTINGS */}
        {tab === 'payments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Payment Verification Queue */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-[#092B55]">
                Payment Verification & COD Collection
              </h2>
              <div className="divide-y divide-slate-100">
                {orders
                  .filter((o) => o.status !== 'cancelled' && o.paymentStatus !== 'paid')
                  .slice(0, 12)
                  .map((o) => (
                    <div
                      key={o.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#092B55]">
                          #{o.orderNumber} · {formatPkr(o.totalPkr)}
                        </p>
                        <p className="text-slate-600 truncate">
                          {o.customerName} · {PAYMENT_METHOD_LABELS[o.paymentMethod].en}
                          {o.paymentReference ? ` · Ref: ${o.paymentReference}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateOrder(o.id, {
                            status: o.status,
                            paymentStatus: 'paid',
                            assignedRider: o.assignedRider,
                          });
                          showNotice(`Marked #${o.orderNumber} as Paid.`);
                        }}
                        className="px-3 py-1.5 bg-[#FF7900] hover:bg-[#E66D00] text-white font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    </div>
                  ))}
                {orders.filter((o) => o.status !== 'cancelled' && o.paymentStatus !== 'paid')
                  .length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-500">
                    All active orders are settled and verified.
                  </p>
                )}
              </div>
            </div>

            {/* Quetta Delivery & Merchant Accounts Config */}
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#FF7900]" />
                <h2 className="text-base font-display font-bold text-[#092B55]">
                  Quetta Delivery Rates & Payment Accounts
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    Free Delivery Over (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.freeDeliveryThresholdPkr}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        freeDeliveryThresholdPkr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    Quetta Courier Fee (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.quettaDeliveryFeePkr}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        quettaDeliveryFeePkr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    Balochistan Inter-City (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.balochistanDeliveryFeePkr}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        balochistanDeliveryFeePkr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    JazzCash Merchant Account
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.jazzCashAccount}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, jazzCashAccount: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#092B55] mb-1">
                    EasyPaisa Merchant Account
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.easyPaisaAccount}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, easyPaisaAccount: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#092B55] mb-1">
                  Bank Account & IBAN
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.bankAccount}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, bankAccount: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#092B55] mb-1">
                  Active Quetta Delivery Zones (one per line)
                </label>
                <textarea
                  rows={5}
                  value={zonesText}
                  onChange={(e) => setZonesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 bg-[#092B55] hover:bg-[#061D3B] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingSettings ? 'Saving Settings...' : 'Save Delivery & Payment Settings'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: CUSTOMERS & ACCESS */}
        {tab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-display font-bold text-[#092B55]">
                  Customer Order Directory
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Customer</th>
                      <th className="text-left px-4 py-3 font-semibold">Phone</th>
                      <th className="text-left px-4 py-3 font-semibold">Primary Zone</th>
                      <th className="text-right px-4 py-3 font-semibold">Orders</th>
                      <th className="text-right px-4 py-3 font-semibold">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customerDirectory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          Customer profiles appear automatically as orders are placed.
                        </td>
                      </tr>
                    ) : (
                      customerDirectory.map((c) => (
                        <tr key={c.userId}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#092B55]">{c.name}</p>
                            <p className="text-[11px] text-slate-500">{c.email}</p>
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">{c.phone}</td>
                          <td className="px-4 py-3 text-slate-600">{c.zone}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {c.orderCount}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#092B55]">
                            {formatPkr(c.totalSpendPkr)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-display font-bold text-[#092B55]">
                Store Admin Access Control
              </h2>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <p className="font-semibold text-[#092B55]">Primary Store Owner</p>
                <p className="font-mono text-slate-600 mt-0.5">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
              </div>

              <div className="divide-y divide-slate-100">
                {admins.map((a) => (
                  <div key={a.uid} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#092B55]">{a.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{a.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => adminRemoveRole(a.uid)}
                      className="text-red-600 hover:underline font-semibold cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
                  await adminAddRole(
                    newAdminUid,
                    newAdminEmail,
                    newAdminName || 'Store Manager',
                    user.email || user.uid
                  );
                  setNewAdminUid('');
                  setNewAdminEmail('');
                  setNewAdminName('');
                  showNotice('Admin role granted.');
                }}
                className="pt-3 border-t border-slate-200 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#092B55]">Grant Admin Role</p>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="User Firebase UID"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Manager Email"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Display Name"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="w-full py-2 bg-[#092B55] hover:bg-[#061D3B] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Add Store Admin
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#092B55]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-[#092B55]">
                {editingProduct ? `Edit ${editingProduct.nameEn}` : 'Add New Electronics Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-[#092B55] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    pattern="^[a-zA-Z0-9_\-]+$"
                    value={formState.sku}
                    onChange={(e) => setFormState((s) => ({ ...s, sku: e.target.value }))}
                    placeholder="EHQ-PHN-001"
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={formState.brand}
                    onChange={(e) => setFormState((s) => ({ ...s, brand: e.target.value }))}
                    placeholder="Samsung / Dell / Solaris"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {(['juicers_blenders', 'kitchen_cooking', 'hot_beverages', 'food_prep', 'home_care'] as ProductCategory[]).map(
                      (c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c].en}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Product Name (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.nameEn}
                    onChange={(e) => setFormState((s) => ({ ...s, nameEn: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Product Name (Urdu)
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={formState.nameUr}
                    onChange={(e) => setFormState((s) => ({ ...s, nameUr: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Price (PKR)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formState.pricePkr}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, pricePkr: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Compare-At (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.compareAtPkr}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, compareAtPkr: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, stock: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Low Alert At</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.lowStockThreshold}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        lowStockThreshold: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Warranty</label>
                  <input
                    type="text"
                    required
                    value={formState.warranty}
                    onChange={(e) => setFormState((s) => ({ ...s, warranty: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">Product Visual</label>
                  <select
                    value={formState.imageKey}
                    onChange={(e) => setFormState((s) => ({ ...s, imageKey: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {IMAGE_PRESETS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formState.descriptionEn}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, descriptionEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Description (Urdu)
                  </label>
                  <textarea
                    rows={3}
                    required
                    dir="rtl"
                    value={formState.descriptionUr}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, descriptionUr: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Specs (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={specsText}
                    onChange={(e) => setSpecsText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Variants (comma separated)
                  </label>
                  <textarea
                    rows={3}
                    value={variantsText}
                    onChange={(e) => setVariantsText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold text-[#092B55] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.featured}
                    onChange={(e) => setFormState((s) => ({ ...s, featured: e.target.checked }))}
                  />
                  Featured on Storefront
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-[#092B55] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.active}
                    onChange={(e) => setFormState((s) => ({ ...s, active: e.target.checked }))}
                  />
                  Active for Purchase
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-5 py-2 text-xs font-semibold bg-[#FF7900] hover:bg-[#E66D00] text-white rounded-lg cursor-pointer"
              >
                {savingProduct ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ORDER FULFILLMENT INSPECTOR MODAL */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-[#092B55]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveOrderInspector}
            className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#FF7900] font-semibold">
                  Order #{inspectOrder.orderNumber}
                </p>
                <h2 className="text-lg font-display font-bold text-[#092B55]">
                  {inspectOrder.customerName} · {inspectOrder.customerPhone}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectOrder(null)}
                className="p-1.5 text-slate-500 hover:text-[#092B55] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-semibold text-[#092B55]">Quetta Dispatch Destination</p>
                <p className="text-slate-700">
                  {inspectOrder.deliveryAddress}, {inspectOrder.deliveryZone},{' '}
                  {inspectOrder.deliveryCity}
                </p>
                <p className="text-slate-500">
                  {PAYMENT_METHOD_LABELS[inspectOrder.paymentMethod].en}
                  {inspectOrder.paymentReference
                    ? ` · Reference: ${inspectOrder.paymentReference}`
                    : ''}
                </p>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Item</th>
                      <th className="text-right px-3 py-2 font-semibold">Qty</th>
                      <th className="text-right px-3 py-2 font-semibold">Line PKR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inspectItems.map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium text-[#092B55]">
                          {it.title} ({it.variant})
                        </td>
                        <td className="px-3 py-2 text-right font-mono">{it.quantity}</td>
                        <td className="px-3 py-2 text-right font-mono font-semibold">
                          {formatPkr(it.lineTotalPkr)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={2} className="px-3 py-2 text-right text-[#092B55]">
                        Total (incl. {formatPkr(inspectOrder.deliveryFeePkr)} delivery)
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[#FF7900]">
                        {formatPkr(inspectOrder.totalPkr)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Fulfillment Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st].en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#092B55] mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editPayStatus}
                    onChange={(e) => setEditPayStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((ps) => (
                      <option key={ps} value={ps}>
                        {PAYMENT_STATUS_LABELS[ps].en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#092B55] mb-1">
                  Assigned Quetta Rider / Courier
                </label>
                <input
                  type="text"
                  value={editRider}
                  onChange={(e) => setEditRider(e.target.value)}
                  placeholder="e.g. Bilal Khan (Quetta Express Rider 02)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#092B55] mb-1">
                  Internal / Delivery Notes
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg text-[#092B55] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Dispatch Slip
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInspectOrder(null)}
                  className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingOrder}
                  className="px-5 py-2 text-xs font-semibold bg-[#FF7900] hover:bg-[#E66D00] text-white rounded-lg cursor-pointer"
                >
                  {savingOrder ? 'Saving...' : 'Update Order'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
