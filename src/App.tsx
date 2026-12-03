import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from './lib/firebase';
import { CartItem, Language, Product, StoreSettings } from './types/store';
import { DEFAULT_STORE_SETTINGS } from './data/seedCatalog';
import {
  adminSeedCatalogAndSettings,
  checkIsAdmin,
  subscribeProducts,
  subscribeStoreSettings,
  syncUserProfileOnSignIn,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView, Navbar } from './components/Navbar';
import { StorefrontView } from './components/StorefrontView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { BagCheckoutDrawer } from './components/BagCheckoutDrawer';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { AdminDashboard } from './components/AdminDashboard';

const VALID_KITCHEN_CATEGORIES = new Set([
  'juicers_blenders',
  'kitchen_cooking',
  'hot_beverages',
  'food_prep',
  'home_care',
]);

function AppShell() {
  const [lang, setLang] = useState<Language>('en');
  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window !== 'undefined' && window.location.hash === '#admin' ? 'admin' : 'storefront'
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string>('');
  const autoSeedAttempted = useRef(false);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    testConnection();

    const unsubProducts = subscribeProducts(
      (list) => {
        setProducts(list);
        setProductsLoading(false);
      },
      () => setProductsLoading(false)
    );

    const unsubSettings = subscribeStoreSettings((cfg) => setSettings(cfg));

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && currentUser.emailVerified) {
        try {
          await syncUserProfileOnSignIn(currentUser);
          const adminStatus = await checkIsAdmin(currentUser);
          setIsAdmin(adminStatus);
          if (!adminStatus && window.location.hash === '#admin') {
            window.history.replaceState(null, '', '#top');
            setActiveView('storefront');
          }
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
    });

    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setActiveView('admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);

    return () => {
      unsubProducts();
      unsubSettings();
      unsubAuth();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  useEffect(() => {
    const needsSeedOrMigration =
      products.length === 0 ||
      products.some((p) => !VALID_KITCHEN_CATEGORIES.has(p.category));

    if (isAdmin && !productsLoading && needsSeedOrMigration && !autoSeedAttempted.current) {
      autoSeedAttempted.current = true;
      adminSeedCatalogAndSettings()
        .then((added) => {
          if (added > 0) showToast(`Published ${added} Quetta kitchen appliances.`);
        })
        .catch(() => {
          // Admin can also trigger manually from Inventory tab
        });
    }
  }, [isAdmin, productsLoading, products]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdmin(false);
    if (activeView === 'admin') {
      setActiveView('storefront');
    }
  };

  const handleAddToBag = (product: Product, variant: string, quantity: number) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.variant === variant
      );
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = Math.min(product.stock, updated[idx].quantity + quantity);
        updated[idx] = { ...updated[idx], quantity: nextQty, maxStock: product.stock };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          nameEn: product.nameEn,
          nameUr: product.nameUr,
          variant,
          unitPricePkr: product.pricePkr,
          quantity: Math.min(product.stock, quantity),
          imageKey: product.imageKey,
          maxStock: product.stock,
        },
      ];
    });
    showToast(`Added ${product.nameEn} to bag`);
  };

  const handleUpdateQty = (productId: string, variant: string, qty: number) => {
    if (qty <= 0) {
      handleRemoveItem(productId, variant);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variant === variant
          ? { ...item, quantity: Math.min(item.maxStock, qty) }
          : item
      )
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
  };

  const handleNavigate = (view: AppView, scrollTarget?: string) => {
    setActiveView(view);
    if (scrollTarget) {
      setTimeout(() => {
        const el = document.getElementById(scrollTarget);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-lg font-display font-bold text-[#092B55]">ElectroHub Quetta</p>
          <p className="text-xs text-slate-500">Connecting to storefront...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#092B55] flex flex-col">
      <Navbar
        lang={lang}
        activeView={activeView}
        cartCount={cartCount}
        onNavigate={handleNavigate}
        onOpenBag={() => setBagOpen(true)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 bg-[#092B55] text-white text-xs font-semibold rounded-lg shadow-lg border border-[#FF7900]"
        >
          {toast}
        </div>
      )}

      <main className="flex-1">
        {activeView === 'storefront' && (
          <StorefrontView
            lang={lang}
            products={products}
            productsLoading={productsLoading}
            user={user}
            isAdmin={isAdmin}
            settings={settings}
            onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToBag={handleAddToBag}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {activeView === 'orders' && (
          <CustomerOrdersView
            lang={lang}
            user={user}
            onSignIn={handleSignIn}
            onShopNow={() => handleNavigate('storefront', 'catalog')}
          />
        )}

        {activeView === 'admin' && (
          isAdmin || !user ? (
            <AdminDashboard
              lang={lang}
              user={user}
              isAdmin={isAdmin}
              products={products}
              settings={settings}
              onSignIn={handleSignIn}
            />
          ) : (
            <StorefrontView
              lang={lang}
              products={products}
              productsLoading={productsLoading}
              user={user}
              isAdmin={false}
              settings={settings}
              onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSelectProduct={(p) => setSelectedProduct(p)}
              onAddToBag={handleAddToBag}
              onOpenAdmin={() => handleNavigate('admin')}
            />
          )
        )}
      </main>

      <ProductDetailModal
        product={selectedProduct}
        lang={lang}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      <BagCheckoutDrawer
        open={bagOpen}
        lang={lang}
        cart={cart}
        user={user}
        settings={settings}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onSignIn={handleSignIn}
        onOrderPlaced={(orderNo) => {
          showToast(`Order #${orderNo} confirmed`);
          setActiveView('orders');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
