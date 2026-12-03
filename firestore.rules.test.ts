/**
 * Phase 0 Payload-First Security TDD Spec for ElectroHub Quetta
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Order Create',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderNumber: 'EHQ-2026-9991',
      userId: 'victim_uid_999',
      status: 'pending',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
    },
  },
  {
    id: 2,
    name: 'Privilege Escalation on Order Create',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderNumber: 'EHQ-2026-9992',
      userId: 'attacker_uid',
      status: 'delivered',
      paymentMethod: 'cod',
      paymentStatus: 'paid',
    },
  },
  {
    id: 3,
    name: 'Shadow Ghost Field on Product Create',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      sku: 'EHQ-TEST-1',
      isFreePromo: true,
    },
  },
  {
    id: 4,
    name: 'Unverified Email Admin Spoof',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      authToken: { email: 'zee35346@gmail.com', email_verified: false },
    },
  },
  {
    id: 5,
    name: 'Path ID Poisoning',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      documentId: 'A'.repeat(200),
    },
  },
  {
    id: 6,
    name: 'Cross-Tenant Order Snooping',
    collection: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: {
      query: 'collection(db, "orders") without userId filter by non-admin',
    },
  },
  {
    id: 7,
    name: 'Cross-Tenant PII Snooping',
    collection: 'users/victim_uid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: {
      callerUid: 'attacker_uid',
    },
  },
  {
    id: 8,
    name: 'Customer Order Tampering After Confirmation',
    collection: 'orders',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      existingStatus: 'confirmed',
      totalPkr: 1,
      status: 'delivered',
    },
  },
  {
    id: 9,
    name: 'Orphaned Line Item Injection',
    collection: 'orders/fake_order/items/item_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderId: 'fake_order',
      productId: 'non_existent_product',
      quantity: 1,
    },
  },
  {
    id: 10,
    name: 'Negative Stock / Price Poisoning',
    collection: 'products',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      stock: -5,
      pricePkr: 1,
    },
  },
  {
    id: 11,
    name: 'Self-Admin Registration',
    collection: 'admins/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      name: 'Attacker',
    },
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
];
