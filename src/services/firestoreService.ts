import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AdminRoleRecord,
  CartItem,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductFormInput,
  StoreSettings,
  UserProfilePrivate,
} from '../types/store';
import { DEFAULT_STORE_SETTINGS, INITIAL_SEED_PRODUCTS } from '../data/seedCatalog';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateOrderNumber } from '../lib/formatters';

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'products');
      } catch (err) {
        onError?.(err as Error);
      }
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings) => void,
  onError?: (err: Error) => void
) {
  const ref = doc(db, 'storeSettings', 'config');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as StoreSettings);
      } else {
        onData(DEFAULT_STORE_SETTINGS);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'storeSettings/config');
      } catch (err) {
        onError?.(err as Error);
      }
    }
  );
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncUserProfileOnSignIn(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const publicRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');
  try {
    const existingPublic = await getDoc(publicRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Customer').slice(0, 100);
    if (!existingPublic.exists()) {
      await setDoc(publicRef, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(publicRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }

    const existingPrivate = await getDoc(privateRef);
    if (!existingPrivate.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, 120),
        phone: '',
        defaultZone: DEFAULT_STORE_SETTINGS.deliveryZones[0],
        defaultAddress: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function fetchUserPrivateProfile(uid: string): Promise<UserProfilePrivate | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserProfilePrivate) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrivateAddress(
  uid: string,
  email: string,
  phone: string,
  defaultZone: string,
  defaultAddress: string
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: email.slice(0, 120),
      phone: phone.trim().slice(0, 25),
      defaultZone: defaultZone.trim().slice(0, 80),
      defaultAddress: defaultAddress.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeCustomerOrders(
  uid: string,
  onData: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (err) {
        onError?.(err as Error);
      }
    }
  );
}

export function subscribeAllOrdersAdmin(
  onData: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (err) {
        onError?.(err as Error);
      }
    }
  );
}

export async function fetchOrderItems(orderId: string): Promise<OrderItemRecord[]> {
  const path = `orders/${orderId}/items`;
  try {
    const snap = await getDocs(collection(db, 'orders', orderId, 'items'));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderItemRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PlaceOrderPayload {
  user: User;
  cart: CartItem[];
  customerName: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryZone: string;
  deliveryAddress: string;
  notes: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  settings: StoreSettings;
}

export async function placeOrderAtomic(payload: PlaceOrderPayload): Promise<{ orderId: string; orderNumber: string }> {
  const { user, cart, settings } = payload;
  if (!user.emailVerified) {
    throw new Error('Verified Google account is required to place an order.');
  }
  if (cart.length === 0) {
    throw new Error('Shopping bag is empty.');
  }

  const orderRef = doc(collection(db, 'orders'));
  const orderId = orderRef.id;
  const orderNumber = generateOrderNumber();

  try {
    await runTransaction(db, async (tx) => {
      const productDocs: Array<{
        cartItem: CartItem;
        ref: ReturnType<typeof doc>;
        currentStock: number;
        unitPricePkr: number;
        sku: string;
        title: string;
      }> = [];

      // Read phase
      for (const item of cart) {
        const pRef = doc(db, 'products', item.productId);
        const pSnap = await tx.get(pRef);
        if (!pSnap.exists()) {
          throw new Error(`Product "${item.nameEn}" is no longer available.`);
        }
        const pData = pSnap.data() as Omit<Product, 'id'>;
        if (!pData.active) {
          throw new Error(`Product "${pData.nameEn}" is currently unavailable.`);
        }
        const qty = Math.max(1, Math.round(item.quantity));
        if (pData.stock < qty) {
          throw new Error(`Insufficient stock for "${pData.nameEn}" (only ${pData.stock} remaining).`);
        }
        productDocs.push({
          cartItem: { ...item, quantity: qty },
          ref: pRef,
          currentStock: pData.stock,
          unitPricePkr: pData.pricePkr,
          sku: pData.sku,
          title: pData.nameEn,
        });
      }

      const subtotalPkr = productDocs.reduce(
        (sum, entry) => sum + entry.unitPricePkr * entry.cartItem.quantity,
        0
      );
      const totalItems = productDocs.reduce((sum, entry) => sum + entry.cartItem.quantity, 0);
      const hasThreshold = settings.freeDeliveryThresholdPkr > 0;
      const deliveryFeePkr =
        hasThreshold && subtotalPkr >= settings.freeDeliveryThresholdPkr
          ? 0
          : settings.quettaDeliveryFeePkr;
      const discountPkr = 0;
      const totalPkr = Math.max(0, subtotalPkr + deliveryFeePkr - discountPkr);

      const firstTitle = productDocs[0].title;
      const itemSummary = (
        productDocs.length === 1
          ? `${totalItems}x ${firstTitle}`
          : `${totalItems} items · ${firstTitle} + ${productDocs.length - 1} more`
      ).slice(0, 220);

      const paymentStatus: PaymentStatus =
        payload.paymentMethod === 'cod' ? 'unpaid' : 'pending_verification';

      // Write phase: Order header
      tx.set(orderRef, {
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName.trim().slice(0, 100),
        customerEmail: (user.email || '').slice(0, 120),
        customerPhone: payload.customerPhone.trim().slice(0, 25),
        deliveryZone: payload.deliveryZone.trim().slice(0, 80),
        deliveryAddress: payload.deliveryAddress.trim().slice(0, 300),
        deliveryCity: payload.deliveryCity.trim().slice(0, 60),
        notes: payload.notes.trim().slice(0, 300),
        itemSummary,
        totalItems,
        subtotalPkr,
        deliveryFeePkr,
        discountPkr,
        totalPkr,
        paymentMethod: payload.paymentMethod,
        paymentStatus,
        paymentReference: payload.paymentReference.trim().slice(0, 80),
        status: 'pending',
        assignedRider: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Write phase: Line items & stock decrement
      for (const entry of productDocs) {
        const itemRef = doc(collection(db, 'orders', orderId, 'items'));
        tx.set(itemRef, {
          orderId,
          productId: entry.cartItem.productId,
          sku: entry.sku.slice(0, 40),
          title: entry.title.slice(0, 160),
          variant: entry.cartItem.variant.slice(0, 60),
          unitPricePkr: entry.unitPricePkr,
          quantity: entry.cartItem.quantity,
          lineTotalPkr: entry.unitPricePkr * entry.cartItem.quantity,
        });

        tx.update(entry.ref, {
          stock: Math.max(0, entry.currentStock - entry.cartItem.quantity),
          updatedAt: serverTimestamp(),
        });
      }
    });

    // Save customer's address for faster future Quetta orders
    await saveUserPrivateAddress(
      user.uid,
      user.email || '',
      payload.customerPhone,
      payload.deliveryZone,
      payload.deliveryAddress
    );

    return { orderId, orderNumber };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Insufficient stock') || error.message.includes('no longer available'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCreateProduct(input: ProductFormInput): Promise<string> {
  const ref = doc(collection(db, 'products'));
  try {
    await setDoc(ref, {
      sku: input.sku.trim().slice(0, 40),
      nameEn: input.nameEn.trim().slice(0, 140),
      nameUr: input.nameUr.trim().slice(0, 160),
      brand: input.brand.trim().slice(0, 60),
      category: input.category,
      pricePkr: Math.max(1, Math.round(input.pricePkr)),
      compareAtPkr: Math.max(0, Math.round(input.compareAtPkr)),
      stock: Math.max(0, Math.round(input.stock)),
      lowStockThreshold: Math.max(0, Math.round(input.lowStockThreshold)),
      warranty: input.warranty.trim().slice(0, 80),
      descriptionEn: input.descriptionEn.trim().slice(0, 1200),
      descriptionUr: input.descriptionUr.trim().slice(0, 1200),
      specs: input.specs.slice(0, 10),
      variants: input.variants.length > 0 ? input.variants.slice(0, 8) : ['Standard'],
      imageKey: input.imageKey.trim().slice(0, 200),
      featured: Boolean(input.featured),
      active: Boolean(input.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${ref.id}`);
  }
}

export async function adminUpdateProduct(productId: string, input: ProductFormInput): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      sku: input.sku.trim().slice(0, 40),
      nameEn: input.nameEn.trim().slice(0, 140),
      nameUr: input.nameUr.trim().slice(0, 160),
      brand: input.brand.trim().slice(0, 60),
      category: input.category,
      pricePkr: Math.max(1, Math.round(input.pricePkr)),
      compareAtPkr: Math.max(0, Math.round(input.compareAtPkr)),
      stock: Math.max(0, Math.round(input.stock)),
      lowStockThreshold: Math.max(0, Math.round(input.lowStockThreshold)),
      warranty: input.warranty.trim().slice(0, 80),
      descriptionEn: input.descriptionEn.trim().slice(0, 1200),
      descriptionUr: input.descriptionUr.trim().slice(0, 1200),
      specs: input.specs.slice(0, 10),
      variants: input.variants.length > 0 ? input.variants.slice(0, 8) : ['Standard'],
      imageKey: input.imageKey.trim().slice(0, 200),
      featured: Boolean(input.featured),
      active: Boolean(input.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminAdjustStock(productId: string, newStock: number): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      stock: Math.max(0, Math.round(newStock)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    assignedRider: string;
    notes?: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      assignedRider: updates.assignedRider.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.notes === 'string') {
      payload.notes = updates.notes.trim().slice(0, 300);
    }
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'storeSettings/config';
  try {
    await setDoc(doc(db, 'storeSettings', 'config'), {
      freeDeliveryThresholdPkr: Math.max(0, Math.round(settings.freeDeliveryThresholdPkr)),
      quettaDeliveryFeePkr: Math.max(0, Math.round(settings.quettaDeliveryFeePkr)),
      balochistanDeliveryFeePkr: Math.max(0, Math.round(settings.balochistanDeliveryFeePkr)),
      jazzCashAccount: settings.jazzCashAccount.trim().slice(0, 80),
      easyPaisaAccount: settings.easyPaisaAccount.trim().slice(0, 80),
      bankAccount: settings.bankAccount.trim().slice(0, 140),
      deliveryZones: settings.deliveryZones.slice(0, 25),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminSeedCatalogAndSettings(): Promise<number> {
  try {
    const batch = writeBatch(db);
    const existingSnap = await getDocs(collection(db, 'products'));
    const validCategories = new Set([
      'juicers_blenders',
      'kitchen_cooking',
      'hot_beverages',
      'food_prep',
      'home_care',
    ]);
    const existingSkus = new Set<string>();

    for (const docSnap of existingSnap.docs) {
      const data = docSnap.data() as Product;
      if (!validCategories.has(data.category)) {
        batch.delete(docSnap.ref);
      } else {
        existingSkus.add(data.sku);
      }
    }

    let added = 0;
    for (const item of INITIAL_SEED_PRODUCTS) {
      if (!existingSkus.has(item.sku)) {
        const { deterministicId, ...productPayload } = item;
        const ref = doc(db, 'products', deterministicId);
        batch.set(ref, {
          ...productPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        added++;
      }
    }

    batch.set(doc(db, 'storeSettings', 'config'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return added;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export function subscribeAdmins(
  onData: (admins: AdminRoleRecord[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'admins'),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as AdminRoleRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      } catch (err) {
        onError?.(err as Error);
      }
    }
  );
}

export async function adminAddRole(
  uid: string,
  email: string,
  name: string,
  addedBy: string
): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: email.trim().slice(0, 120),
      name: name.trim().slice(0, 100),
      addedBy: addedBy.slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminRemoveRole(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
